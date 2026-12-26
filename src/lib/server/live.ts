import 'server-only';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createHmac } from 'node:crypto';
import { activeAdminMfa, clearAdminProof, finishAdminMfa, startAdminMfa } from './admin-mfa';
import { AppError, assert, chosenCity, filteredIdeas, filteredResult, idempotencyKey, ownDTO, publicationInput, publicDTO, textInput, validateInput, validProgress } from './common';
import { authEmailAvailable, mailAvailable, requireLive } from './config';
import type { DailyRankingResult, Idea, SessionInfo } from '../types';
import { COMMUNITY_READS, communityAction, validateCommunity } from './community';
import { moderationEngine, reviewText } from './moderation';
import { emptyJourney, journeyAction, validateJourney } from './journey';
import { networkKey, trafficGuard } from './traffic-guard';
import { getQuotaState, recordEmailAttempt } from './quota-state';

export { networkKey };

export function serviceClient() { requireLive(); return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (url, options) => fetch(url, { ...options, cache: 'no-store' }) } }); }
export async function userClient() {
  requireLive(); const jar = await cookies();
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, { cookies: { getAll: () => jar.getAll(), setAll: list => { for (const item of list) jar.set(item.name, item.value, { ...item.options, httpOnly: true, secure: process.env.APP_ORIGIN?.startsWith('https://'), sameSite: 'lax' }); } } });
}
function cleanError(error: { message: string } | null): never {
  if(error?.message.includes('内容已更新，请重新加载审核队列')) throw new AppError('内容已更新，请重新加载审核队列',409);
  if(error?.message.includes('账号已停用，暂时不能执行写入操作')) throw new AppError('账号已停用，暂时不能执行写入操作',403);
  const safe = ['需要管理员身份','只能管理自己的灯','内容不存在或已停止公开','内容已停止公开','作者暂不接收联系','请先验证你的联系邮箱','开启联系需要先验证邮箱','申请已处理或不存在','内容不存在或已撤回','内容已停止公开或不再接收联系','不能向自己的灯申请联系','请填写审核原因','无效的互动类型','互动状态格式不正确','只有需求内容支持「我也有这个需求」'];
  safe.push('审核原因格式不正确','审核原因请填写 0–500 个字符','邮箱转交渠道已停用，请使用站内回应','作者已关闭回应','回应不存在或已停止公开','被回应内容不可用，请回应主留言','只能撤回自己的回应','仅愿望作者可以标记他人的回应','开启邮件通知需要先验证邮箱','只能申诉自己的未通过或已下架内容','父内容已停止公开','回应不存在或已撤回','分页标识无效');
  safe.push('请选择有效的灯笼颜色','请先建立或恢复身份','收藏状态格式不正确','收藏已达到 500 盏，请先整理','内容编号无效','内容列表无效或过长','只能纪念自己已公开且已实现的愿望','云岛设置无效','城市暂未开放','声音选项无效','装饰选项无效','语言选项无效');
  const message = safe.find(s => error?.message.includes(s));
  throw new AppError(message || '服务暂时无法完成此操作，请稍后重试', message?.includes('管理员') || message?.includes('只能管理') ? 403 : 400);
}
export class RateLimitError extends AppError {
  readonly retryAfter: number;
  constructor(seconds: number) {
    super('操作太频繁，请稍后再试', 429);
    // app_rate groups attempts by floor(epoch / seconds), not a rolling window.
    this.retryAfter = seconds - Math.floor(Date.now() / 1000) % seconds;
  }
}
export async function liveRate(key: string, limit: number, seconds = 3600) {
  const { data, error } = await serviceClient().rpc('app_rate', { p_key: key, p_limit: limit, p_seconds: seconds });
  if (error) throw new AppError('安全校验暂不可用，请稍后重试', 503);
  if (!Number.isSafeInteger(data) || data < 1) throw new AppError('安全校验暂不可用，请稍后重试', 503);
  if (data > limit) throw new RateLimitError(seconds);
  return data as number;
}
export class CaptchaRequired extends AppError { code = 'CAPTCHA_REQUIRED'; constructor() { super('请完成人机验证后重试', 403); } }
function captchaToken(token: unknown): string { if (typeof token !== 'string' || !token) throw new CaptchaRequired(); return token; }
async function verifyCaptcha(token: unknown) {
  const value = captchaToken(token);
  assert(process.env.TURNSTILE_SECRET_KEY, '人机验证服务尚未配置，请稍后再试', 503);
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: value }), signal: AbortSignal.timeout(10000) });
  const data = await result.json() as { success: boolean; hostname?: string };
  const hostname = new URL(process.env.APP_ORIGIN!).hostname;
  assert(data.success && data.hostname === hostname, '人机验证已过期或来源不匹配，请重试', 403);
}
export async function admin(user: User | null, client: SupabaseClient) {
  return !!user?.email_confirmed_at && await activeAdminMfa(client, user) && await listedAdmin(user);
}
async function listedAdmin(user: User | null) {
  if (!user?.email_confirmed_at) return false;
  const { data, error } = await serviceClient().rpc('app_is_admin', { p_actor: user.id });
  if (error) throw new AppError('管理员权限校验暂不可用', 503);
  return data === true;
}
// Only public DTOs are shared. An invalidation replaces the whole generation,
// including pending reads, so a slow query cannot bring a removed wish back.
interface Snapshot<T> {
  cached?: { value: T; until: number };
  pending?: Promise<void>;
}
interface PublicReads {
  list: Snapshot<Idea[]>;
  ranking: Snapshot<DailyRankingResult>;
  details: Map<string, Promise<Idea | null>>;
}
function emptyPublicReads(): PublicReads { return { list: {}, ranking: {}, details: new Map() }; }
let publicReads = emptyPublicReads();
export function invalidatePublicIdeasCache() { publicReads = emptyPublicReads(); }

