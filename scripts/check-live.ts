import { DEFAULT_FILTERS } from '../src/lib/types';

function readPath(action: string, data: object = {}, endpoint = 'app') {
  const query = new URLSearchParams({ action, data: JSON.stringify(data) });
  return `/api/${endpoint}?${query}`;
}

// A logged-out session and cached responses can survive a DB outage.
// Check a direct read alongside the public routes, without user credentials.
const checks = [
  {
    path: '/api/health?keepalive=db', label: '数据库直读',
    valid: (v: Record<string, unknown>) => v.ok === true && v.mode === 'live' && v.db === 'ok',
  },
  {
    path: readPath('session'), label: '会话',
    valid: (v: Record<string, unknown>) => v.mode === 'live' && v.authenticated === false,
  },
  {
    path: readPath('list', { filters: DEFAULT_FILTERS }), label: '公开愿望',
    valid: (v: Record<string, unknown>) => Array.isArray(v.ideas) && v.ideas.length === v.total && Array.isArray(v.points),
  },
  {
    path: readPath('ranking'), label: '今日热榜',
    valid: (v: Record<string, unknown>) => Array.isArray(v.items) && typeof v.date === 'string' && v.hasDemoBaseline === false,
  },
  {
    path: readPath('publicScenes', {}, 'operations'), label: '城市场景',
    valid: (v: Record<string, unknown>) => v.mode === 'live' && Array.isArray(v.scenes),
  },
];

async function main() {
  const origin = process.env.APP_ORIGIN;
  if (!origin || new URL(origin).protocol !== 'https:' || new URL(origin).origin !== origin)
    throw new Error('Set APP_ORIGIN to the HTTPS origin of your own live deployment.');
  for (const { path, label, valid } of checks) {
    const url = new URL(path, origin);
    const start = Date.now();
    let result = '连接失败或超时';
    try {
      const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(60_000) });
      result = `HTTP ${res.status}`;
      if (res.ok) {
        const value = await res.json().catch(() => null);
        if (value && valid(value)) {
          console.log(`✓ ${label}  ${result}  ${Date.now() - start} ms`);
          continue;
        }
        result += '，响应内容不符合正式站预期';
      }
    } catch {
      // Do not print response bodies, user content, or request details.
    }
    console.error(`✗ ${label}  ${result}  ${Date.now() - start} ms`);
    process.exitCode = 1;
  }
}

void main();
