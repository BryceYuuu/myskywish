import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {getQuotaState,noticeAllowed,observeResend,recordEmailAttempt,refreshQuota} from '../src/lib/server/quota-state';

function seed(day=0,month=day,date=new Date().toISOString().slice(0,10)) {
  writeFileSync(join(process.env.MYSKYWISH_QUOTA_DIR!, 'usage.json'), JSON.stringify({day,month,date}));
}
const prev=process.env.MYSKYWISH_QUOTA_DIR;
let workingDir: string;
test.beforeEach(()=>{
  workingDir=mkdtempSync(join(tmpdir(),'wish-quota-'));
  process.env.MYSKYWISH_QUOTA_DIR=workingDir;
});
test.afterEach(()=>{
    const dir=workingDir;
    if(prev===undefined)delete process.env.MYSKYWISH_QUOTA_DIR;
    else process.env.MYSKYWISH_QUOTA_DIR=prev;
    rmSync(dir,{recursive:true,force:true});
});
test('daily boundaries leave the last two slots to security alerts',()=>{
  seed(69);assert.equal(recordEmailAttempt('notice'),true);
  assert.equal(getQuotaState().level,70);
  seed(84);assert.equal(recordEmailAttempt('link'),true);
  assert.equal(getQuotaState().level,85);
  assert.equal(noticeAllowed(),false);
  assert.equal(recordEmailAttempt('notice'),false);
  assert.equal(recordEmailAttempt('link'),false);
  for(let i=85;i<98;i++)assert.ok(recordEmailAttempt('recover'));
  assert.equal(getQuotaState().level,100);
  assert.equal(recordEmailAttempt('recover'),false);
});
test('Resend observations raise the monthly guard and cannot reopen a reservation',()=>{
  seed(1,119);
  observeResend(new Headers({'x-resend-monthly-quota':'2850','x-resend-daily-quota':'10'}));
  assert.equal(getQuotaState().level,95);assert.equal(getQuotaState().resources.emailDaily,10);
  assert.ok(!noticeAllowed());assert.ok(recordEmailAttempt('recover'));
  observeResend(new Headers({'x-resend-monthly-quota':'0','x-resend-daily-quota':'1'}));
  assert.equal(getQuotaState().resources.emailDaily,11);
  seed(2,2987);assert.ok(recordEmailAttempt('recover'));
  assert.ok(!recordEmailAttempt('recover'));
  seed(2,3000);assert.ok(!recordEmailAttempt('recover'));
});
test('sampling retains reservations in flight and only reads the DB every four minutes',async()=>{
  seed(0);
  await refreshQuota(async()=>{
    recordEmailAttempt('link');
    return {data:{bytes:7_600_000_000,users:85_000},error:null};
  });
  assert.equal(getQuotaState().level,95);
  assert.equal(getQuotaState().resources.activeUsers,85);
  assert.equal(getQuotaState().resources.emailDaily,1);
  let calls=0;
  await refreshQuota(async()=>{calls++;return {data:null,error:true};});
  assert.equal(calls,0);
});
test('missing state blocks sends and expired counters reset at UTC boundaries',()=>{
  assert.equal(getQuotaState().updatedAt,null);
  assert.ok(!recordEmailAttempt('recover'));assert.ok(!noticeAllowed());
  seed(100,3000,'2020-02-28');assert.ok(recordEmailAttempt('notice'));
  assert.deepEqual(getQuotaState().resources,{emailDaily:1,emailMonthly:1/30});
});
