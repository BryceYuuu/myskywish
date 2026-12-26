import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { assert } from './common';

// Separate, absolute lifetimes. Refreshing a Supabase session never renews these.
const lifetime = { pending: 300, active: 1800 };
type Stage = keyof typeof lifetime;
const expired = '验证已失效，请重新登录';
const unavailable = '验证器暂不可用，请联系项目管理员';
const secure = () => process.env.APP_ORIGIN?.startsWith('https://') === true;
const name = () => secure() ? '__Host-planet-admin' : 'planet-admin';

async function write(value: string, maxAge: number) {
  (await cookies()).set(name(), value, { secure: secure(), httpOnly: true, sameSite: 'strict', path: '/', maxAge });
}
export const clearAdminProof = () => write('', 0);

function sign(uid: string, session: string, payload: string) {
  return createHmac('sha256', process.env.RATE_LIMIT_SECRET!)
    .update(JSON.stringify(['planet-admin-v1', uid, session, payload])).digest('base64url');
}
async function issue(stage: Stage, uid: string, session: string, factorId: string) {
  const payload = [stage, Date.now() + lifetime[stage] * 1000, factorId].join('.');
  await write(payload + '.' + sign(uid, session, payload), lifetime[stage]);
}

// getClaims verifies the JWT. Never read authorization data from the cookie's user object.
async function verifiedSession(client: SupabaseClient, uid: string, stage: Stage, jwt?: string) {
  const { data, error } = await client.auth.getClaims(jwt);
  const c = data?.claims;
  if (error || !c || c.sub !== uid || !c.session_id || c.aal !== (stage === 'active' ? 'aal2' : 'aal1')) return null;
  return c.session_id;
}
async function readProof(client: SupabaseClient, user: User, stage: Stage) {
  const raw = (await cookies()).getAll().find(c => c.name === name())?.value;
  if (!raw) return null;
  const [kind, expires, factorId, signature, extra] = raw.split('.');
  if (kind !== stage || !factorId || !signature || extra !== undefined || !(Number(expires) > Date.now())) return null;
  const session = await verifiedSession(client, user.id, stage);
  if (!session) return null;
  const expected = Buffer.from(sign(user.id, session, [kind, expires, factorId].join('.')));
  const supplied = Buffer.from(signature);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
  return { session, factorId };
}

// Called only with the fresh password grant, after Turnstile and the allowlist.
export async function startAdminMfa(client: SupabaseClient, user: User, accessToken: string) {
  const session = await verifiedSession(client, user.id, 'pending', accessToken);
  assert(session, expired, 401);
  const { data, error } = await client.auth.mfa.listFactors();
  assert(!error && data, unavailable, 503);
  const existing = data.totp.find(f => f.status === 'verified');
  if (existing) {
    await issue('pending', user.id, session, existing.id);
    return { step: 'totp' };
  }
  // Never replace a verified device or offer a self-service reset.
  assert(!data.all.some(f => f.status === 'verified'), unavailable, 403);
  console.warn('[security] admin-mfa-enroll');
  const enrolled = await client.auth.mfa.enroll({ factorType: 'totp', issuer: 'MySkyWish' });
  assert(!enrolled.error && enrolled.data, unavailable, 503);
  const prefix = 'data:image/svg+xml;utf-8,';
  const svg = enrolled.data.totp.qr_code;
  assert(svg.startsWith(prefix), unavailable, 503);
  await issue('pending', user.id, session, enrolled.data.id);
  // Render only as an isolated image. No manual secret, URI or factor id in the JSON.
  return { step: 'totp', qrCode: 'data:image/svg+xml;base64,' + Buffer.from(svg.slice(prefix.length)).toString('base64') };
}

export async function finishAdminMfa(client: SupabaseClient, user: User, code: unknown, rate: () => Promise<void>) {
  const proof = await readProof(client, user, 'pending');
  assert(proof, expired, 401);
  await rate();
  const invalid = '动态验证码无效，请重试';
  assert(typeof code === 'string' && /^\d{6}$/.test(code), invalid, 401);
  const { data, error } = await client.auth.mfa.challengeAndVerify({ factorId: proof.factorId, code });
  assert(!error && data?.access_token, invalid, 401);
  const session = await verifiedSession(client, user.id, 'active', data.access_token);
  assert(session && session === proof.session, expired, 401);
  await issue('active', user.id, session, proof.factorId);
}

// user must be from auth.getUser(), so removing the device revokes access immediately.
export async function activeAdminMfa(client: SupabaseClient, user: User) {
  const proof = await readProof(client, user, 'active');
  return !!proof && !!user.factors?.some(f => f.id === proof.factorId && f.factor_type === 'totp' && f.status === 'verified');
}
