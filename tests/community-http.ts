import assert from 'node:assert/strict';

const base = process.env.APP_TEST_URL;
if (!base) throw new Error('Set APP_TEST_URL to this project’s running demo preview.');
const origin = new URL(base).origin;
function client() {
  let cookie = '';
  return async (action: string, data: Record<string, unknown> = {}, write = false, overrides: Record<string, string> = {}) => {
    const response = await fetch(write ? `${origin}/api/app` : `${origin}/api/app?action=${action}&data=${encodeURIComponent(JSON.stringify(data))}`, {
      method: write ? 'POST' : 'GET',
      headers: { ...(cookie ? { Cookie: cookie } : {}), ...(write ? { 'Content-Type': 'application/json', Origin: origin, 'X-Requested-With': 'inspiration-planet' } : {}), ...overrides },
      body: write ? JSON.stringify({ action, ...data }) : undefined,
      signal: AbortSignal.timeout(30000),
    });
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const body = await response.json();
    return { response, body };
  };
}
const owner = client(), outsider = client();
const input = { type: 'need', body: '希望周末能与邻居一起整理社区书架，想听听大家的建议。', tags: ['生活'], intent: '希望得到建议', acceptsContact: false, consent: true };
async function ok(action: string, data: Record<string, unknown> = {}, write = false) {
  if (write && action === 'review' && ['idea','reply'].includes(String(data.target)) && data.expectedRevision === undefined) {
    const queue = await owner('adminReview');
    const item = queue.body[data.target === 'idea' ? 'ideas' : 'replies']?.find((item: {id:string}) => item.id === data.id);
    assert.ok(item, 'Review target must be loaded before deciding.');
    data = {...data, expectedRevision:item.revision};
  }
  const result = await owner(action, data, write);
  assert.equal(result.response.status, 200, `${action}: ${JSON.stringify(result.body)}`);
  return result.body;
}