async function readPublic<T>(
  slot: (version: PublicReads) => Snapshot<T>, load: () => Promise<T>, ttl: number,
  deadline: (value: T) => number = () => Infinity,
): Promise<T> {
  // Retry an invalidated read or a ranking that crossed midnight in flight.
  for (let attempt = 0; attempt < 3; attempt++) {
    const version = publicReads;
    const entry = slot(version);
    if (entry.cached && Date.now() < entry.cached.until) return entry.cached.value;
    entry.cached = undefined;
    entry.pending ??= load().then(value => {
      if (version === publicReads) entry.cached = { value, until: Math.min(Date.now() + ttl, deadline(value)) };
    }).finally(() => { entry.pending = undefined; });
    await entry.pending;
    const cached = slot(version).cached;
    if (version === publicReads && cached && Date.now() < cached.until) return cached.value;
  }
  throw new AppError('公开内容暂时无法加载', 503);
}

async function loadIdeas(): Promise<Idea[]> {
  const client = serviceClient();
  const values: Idea[] = [];
  let cursor: string | undefined;
  for (;;) {
    const query = client.from('public_ideas').select('id,data').order('id').limit(500);
    const { data, error } = await (cursor ? query.gt('id', cursor) : query);
    if (error) throw new AppError('公开内容暂时无法加载', 503);
    values.push(...data.map(row => publicDTO(row.data as Idea)));
    if (data.length < 500) return values;
    const last = data[data.length - 1].id;
    if (typeof last !== 'string' || !last || (cursor && last <= cursor)) throw new AppError('公开内容暂时无法加载', 503);
    cursor = last;
  }
}

async function loadRanking(): Promise<DailyRankingResult> {
  const value = await readRPC(serviceClient(), 'daily_ranking') as DailyRankingResult;
  return {
    date: value.date, timeZone: 'Asia/Shanghai', startsAt: value.startsAt, endsAt: value.endsAt,
    limit: 50, total: value.total, hasDemoBaseline: false,
    items: value.items.map(item => ({ rank: item.rank, idea: publicDTO(item.idea), score: item.score, daily: item.daily, simulated: false })),
  };
}

