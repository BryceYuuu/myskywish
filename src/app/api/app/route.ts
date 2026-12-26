import { NextRequest, NextResponse } from 'next/server';
import { readAction } from '@/lib/server/request-input';
import { randomBytes } from 'node:crypto';
import { AppError, assert, DEFAULT_NICKNAME, idempotencyKey, publicationInput, validateInput } from '@/lib/server/common';
import { demoHandle, demoRate, demoStore } from '@/lib/server/demo';
import { liveHandle, networkKey, RateLimitError } from '@/lib/server/live';
import { getQuotaState } from '@/lib/server/quota-state';
import { trafficGuard, TrafficLimit } from '@/lib/server/traffic-guard';
import { mode } from '@/lib/server/config';
import { resolvePlacement } from '@/lib/server/placement';
import { COMMUNITY_READS, COMMUNITY_WRITES, communityAction, validateCommunity } from '@/lib/server/community';
import { demoCommunity, demoSubmission } from '@/lib/server/community-demo';
import { moderationEngine, reviewText } from '@/lib/server/moderation';
import { assertDemoActorActive } from '@/lib/server/operations-guard';
import { JOURNEY_READS, JOURNEY_WRITES, journeyAction } from '@/lib/server/journey';
import { demoJourney } from '@/lib/server/journey-demo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const READS = new Set(['session','placement','list','ranking','detail','mine','reactions','contacts','admin',...COMMUNITY_READS,...JOURNEY_READS]);
const WRITES = new Set(['publish','edit','withdraw','progress','contactPreference','react','report','contact','email','verify','demoAdmin','moderate','adminLogin','adminMfa','adminLogout',...COMMUNITY_WRITES,...JOURNEY_WRITES]);
const headers = { 'Cache-Control': 'private, no-store, max-age=0', 'Vary': 'Cookie', 'X-Content-Type-Options': 'nosniff' };
async function handler(req: NextRequest) {
  let scope: string | undefined;
  let issueCookie = false;
  try {
    const currentMode = mode();
    const { data: d, action } = await readAction(req);
    assert((req.method === 'POST' ? WRITES : READS).has(action), '不支持此操作', 405);
    // Placement is a read-only preview: it never creates an identity or sets a session cookie.
    if (action === 'placement') return NextResponse.json(resolvePlacement(req), { headers });
    if (currentMode === 'maintenance') {
      if (action === 'session') return NextResponse.json({ mode: 'maintenance', authenticated: false, emailVerified: false, admin: false, demoAdminAvailable: false, authEmailAvailable: false, mailAvailable: false }, { headers });
      throw new AppError('真实服务尚未配置完成，目前处于维护状态；没有保存或发送任何内容', 503);
    }
    let result: unknown;
    if (currentMode === 'demo' && (action === 'adminLogin' || action === 'adminMfa' || action === 'adminLogout')) throw new AppError('演示环境请使用模拟审核入口', 403);
    if (currentMode === 'demo') {
      const supplied = req.cookies.get('planet_demo_session')?.value;
      const validCookie = supplied && /^[a-f0-9]{64}$/.test(supplied);
      scope = validCookie ? supplied : randomBytes(32).toString('hex');
      // Public reads never compete with session initialization by setting a second cookie.
      issueCookie = !validCookie && (action === 'session' || req.method === 'POST');
      if (req.method === 'POST' && action !== 'demoAdmin') assertDemoActorActive(scope);
      if (req.method === 'POST') demoRate(`ip:${networkKey(req)}:${action}`, action === 'publish' ? 60 : 600);
      delete d.machineReview;
      let review;
      const previous = ['publish','reply'].includes(action) ? demoSubmission(scope,action,d.idempotencyKey) : null;
      if (!previous && ['publish','edit','reply'].includes(action)) {
        demoRate(`${scope}:machine-review`,30);
        if (action === 'edit') {
          const current = demoStore.lookup(scope, d.id);
          assert(current.owner === scope, '只能管理自己的灯', 403);
          // Include the retained public nickname in the exact version being reviewed.
          if (d.input && typeof d.input === 'object' && !Object.hasOwn(d.input, 'nickname')) {
            d.input = { ...d.input, nickname: current.nickname };
          }
        }
        if (action === 'publish') idempotencyKey(d.idempotencyKey);
        const checked = action === 'reply' ? validateCommunity(action,d)
          : action === 'publish' ? publicationInput(d.input, req) : validateInput(d.input);
        if(action!=='reply') assert(!(checked as {emailNotifications?:boolean}).emailNotifications,'演示模式不发送邮件通知',503);
        const body = String(checked.body);
        const nick = typeof checked.nickname === 'string' ? checked.nickname : '';
        const textToReview = nick && nick !== DEFAULT_NICKNAME ? `${nick}\n${body}` : body;
        if(action==='reply') { const idea=demoStore.lookup(scope,d.ideaId);assert(idea.status==='approved','内容不存在或已停止公开',404);assert(idea.repliesEnabled!==false,'作者已关闭回应'); }
        review = await reviewText(textToReview);
      }
      if(previous) result=previous;
      else if (journeyAction(action)) result = demoJourney(scope, action, d);
      else if(communityAction(action)) { result=demoCommunity(scope,action,d,review);if(action==='adminReview')result={...(result as object),engine:moderationEngine()}; }
      else result = demoHandle(scope, action, d, req, review);
    } else {
      trafficGuard.request(req, action, d, req.method === 'POST' ? getQuotaState().resources : {});
      result = await liveHandle(req, action, d);
    }
    const response = NextResponse.json(result ?? {}, { headers });
    if (scope && issueCookie) response.cookies.set('planet_demo_session', scope, { httpOnly: true, sameSite: 'strict', secure: req.nextUrl.protocol === 'https:', path: '/', maxAge: 60 * 60 * 24 * 365 });
    return response;
  } catch (error) {
    const known = error instanceof AppError;
    const response = NextResponse.json({ error: known ? error.message : error instanceof SyntaxError ? '请求格式不正确' : '服务暂时不可用，请稍后重试', ...(known && 'code' in error && error.code === 'CAPTCHA_REQUIRED' ? { code: 'CAPTCHA_REQUIRED' } : {}) }, { status: known ? error.status : error instanceof SyntaxError ? 400 : 503, headers });
    if (error instanceof RateLimitError || error instanceof TrafficLimit) response.headers.set('Retry-After', String(error.retryAfter));
    if (scope && issueCookie) response.cookies.set('planet_demo_session', scope, { httpOnly: true, sameSite: 'strict', path: '/', maxAge: 60 * 60 * 24 * 365, secure: req.nextUrl.protocol === 'https:' });
    return response;
  }
}
export const GET = handler;
export const POST = handler;
