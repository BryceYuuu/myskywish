import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { assess, check, errors } from '../ops/security-watch/watch.mjs';

const now = Date.parse('2026-12-24T01:00Z'), minute = 60_000;
const q = { day: 4, month: 8, users: 2, bytes: 50_000, date: '2026-12-24', sampled: now };
const normal = { web: true, db: true, cpu: .5, freeMem: .6, freeDisk: .8, failed: false, logins: [] as string[], errors: [0, 0] };
const conf = { enabled: true, key: 're_' + 'X'.repeat(32), to: 'owner@example.invalid' };
const failed = { ...normal, failed: true };

test('only recent, exact status lines count; no unbounded reads', () => {
  const dir = mkdtempSync(join(tmpdir(), 'msw-watch-')), file = join(dir, 'log');
  try {
    const sec = now/1000;
    writeFileSync(file, [`${sec}.000 500`, 'x'.repeat(65536), `${sec-301}.000 499`, `${sec+4}.000 500`,
      `${sec}.000 400`, `${sec}.000 405 path`, `${sec}.000 503`, `${sec}.000 299`].join('\n'));
    assert.deepEqual(errors(file,now), [1,1]);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

test('two consecutive health or pressure failures are required; journal accepts exact labels only', () => {
  const down = { ...normal, db: false, web: false, cpu: 2, freeMem: .05, logins:['[security] admin-login-ok private'] };
  const first = assess(now, down, q);
  assert.equal(first.events.length,0);
  assert.deepEqual(assess(now,{ ...normal,logins:['[security] admin-mfa-enroll'] },q).events,
    ['管理员开始绑定验证器']);
  assert.equal(assess(now+minute,down,q,{checked:now,delayed:first.delayed}).events.length,4);
  assert.equal(assess(now+minute,normal,q,{checked:now,delayed:first.delayed}).events.length,0);
  assert.equal(assess(now,{ ...normal,logins:['[security] admin-login-ok', ...Array(3).fill('[security] admin-login-failed')],
    errors:[120,10],freeDisk:.05 },q).events.length,5);
});

test('usage jumps, missing counters and 70/85/95/100 thresholds', () => {
  const first=assess(now,normal,q);
  const spike=assess(now+minute,normal,{...q,day:14, users:32},first);
  assert.equal(spike.events.length,2);
  assert.deepEqual(assess(now+16*minute,normal,q).events,['用量采样不可用']);
  for (const level of [70,85,95,100]) {
    assert.ok(assess(now,normal,{...q,month:level*30}).events.includes('邮件达到 '+level+'%'));
  }
});

type RecordState = { sent?: number[]; pending?: Record<string, number> };
function harness(initial: RecordState = {}) {
  const messages: string[] = [], logs: string[] = [];
  let saved: RecordState = initial;
  return {
    logs,messages,
    async run(at=now, input=failed, config:object=conf, usage=q) {
      await check(at,input,usage,config,saved,(s:RecordState)=>{saved=s;},async (_:string,options:RequestInit) => {
        assert.ok(saved.sent?.includes(at));
        messages.push(String(options.body));
        throw Error('private transport information');
      },(msg:string)=>logs.push(msg));
    }
  };
}

test('default is logs only; no delivery on stale counters or exhausted reserves', async () => {
  const h=harness();
  await h.run(now,failed,{});
  await h.run(now+16*minute);
  await h.run(now,failed,conf,{...q,day:80});
  await h.run(now,failed,conf,{...q,month:2400});
  assert.equal(h.messages.length,0);
  assert.ok(h.logs.length);
});

test('failed sends are counted, deduplicated and redacted; daily and rolling limits survive ticks',async()=>{
  const h=harness({pending:{'private state payload':now}});
  await h.run();
  assert.equal(h.messages.length,1);
  await h.run(now+minute,{...failed,freeDisk:.03});
  assert.equal(h.messages.length,1);
  const later=now+120*minute;
  await h.run(later,normal,conf,{...q,sampled:later});
  assert.equal(h.messages.length,2);
  assert.ok(h.messages[1].includes('磁盘'));
  assert.ok(!h.messages[1].includes('调度异常'));
  await h.run(later+120*minute,{...normal,errors:[300,0]},conf,{...q,sampled:later+120*minute});
  assert.equal(h.messages.length,2);
  assert.doesNotMatch(h.logs.join(' '),/private|@|re_XXX/);
  assert.doesNotMatch(h.messages.join(' '),/private|re_XXX/);
  const capped=harness({sent:Array.from({length:12},(_,i)=>now-(i+1)*86_400_000)});
  await capped.run();
  assert.equal(capped.messages.length,0);
});
