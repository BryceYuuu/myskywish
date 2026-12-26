import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { AppError } from './common';

type Resources = Record<string, number>;

function digest(input: string) {
  return createHmac('sha256', process.env.RATE_LIMIT_SECRET || 'local-demo-only').update(input).digest('hex');
}

// The origin proxy must replace this header. Never choose an address from a
// client-supplied chain or fall back to an unrelated IP header.
function network(req: Request): { address: string; prefix?: string } {
  if (process.env.TRUST_PROXY !== 'true') return { address: digest('shared-development-origin') };
  const raw = req.headers.get('x-forwarded-for')?.trim() || '';
  if (raw.length > 45 || raw.includes('%')) return { address: digest('unknown') };
  switch (isIP(raw)) {
    case 4: return { address: digest(raw) };
    case 6: {
      const canonical = new URL(`http://[${raw}]`).hostname.slice(1, -1);
      const [left, right] = canonical.split('::');
      const head = left ? left.split(':') : [];
      const tail = right ? right.split(':') : [];
      const words = [...head, ...Array<string>(8 - head.length - tail.length).fill('0'), ...tail];
      // A proxy may represent an IPv4 peer with IPv4-mapped IPv6 notation.
      if (words.slice(0, 6).join(':') === '0:0:0:0:0:ffff') {
        const v4 = words.slice(-2).flatMap(w => [parseInt(w, 16) >>> 8, parseInt(w, 16) & 255]);
        return { address: digest(v4.join('.')) };
      }
      return { address: digest(canonical), prefix: digest('v6/64:' + words.slice(0, 4).join(':')) };
    }
    default: return { address: digest('unknown') };
  }
}

export function networkKey(req: Request) { return network(req).address; }

export class TrafficLimit extends AppError {
  constructor(readonly retryAfter: number) {
    super('操作太频繁，请稍后再试', 429);
  }
}

// Refill per minute and short burst capacity, first for one network and
// then for the process. The database still enforces per-account/hour limits.
const limits = {
  read:      [240, 48, 6000, 600],
  write:     [60, 16, 600, 100],
  content:   [12, 6, 120, 30],
  link:      [8, 5, 60, 15],
  recover:   [8, 5, 60, 15],
  verify:    [12, 6, 120, 30],
  login:     [8, 4, 60, 12],
  logout:    [20, 6, 120, 24],
  identity:  [6, 4, 60, 15],
} as const;
type Lane = keyof typeof limits;
type Bucket = { balance: number; at: number };

function lane(action: string, write: boolean, purpose: unknown): Lane {
  if (!write) return 'read';
  switch (action) {
    case 'email': return purpose === 'recover' ? 'recover' : 'link';
    case 'adminMfa':
    case 'verify': return 'verify';
    case 'adminLogin': return 'login';
    case 'adminLogout': return 'logout';
    case 'publish': case 'edit': case 'reply': return 'content';
    default: return 'write';
  }
}

function take(buckets: Map<string, Bucket>, key: string, rate: number, burst: number, now: number) {
  const previous = buckets.get(key);
  const available = previous
    ? Math.min(burst, previous.balance + Math.max(0, now - previous.at) * rate / 60_000)
    : burst;
  if (available < 1) throw new TrafficLimit(Math.max(1, Math.ceil((1 - available) * 60 / rate)));
  buckets.delete(key);
  buckets.set(key, { balance: available - 1, at: now });
}

export class TrafficGuard {
  private readonly networks = new Map<string, Bucket>();
  private readonly prefixes = new Map<string, Bucket>();
  private readonly global = new Map<string, Bucket>();
  private readonly submissions = new Map<string, number>();

  private consume(req: Request, kind: Lane, reduced = false) {
    const [rate, burst, total, peak] = limits[kind].map(n => reduced ? Math.ceil(n/2) : n);
    const now = Date.now();
    if (process.env.TRUST_PROXY === 'true') {
      const peer = network(req);
      take(this.networks, kind + ':' + peer.address, rate, burst, now);
      // Additional allowance across a shared IPv6 subnet for auth, identity
      // and moderation work only. Browsing keeps its per-address allowance.
      if (peer.prefix && !['read', 'write', 'logout'].includes(kind)) {
        take(this.prefixes, kind + ':' + peer.prefix, rate * 2, burst * 2, now);
        if (this.prefixes.size > 2048) this.prefixes.delete(this.prefixes.keys().next().value!);
      }
      if (this.networks.size > 8192) this.networks.delete(this.networks.keys().next().value!);
    }
    take(this.global, kind, total, peak, now);
  }

  request(req: Request, action: string, data: Record<string, unknown>, resources: Resources) {
    const write = req.method === 'POST';
    const pressure = Math.max(resources.database ?? 0, resources.traffic ?? 0, resources.egress ?? 0);
    const kind = lane(action, write, data.purpose);
    this.consume(req, kind, kind === 'content' && pressure >= 85);
    if (!write) return;
    if (action === 'email') {
      const used = Math.max(resources.emailDaily ?? 0, resources.emailMonthly ?? 0);
      if (used >= 100 || (used >= 85 && data.purpose !== 'recover')) {
        throw new AppError(used >= 100 ? '邮件额度已用完，请稍后再试' : '暂缓绑定新邮箱，已绑定的邮箱仍可登录', 429);
      }
    }
    if (pressure >= 95) {
      if (['publish','edit','reply','bookmarkImport','visitCity','encounter','profileSet','keepWish'].includes(action)
          || (['bookmarkSet','react','helpfulReply'].includes(action) && data.active !== false)) {
        throw new AppError('当前访问量较大，暂缓新增内容。请稍后再试', 429);
      }
    }
  }

  // Only the server's verified absence of a user may reach this check.
  newIdentity(req: Request, resources: Resources) {
    const pressure = Math.max(resources.activeUsers ?? 0, resources.database ?? 0, resources.traffic ?? 0, resources.egress ?? 0);
    if (pressure >= 95) {
      throw new AppError('暂缓创建新账号，已绑定的邮箱仍可登录', 429);
    }
    this.consume(req, 'identity', pressure >= 85);
  }

  // The durable idempotency lookup runs first. Also suppress concurrent
  // identical submissions using fresh keys before paying for another review.
  async submission<T>(userId: string, action: string, data: Record<string, unknown>, save: () => Promise<T>) {
    if (action !== 'publish' && action !== 'reply') return save();
    const body = action === 'reply' ? data.body : (data.input as {body: string}).body;
    const target = action === 'reply' ? [data.ideaId, data.parentId] : null;
    const key = digest(JSON.stringify([userId, action, target, body]));
    const now = Date.now();
    if ((this.submissions.get(key) ?? 0) > now) throw new AppError('这条内容刚刚提交过，请先查看提交结果', 409);
    this.submissions.delete(key);
    this.submissions.set(key, now + 60_000);
    if (this.submissions.size > 1024) this.submissions.delete(this.submissions.keys().next().value!);
    try {
      const result = await save();
      if (this.submissions.get(key) === now + 60_000) this.submissions.set(key, Date.now() + 15_000);
      return result;
    } catch (error) {
      if (this.submissions.get(key) === now + 60_000) this.submissions.delete(key);
      throw error;
    }
  }
}

export const trafficGuard = new TrafficGuard();
