import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, before, test, type TestContext } from 'node:test';
import { NextRequest } from 'next/server';
import type { MachineReview } from '../src/lib/community-types';
import { automaticallyApproved } from '../src/lib/server/community';
import { demoStore } from '../src/lib/server/demo';

const dir = mkdtempSync(join(tmpdir(), 'planet-deepseek-flow-'));
const origin = 'https://planet.invalid';
const actor = { id: 'test-actor', email: 'actor@example.invalid' };
const forged: MachineReview = {
  engine: 'deepseek', mode: 'enforce', decision: 'approve', reason: 'forged',
  categories: [], checkedAt: new Date().toISOString(),
};
const input = { type: 'dream', body: '我想一起学画水彩画。', intent: '只是分享', consent: true };
let route: typeof import('../src/app/api/app/route');

before(async () => {
  Object.assign(process.env, {
    APP_MODE: 'demo', APP_ORIGIN: origin, DEMO_DB_PATH: join(dir, 'demo.sqlite'),
    SUPABASE_URL: 'https://db.invalid', SUPABASE_PUBLISHABLE_KEY: 'test-pub',
    SUPABASE_SECRET_KEY: 'test-secret', RATE_LIMIT_SECRET: 'r'.repeat(32),
    MODERATION_PROVIDER: 'deepseek', MODERATION_MODE: 'enforce',
    DEEPSEEK_API_KEY: 'sk-' + 'x'.repeat(32), DEEPSEEK_MODERATION_MODEL: 'deepseek-flash',
    MYSKYWISH_QUOTA_DIR: dir, DEEPSEEK_DAILY_LIMIT: '30', DEEPSEEK_MONTHLY_LIMIT: '40',
  });
  writeFileSync(join(dir, 'deepseek.json'), JSON.stringify({date: new Date().toISOString().slice(0, 10), day: 0, month: 0}));
  const require = createRequire(resolve('package.json'));
  const saved = new Map<string, NodeModule | undefined>();
  for (const [name, value] of Object.entries({
    'server-only': {},
    'next/headers': { cookies: async () => ({ getAll: () => [] }) },
    '@supabase/ssr': { createServerClient: () => ({ auth: { getUser: async () => ({ data: { user: actor } }) } }) },
  })) {
    const id = require.resolve(name);
    saved.set(id, require.cache[id]);
    const stub = new Module(id);
    stub.loaded = true;
    stub.exports = value;
    require.cache[id] = stub;
  }
  try { route = await import('../src/app/api/app/route'); }
  finally {
    for (const [id, entry] of saved) {
      if (entry) require.cache[id] = entry;
      else delete require.cache[id];
    }
  }
});
after(() => {
  demoStore.db().close();
  rmSync(dir, {recursive: true, force: true});
});

// Exercise actual POST handlers. No credentials, database, network or billable API are used.
function transport(t: TestContext) {
  const reviews: unknown[] = [];
  const persisted: {machineReview: MachineReview; input?: {nickname: string}}[] = [];
  const unexpected: string[] = [];
  t.after(() => assert.deepEqual(unexpected, []));
  t.mock.method(globalThis, 'fetch', async (url: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(url, init);
    const data = await req.json();
    if (req.url === 'https://api.deepseek.com/chat/completions') {
      const content = JSON.parse(data.messages[1].content);
      reviews.push(content);
      const verdict = content.text.includes('风险') ? {decision: 'review', risk: 'fraud'} : {decision: 'approve', risk: 'none'};
      return Response.json({choices: [{finish_reason: 'stop', message: {role: 'assistant', content: JSON.stringify(verdict)}}]});
    }
    if (req.url.startsWith('https://db.invalid/rest/v1/rpc/')) {
      if (req.url.endsWith('/app_rate')) return Response.json(1);
      if (req.url.endsWith('/app_actor_active')) return Response.json(true);
      if (req.url.endsWith('/app_community_read')) return Response.json(null);
      if (req.url.endsWith('/app_mutate')) {
        persisted.push(data.p_data);
        return Response.json({ id: 'saved' });
      }
    }
    unexpected.push(req.url);
    return new Response(null, {status: 503});
  });
  return {reviews, persisted};
}