async function run() {
  assert.equal((await ok('session')).mode, 'demo', 'Only run mutations against the explicitly marked demo environment.');
  await outsider('session');
  assert.equal((await owner('adminReview')).response.status, 403);
  assert.equal((await owner('reply', {}, false)).response.status, 405);
  assert.equal((await owner('reply', {}, true, { Origin: 'https://untrusted.invalid' })).response.status, 403);
  const idea = await ok('publish', { input, idempotencyKey: 'community-http-wish', machineReview:{engine:'openai',mode:'enforce',decision:'approve'} }, true);
  assert.equal(idea.status, 'pending');
  assert.equal((await owner('replies', { ideaId: idea.id })).response.status, 404);
  await ok('demoAdmin', {}, true);
  await ok('review', { target: 'idea', id: idea.id, decision: 'approve', reason: '' }, true);
  const reviewedVersion = (await ok('adminReview')).ideas.find((item: {id:string}) => item.id === idea.id).revision;
  await ok('edit', {id:idea.id,input:{...input,body:'希望建立社区共享书架，请大家建议一个方便维护的借阅办法。'}},true);
  assert.equal((await owner('review',{target:'idea',id:idea.id,decision:'approve',reason:'已阅读内容，符合社区规则。',expectedRevision:reviewedVersion},true)).response.status,409,'A stale moderator view must not approve newly edited content.');
  await ok('review',{target:'idea',id:idea.id,decision:'approve',reason:'已阅读修改后的内容。'},true);
  const empty = await ok('replies', { ideaId: idea.id });
  assert.deepEqual(empty.items, []); assert.equal(empty.canManage, true); assert.equal(empty.repliesEnabled, true);

  const replyInput = { ideaId: idea.id, body: '可以先试着每周办一次小型的读书分享活动。', parentId: null, idempotencyKey: 'community-http-own-reply', machineReview:{engine:'openai',mode:'enforce',decision:'approve'} };
  const replies = await Promise.all(Array.from({ length: 3 }, () => ok('reply', replyInput, true)));
  assert.ok(replies.every(reply => reply.id === replies[0].id));
  const mine = replies[0]; assert.equal(mine.status, 'pending');
  assert.deepEqual((await ok('replies', { ideaId: idea.id })).items, [], 'Pending responses are visible only through the writer’s private myReplies endpoint.');
  assert.ok((await ok('myReplies')).some((reply: { id: string }) => reply.id === mine.id));
  assert.deepEqual((await outsider('myReplies')).body, []);
  assert.equal((await outsider('review', { target: 'reply', id: mine.id, decision: 'approve', reason: '已阅读内容，符合社区规则。', admin: true }, true)).response.status, 403);
  await ok('review', { target: 'reply', id: mine.id, decision: 'approve', reason: '已阅读内容，符合社区规则。' }, true);
  assert.equal((await ok('notifications')).unreadCount, 0, 'Do not notify a person about their own response.');

  const sample = await ok('demoReply', { ideaId: idea.id, idempotencyKey: 'community-http-sample' }, true);
  assert.equal(sample.example, true); assert.equal(sample.isMine, false);
  assert.equal((await ok('notifications')).unreadCount, 0, 'Pending responses must not notify.');
  await ok('review', { target: 'reply', id: sample.id, decision: 'approve', reason: '已阅读内容，符合社区规则。' }, true);
  await ok('review', { target: 'reply', id: sample.id, decision: 'approve', reason: '已阅读内容，符合社区规则。' }, true);
  let notifications = await ok('notifications');
  assert.equal(notifications.items.length, 1); assert.equal(notifications.unreadCount, 1);
  assert.equal(notifications.items[0].replyId, sample.id);
  for (const field of ['body', 'email', 'owner', 'owner_id', 'recipient', 'recipient_id']) assert.equal(field in notifications.items[0], false);
  assert.equal((await outsider('notifications')).body.unreadCount, 0);
  await ok('readNotifications', { ids: [notifications.items[0].id] }, true);
  assert.equal((await ok('notifications')).unreadCount, 0);
  const page = await ok('replies', { ideaId: idea.id });
  assert.equal(page.items.length, 2);
  for (const reply of page.items) for (const field of ['email', 'owner', 'owner_id', 'authorId', 'userId', 'machineReview']) assert.equal(field in reply, false);
  await ok('helpfulReply', { id: sample.id, active: true }, true);
  assert.equal((await ok('replies', { ideaId: idea.id })).items.find((reply: { id: string }) => reply.id === sample.id).helpful, true);
  assert.ok([403, 404].includes((await owner('withdrawReply', { id: sample.id }, true)).response.status));
  await ok('reportReply', { id: sample.id, reason: '这是一条用于审核流程验证的举报说明。', idempotencyKey: 'community-http-report' }, true);
  let queue = await ok('adminReview');
  const report = queue.reports.find((item: { targetId: string }) => item.targetId === sample.id);
  assert.ok(report); await ok('review', { target: 'report', id: report.id, decision: 'resolve', reason: '已查看上下文，保留示例回应。' }, true);
  await ok('review', { target: 'reply', id: mine.id, decision: 'remove', reason: '' }, true);
  assert.ok(!(await ok('myReplies')).find((item:any) => item.id === mine.id).reason, 'A blank moderation note must stay blank.');
  const appeal = await ok('appeal', { target: 'reply', id: mine.id, reason: '请结合愿望上下文再次复核这条建议。', idempotencyKey: 'community-http-appeal' }, true);
  queue = await ok('adminReview'); assert.ok(queue.appeals.some((item: { id: string }) => item.id === appeal.id));
  await ok('review', { target: 'reply', id: mine.id, decision: 'approve', reason: '复核后恢复。' }, true);
  await ok('review', { target: 'appeal', id: appeal.id, decision: 'resolve', reason: '已复核并恢复回应。' }, true);
  assert.ok((await ok('myAppeals')).some((item: { id: string; status: string }) => item.id === appeal.id && item.status === 'resolved'));

  await ok('replySettings', { ideaId: idea.id, enabled: false }, true);
  assert.equal((await ok('replies', { ideaId: idea.id })).repliesEnabled, false);
  assert.ok((await owner('reply', { ...replyInput, idempotencyKey: 'community-http-closed' }, true)).response.status >= 400);
  await ok('review', { target: 'reply', id: sample.id, decision: 'remove', reason: '测试下架后的提醒访问边界。' }, true);
  notifications = await ok('notifications');
  assert.equal(notifications.items[0].available, false);
  assert.equal(notifications.items[0].ideaId, null); assert.equal(notifications.items[0].replyId, null);
  await ok('withdrawReply', { id: mine.id }, true);
  assert.deepEqual((await ok('replies', { ideaId: idea.id })).items, []);
  await ok('withdraw', { id: idea.id }, true);
  assert.equal((await owner('replies', { ideaId: idea.id })).response.status, 404);
  assert.equal((await outsider('detail', { id: idea.id })).response.status, 404);
  const preferences = await ok('notificationPreferences');
  assert.equal(preferences.emailNotifications, false); assert.equal(preferences.emailAvailable, false);
  assert.ok((await owner('notificationPreferencesSet', { enabled: true }, true)).response.status >= 400);
  assert.equal((await ok('notificationPreferences')).emailNotifications, false);
  assert.equal((await owner('contact', { id: idea.id, message: '旧联系流程应已停用', consent: true, idempotencyKey: 'community-http-old-contact' }, true)).response.status, 410);
  assert.equal((await owner('contactPreference', { id: idea.id, enabled: true }, true)).response.status, 410);
  assert.equal((await fetch(`${origin}/api/mail-worker`, { method: 'POST' })).status, 401);
  console.log('PASS: demo HTTP reply approval/withdrawal, idempotency, isolation, permissions, CSRF, notification deduplication and read state, helpful response, reports, appeals, closed replies, removed-content redaction, disabled email and retired contact transport.');
}
void run();