async function loadDetail(id: string) {
  const { data, error } = await serviceClient().from('public_ideas').select('data').eq('id', id).maybeSingle();
  if (error) throw new AppError('公开内容暂时无法加载', 503);
  return data ? publicDTO(data.data as Idea) : null;
}
export async function getPublicIdea(id: string): Promise<Idea | null> {
  if (!/^[a-f0-9-]{36}$/i.test(id)) return null;
  // A detail lookup always checks visibility in the database. Only overlap is shared.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { details } = publicReads;
    let request = details.get(id);
    if (!request) {
      request = loadDetail(id).finally(() => { details.delete(id); });
      details.set(id, request);
    }
    const result = await request;
    if (details === publicReads.details) return result;
  }
  throw new AppError('公开内容暂时无法加载', 503);
}
async function readRPC(client: SupabaseClient, name: string, args = {}) { const { data, error } = await client.rpc(name, args); if (error) cleanError(error); return data; }
export async function liveHandle(req: Request, action: string, d: Record<string, unknown>): Promise<unknown> {
  requireLive();
  delete d.machineReview;
  if (action === 'contact' || action === 'contactPreference' && d.enabled !== false || action === 'moderate' && d.target === 'contact') throw new AppError('邮箱转交渠道已停用，请使用站内回应', 410);
  if (action === 'demoReply') throw new AppError('真实模式不提供模拟回应', 403);
  if (communityAction(action)) d = validateCommunity(action, d);
  if (journeyAction(action)) d = { ...validateJourney(action, d), ...(d.captchaToken ? { captchaToken: d.captchaToken } : {}) };
  if (action === 'list') {
    const cityId = chosenCity({ locationId: d.cityId });
    assert(d.cityId === undefined || cityId, '请选择有效的城市');
    const published = await readPublic(v => v.list, loadIdeas, 30_000);
    const source = cityId ? published.filter(v => v.location?.level === 'city' && v.location.id === cityId) : published;
    if (d.mapFormat === 1) return { mapFormat: 1, ideas: filteredIdeas(source, d.filters) };
    return filteredResult(source, d.filters);
  }
  if (action === 'ranking') return readPublic(v => v.ranking, loadRanking, 10_000, value => Date.parse(value.endsAt));
  if (action === 'detail') { const result = await getPublicIdea(String(d.id)); assert(result, '内容不存在或已停止公开', 404); return result; }
  if (action === 'adminLogin') {
    // Password sign-in exists only for administrators; any other account is signed out again.
    // Every failure returns the same message, so the form never reveals which part was wrong.
    const denied = () => { console.warn('[security] admin-login-failed'); return new AppError('账号或密码不正确', 401); };
    const email = typeof d.email === 'string' ? d.email.trim().toLowerCase() : '';
    const password = typeof d.password === 'string' ? d.password : '';
    if (!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254 || password.length < 8 || password.length > 128) throw denied();
    const token = captchaToken(d.captchaToken);
    await liveRate(`network:${networkKey(req)}:adminLogin`, 20);
    await liveRate(`adminLogin:${createHmac('sha256', process.env.RATE_LIMIT_SECRET!).update(email).digest('hex')}`, 10);
    const auth = await userClient();
    const { data, error } = await auth.auth.signInWithPassword({ email, password, options: { captchaToken: token } });
    if (error || !data.user || !data.session) throw denied();
    if (!(await listedAdmin(data.user))) { await auth.auth.signOut({ scope: 'local' }); throw denied(); }
    try {
      return await startAdminMfa(auth, data.user, data.session.access_token);
    } catch (error) { console.warn('[security] admin-login-failed'); throw error; }
  }
  if (action === 'adminLogout') { const auth = await userClient(); await clearAdminProof(); await auth.auth.signOut({ scope: 'local' }); return { message: '已退出审核后台' }; }
  const client = await userClient();
  // Recovery only uses the supplied OTP. Linking must still check the original identity.
  const recovery = (action === 'email' || action === 'verify') && d.purpose === 'recover';
  let user = recovery ? null : (await client.auth.getUser()).data.user;
  if (action === 'adminMfa') {
    try {
      assert(user && await listedAdmin(user), '验证已失效，请重新登录', 401);
      const uid = user.id;
      await finishAdminMfa(client, user, d.code, async () => {
        await liveRate(`network:${networkKey(req)}:adminMfa`, 12, 300);
        await liveRate(`adminMfa:${uid}`, 5, 300);
      });
    } catch (error) { console.warn('[security] admin-login-failed'); throw error; }
    console.warn('[security] admin-login-ok');
    return { message: '已登录审核后台' };
  }
  // A signed-in anonymous account can own content. Only a missing identity has
  // the fixed empty results defined by app_journey_read and app_community_read.
  if (!user) {
    if (action === 'journey') return emptyJourney();
    if (action === 'myReplies' || action === 'myAppeals') return [];
    if (action === 'notifications') return { items: [], nextCursor: null, unreadCount: 0 };
    if (action === 'notificationPreferences') return { emailNotifications: false, emailVerified: false, emailAvailable: mailAvailable() };
  }
  if (action === 'journey') return readRPC(serviceClient(), 'app_journey_read', { p_actor: user?.id || null });
  if (COMMUNITY_READS.includes(action)) {
    if (action === 'adminReview') assert(await admin(user, client), '需要管理员身份', 403);
    const result = await readRPC(serviceClient(), 'app_community_read', { p_actor: user?.id || null, p_action: action, p_data: d });
    return action === 'adminReview' ? { ...result, engine: moderationEngine() } : action === 'notificationPreferences' ? { ...result, emailAvailable: mailAvailable() } : result;
  }
  if (action === 'session') return { mode: 'live', authenticated: !!user, emailVerified: !!user?.email_confirmed_at, ...(user?.email_confirmed_at ? { email: user.email } : {}), admin: await admin(user, client), demoAdminAvailable: false, authEmailAvailable: authEmailAvailable(), mailAvailable: mailAvailable() } satisfies SessionInfo;
  if (action === 'mine') return user ? (await readRPC(client, 'my_ideas')).map(ownDTO) : [];
  if (action === 'contacts') return user ? await readRPC(client, 'my_contacts') : [];
  if (action === 'reactions') return user ? (await readRPC(client, 'my_reactions', { p_id: d.id })) || { support: false, same_need: false, dislike: false } : { support: false, same_need: false, dislike: false };
  if (action === 'demoAdmin') throw new AppError('真实模式不提供演示管理员入口', 403);
  if (action === 'admin') { assert(await admin(user, client), '需要管理员身份', 403); return readRPC(serviceClient(), 'app_admin', { p_actor: user!.id }); }
  const networkRate = () => liveRate(`network:${networkKey(req)}:${action}`, ['email', 'verify'].includes(action) ? 30 : 200);
  if (action === 'email' || action === 'verify') {
    assert(authEmailAvailable(), '身份验证邮件尚未配置，邮箱绑定与恢复暂不可用', 503);
    const email = textInput(d.email, 3, 254, '邮箱').toLowerCase();
    assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), '请填写有效邮箱');
    assert(d.purpose === 'link' || d.purpose === 'recover', '邮箱操作无效');
    // The client first requests a challenge and then retries with its token.
    // Count only the retry against the recipient's send quota.
    if (action === 'email') captchaToken(d.captchaToken);
    await networkRate();
    await liveRate(`email:${createHmac('sha256', process.env.RATE_LIMIT_SECRET!).update(email).digest('hex')}:${action}`, action === 'verify' ? 15 : 5);
    if (action === 'email') {
      if (d.purpose === 'recover') {
        assert(recordEmailAttempt('recover'), '邮件额度暂时不足，请稍后再试', 429);
        // shouldCreateUser=false prevents recovery from registering a second owner.
        const { error } = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: false, captchaToken: d.captchaToken as string } });
        if (error && !/not found|not allowed|signups not allowed/i.test(error.message)) throw new AppError('验证邮件暂时无法发送，请稍后重试', 503);
        return { message: '如果该邮箱已绑定账号，验证码已发送。恢复不会合并此设备上的匿名内容。' };
      }
      if (user) await verifyCaptcha(d.captchaToken);
      if (!user) {
        trafficGuard.newIdentity(req, getQuotaState().resources);
        await liveRate(`identity:${networkKey(req)}`, 12);
        const { data, error } = await client.auth.signInAnonymously({ options: { captchaToken: d.captchaToken as string } });
        if (error || !data.user) throw new AppError('暂时无法建立匿名身份', 503);
        user = data.user;
      }
      assert(user.is_anonymous || !user.email, '当前身份已绑定邮箱；第一版不支持更换邮箱');
      assert(recordEmailAttempt('link'), '暂缓绑定新邮箱，已绑定的邮箱仍可登录', 429);
      const { error } = await client.auth.updateUser({ email });
      if (error) throw new AppError('该邮箱可能已绑定其他账号，或验证邮件暂时无法发送。请使用恢复账号；内容不会自动转移。', 409);
      return { message: '验证码已发送。验证后会保留当前身份和内容归属；不会自动订阅邮件通知。' };
    }
    const token = textInput(d.token, 6, 12, '验证码'); assert(/^\d+$/.test(token), '验证码格式不正确');
    if (d.purpose === 'link') assert(user, '当前匿名身份已失效，请重新开始绑定', 401);
    const previousId = user?.id;
    const { data, error } = await client.auth.verifyOtp({ email, token, type: d.purpose === 'link' ? 'email_change' : 'email' });
    if (error || !data.user) throw new AppError('验证码无效或已过期，请重新获取');
    if (d.purpose === 'link' && previousId !== data.user.id) { await client.auth.signOut(); throw new AppError('身份关联发生冲突，已停止操作；没有转移内容', 409); }
    return { message: d.purpose === 'link' ? '邮箱已验证，当前内容仍属于你；邮件通知需另行自愿订阅。' : '已恢复该邮箱对应的账号。原匿名身份的内容不会自动合并。' };
  }
  // Validate before creating an identity, so malformed forms never create Auth records.
  await networkRate();
  if (action === 'publish' || action === 'edit') { d.input = action === 'publish' ? publicationInput(d.input, req) : validateInput(d.input); if ((d.input as { emailNotifications?: boolean }).emailNotifications) { assert(mailAvailable(), '邮件通知服务尚未配置', 503); assert(user?.email_confirmed_at, '开启邮件通知需要先验证邮箱'); } }
  if (action === 'publish' || action === 'contact') d.idempotencyKey = idempotencyKey(d.idempotencyKey);
  if (action === 'progress') validProgress(d.progress);
  if (action === 'react') { assert(d.kind === 'support' || d.kind === 'same_need' || d.kind === 'dislike', '无效的互动类型'); assert(typeof d.active === 'boolean', '互动状态格式不正确'); }
  if (action === 'report') d.reason = textInput(d.reason, 5, 500, '举报原因');
  if (action === 'contactPreference') assert(typeof d.enabled === 'boolean', '联系偏好格式不正确');
  if (action === 'notificationPreferencesSet' && d.enabled) { assert(mailAvailable(), '邮件通知服务尚未配置', 503); assert(user?.email_confirmed_at, '开启邮件通知需要先验证邮箱'); }
  if (action === 'moderate' || action === 'review') assert(await admin(user, client), '需要管理员身份', 403);
  if (action === 'moderate') { d.reason = textInput(d.reason ?? '', 0, 500, '审核原因'); }
  if (!user) {
    assert(['publish', 'react', 'report', 'reply', 'reportReply', 'encounter', 'bookmarkSet', 'bookmarkImport', 'profileSet'].includes(action), '请先建立或恢复身份', 401);
    captchaToken(d.captchaToken);
    trafficGuard.newIdentity(req, getQuotaState().resources);
    await liveRate(`identity:${networkKey(req)}`, 12);
    const { data, error } = await client.auth.signInAnonymously({ options: { captchaToken: d.captchaToken as string } });
    if (error || !data.user) throw new AppError('暂时无法建立匿名身份，请稍后重试', 503);
    user = data.user;
  }
  await readRPC(serviceClient(), 'app_actor_active', { p_actor:user.id });
  const count = await liveRate(`user:${user.id}:${action}`, action === 'publish' ? 10 : action === 'reply' ? 20 : ['report','reportReply','appeal'].includes(action) ? 15 : action === 'encounter' ? 120 : 150);
  if (count > (action === 'publish' ? 3 : action === 'react' ? 50 : journeyAction(action) ? 100 : 10)) await verifyCaptcha(d.captchaToken);
  if (journeyAction(action)) return readRPC(serviceClient(), 'app_journey_mutate', { p_actor: user.id, p_action: action, p_data: d });
  if (['publish','reply','reportReply','appeal'].includes(action)) {
    const previous = await readRPC(serviceClient(), 'app_community_read', { p_actor:user.id,p_action:'submission',p_data:{ action, idempotencyKey:d.idempotencyKey } });
    if (previous) return previous;
  }
  const actor = user.id;
  return trafficGuard.submission(actor, action, d, async () => {
    if (['publish','edit','reply'].includes(action)) {
      if(action==='reply'||action==='edit') await readRPC(serviceClient(),'app_community_read',{p_actor:actor,p_action:'preflight',p_data:{...d,action}});
      const body = action==='reply' ? String(d.body) : (d.input as {body:string}).body;
      const nick = action==='reply' ? String(d.nickname ?? '') : String((d.input as {nickname?:string}).nickname ?? '');
      d.machineReview = await reviewText(nick && nick !== '一位点灯的人' ? `${nick}\n${body}` : body);
    }
    try {
      const result = await readRPC(serviceClient(), 'app_mutate', { p_actor: actor, p_action: action, p_data: d });
      return action === 'notificationPreferencesSet' ? { ...result, emailAvailable: mailAvailable() } : result;
    } finally {
      // A lost RPC response does not mean the transaction was rolled back.
      if (['publish', 'edit', 'withdraw', 'progress', 'react', 'moderate', 'review'].includes(action)) invalidatePublicIdeasCache();
    }
  });
}