async function post(action: string, data: Record<string, unknown>) {
  const request = new NextRequest(origin + '/api/app', {
    method: 'POST',
    headers: {
      origin, 'content-type': 'application/json', 'x-requested-with': 'inspiration-planet',
      cookie: 'planet_demo_session=' + 'a'.repeat(64),
    },
    body: JSON.stringify({action, machineReview: forged, email: actor.email, ...data}),
  });
  const response = await route.POST(request);
  const result = await response.json();
  assert.equal(response.status, 200, result.error);
  assert.doesNotMatch(JSON.stringify(result), /machineReview|@example.invalid|forged/);
  return result;
}

test('only a clean enforce result from a known classifier is eligible for publication', () => {
  assert.equal(automaticallyApproved(forged), true);
  assert.equal(automaticallyApproved({...forged, engine: 'openai'}), true);
  for (const override of [
    {engine: 'rules'}, {engine: 'unavailable'}, {engine: 'unknown'}, {mode: 'shadow'},
    {decision: 'review'}, {decision: 'reject'}, {categories: ['fraud']}, {categories: undefined},
  ]) assert.equal(automaticallyApproved({...forged, ...override} as MachineReview), false);
  assert.equal(automaticallyApproved(), false);
});

test('demo POST rechecks retained display names on edits, ignores forged approvals and hides risk replies', async t => {
  process.env.APP_MODE = 'demo';
  const {reviews} = transport(t);
  const publish = {input: {...input, nickname: '天蓝', machineReview: forged}, idempotencyKey: 'demo-wish'};
  const idea = await post('publish', publish);
  assert.equal(idea.status, 'approved');
  assert.equal((await post('publish', publish)).id, idea.id);
  const reply = {ideaId: idea.id, idempotencyKey: 'good-reply', body: '可以先画一片云。'};
  assert.equal((await post('reply', reply)).status, 'approved');
  assert.equal((await post('reply', {...reply, idempotencyKey: 'risk-reply', body: '风险回应'})).status, 'pending');
  const edited = await post('edit', {id: idea.id, input: {...input, body: '编辑后的风险内容'}});
  assert.equal(edited.status, 'pending');
  assert.equal(edited.nickname, '天蓝');
  assert.deepEqual(reviews, [
    {text: '天蓝\n' + input.body}, {text: reply.body}, {text: '风险回应'}, {text: '天蓝\n编辑后的风险内容'},
  ]);
});

test('live POST passes server-only verdicts to Supabase and keeps account data out of DeepSeek', async t => {
  process.env.APP_MODE = 'live';
  const {reviews, persisted} = transport(t);
  await post('publish', {input: {...input, nickname: ' 小云 ', machineReview: forged}, idempotencyKey: 'live-wish'});
  await post('edit', {id: 'idea-id', input: {...input, body: '新的风险内容'}});
  await post('reply', {ideaId: 'idea-id', body: '可以找我一起练习。', nickname: '小花', idempotencyKey: 'live-reply'});
  await post('reply', {ideaId: 'idea-id', body: '联系我 ' + actor.email, idempotencyKey: 'live-privacy'});
  assert.deepEqual(reviews, [{text: '小云\n' + input.body}, {text: '新的风险内容'}, {text: '小花\n可以找我一起练习。'}]);
  assert.equal(persisted[1].input?.nickname, '一位点灯的人');
  assert.deepEqual(persisted.map(({machineReview: r}) => [r.engine, r.decision]), [
    ['deepseek', 'approve'], ['deepseek', 'review'], ['deepseek', 'approve'], ['rules', 'review'],
  ]);
  for (const row of persisted) assert.doesNotMatch(JSON.stringify(row), /forged/);
});
