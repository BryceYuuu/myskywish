import { execFileSync, spawnSync } from 'node:child_process';
import { closeSync, fstatSync, openSync, readFileSync, readSync, renameSync, statfsSync, writeFileSync } from 'node:fs';
import { availableParallelism, loadavg } from 'node:os';
import { join } from 'node:path';

const minute = 60000;
const iso = now => new Date(now).toISOString();
const levels = [100,95,85,70];
const valid = n => Number.isSafeInteger(n) && n >= 0;
const safe = (fn, fallback = null) => { try { return fn(); } catch { return fallback; } };

// Only read the last 64 KiB of the timestamp/status log. No IP or path.
export function errors(file, now) {
  const fd = openSync(file,'r');
  try {
    const size = fstatSync(fd).size;
    const buf = Buffer.alloc(Math.min(size,65536));
    const n = readSync(fd,buf,0,buf.length,size-buf.length);
    const result = [0,0];
    for (const line of buf.toString('ascii',0,n).split('\n')) {
      const m = /^(\d{10}\.\d{3}) ([45])\d\d$/.exec(line);
      if (m && Number(m[1])*1000 >= now-5*minute && Number(m[1])*1000 <= now) result[+m[2]-4]++;
    }
    return result;
  } finally { closeSync(fd); }
}

function run(bin,...args) {
  return execFileSync('/usr/bin/'+bin,args,{encoding:'utf8',timeout:3000, maxBuffer:32768, stdio:['ignore','pipe','ignore']}).trim();
}
async function health(url,db) {
  try {
    const r = await fetch(url,{redirect:'error',signal:AbortSignal.timeout(6000)});
    if (!r.ok) return false;
    const x = await r.json();
    return x.ok === true && x.mode === 'live' && (!db || x.db === 'ok');
  } catch { return false; }
}

export async function collect(now) {
  const [db,web] = await Promise.all([
    health('http://127.0.0.1:3002/api/health?keepalive=db',true),
    health(new URL('/api/health',process.env.APP_ORIGIN || 'http://127.0.0.1:3002'),false),
  ]);
  const memory = readFileSync('/proc/meminfo','utf8');
  const mem = key => Number(memory.match(new RegExp('^'+key+': +([0-9]+)','m'))?.[1]);
  const disk = statfsSync('/srv/myskywish');
  const journal = spawnSync('/usr/bin/journalctl',['--no-pager','--unit=myskywish.service','--since=@'+Math.floor((now-5*minute)/1000),
    '--grep=^\\[security\\] admin-(login-(ok|failed)|mfa-enroll)$','-o','cat','-n','300'],{encoding:'utf8',timeout:3000,maxBuffer:32768});
  // systemd also returns exit 1 when a valid search finds no matching line.
  const logs = journal.status===0 ? journal.stdout : journal.status===1 && !journal.stderr ? '' : null;
  return {
    db, web, cpu:loadavg()[1]/availableParallelism(), freeMem:mem('MemAvailable')/mem('MemTotal'),
    freeDisk:disk.bavail/disk.blocks,
    failed:safe(()=>run('systemctl','is-active','myskywish.service','myskywish-mail.timer'))!=='active\nactive'
       || safe(()=>run('systemctl','show','myskywish-mail.service','-p','Result','--value'))!=='success',
    errors:safe(()=>errors('/var/log/myskywish-security/events.log',Date.now())),
    logins:logs === null ? null : logs.split('\n'),
  };
}

function quotaUsage(q,now) {
  const date=iso(now).slice(0,10);
  if (!q || !/^\d{4}-\d\d-\d\d$/.test(q.date) || q.date>date || ![q.day,q.month,q.users,q.bytes,q.sampled].every(valid)
      || now-q.sampled>15*minute || q.sampled>now+minute) return null;
  return {day:q.date===date?q.day:0, month:q.date.slice(0,7)===date.slice(0,7)?q.month:0};
}

// Only fixed labels (never journal, URLs, provider responses or credentials)
// may become part of a report.
export function assess(now,metrics,q,history={}) {
  const events = [], delayed = [];
  const allowed = new Set();
  const signal = (condition,label) => {
    allowed.add(label);
    if (condition) events.push(label);
  };
  const twice = (condition,label) => {
    allowed.add(label);
    if (!condition) return;
    delayed.push(label);
    signal(now-history.checked<=3*minute && history.delayed?.includes(label),label);
  };
  signal(metrics.failed,'站点或邮件调度异常');
  twice(!metrics.web,'公网健康检查失败');
  twice(!metrics.db,'本机数据库检查失败');
  twice(metrics.cpu>=1.5,'持续高负载');
  twice(metrics.freeMem<0.10,'可用内存不足');
  signal(metrics.freeDisk<0.10,'磁盘剩余不足一成');
  signal(!metrics.errors || !metrics.logins,'安全计数不可用');
  signal(metrics.errors?.[0]>=120,'请求错误集中');
  signal(metrics.errors?.[1]>=10,'服务器错误集中');
  signal(metrics.logins?.includes('[security] admin-mfa-enroll'),'管理员开始绑定验证器');
  signal(metrics.logins?.includes('[security] admin-login-ok'),'管理员登录成功');
  signal(metrics.logins?.filter(x=>x==='[security] admin-login-failed').length>=3,'管理员多次登录失败');
  const usage=quotaUsage(q,now);
  for(const label of ['发信请求快速增长','活跃账号快速增长']) allowed.add(label);
  for(const name of ['邮件','数据库','活跃账号']) for(const mark of levels) allowed.add(name+'达到 '+mark+'%');
  signal(!usage,'用量采样不可用');
  if (usage) {
    const prev=history.baseline;
    const changes=prev && prev.date===q.date && now-prev.at<=6*minute;
    signal(changes && usage.day-prev.day>=10,'发信请求快速增长');
    signal(changes && q.users-prev.users>=30,'活跃账号快速增长');
    for (const [kind,value] of [['邮件',Math.max(usage.day,usage.month/30)],['数据库',q.bytes/80000000],['活跃账号',q.users/1000]]) {
      const mark=levels.find(n=>value>=n);
      if (mark) events.push(kind+'达到 '+mark+'%');
    }
  }
  const old=history.baseline;
  const baseline=usage && (!old || old.date!==q.date || now-old.at>=5*minute)
    ? {at:now,date:q.date,day:usage.day,users:q.users} : old;
  return {events,delayed,baseline,usage,allowed};
}

// Atomic reservation before the external call. Failures consume a slot.
export async function check(now,metrics,q,config,history,persist,request,log) {
  const {events,delayed,baseline,usage,allowed}=assess(now,metrics,q,history);
  const today=iso(now).slice(0,10);
  const sent=(history.sent??[]).filter(t=>valid(t) && now-t<31*24*60*minute);
  const state={checked:now,delayed,baseline,sent,last:history.last??{},pending:{}};
  for (const [label,at] of Object.entries(history.pending??{})) {
    if (allowed.has(label) && valid(at) && at<=now && now-at<12*60*minute) state.pending[label]=at;
  }
  if (events.length) log('watch '+events.join('、'));
  // Queue short incidents through the global cooldown. Only enqueue labels
  // generated by assess(). Never trust arbitrary strings in the state file.
  for (const label of events) {
    if (now-(state.last[label]??0)>=720*minute) state.pending[label]=now;
  }
  const pending=Object.keys(state.pending);
  const allow=usage && now-(sent.at(-1)??0)>=120*minute && sent.length<12
    && sent.filter(t=>iso(t).startsWith(today)).length<2 && usage.day<80 && usage.month<2400;
  if (!pending.length || !allow || config?.enabled!==true) {persist(state);return;}
  if (typeof config.key!=='string'|| typeof config.to!=='string' ||
      !/^re_[A-Za-z0-9_.-]{25,120}$/.test(config.key) || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(config.to)) {
    persist(state);log('watch invalid mail configuration');return;
  }
  state.sent.push(now);
  for (const label of pending) state.last[label]=now;
  state.pending={};persist(state);
  try {
    const res=await request('https://api.resend.com/emails',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
      headers:{Authorization:'Bearer '+config.key,'Content-Type':'application/json','Idempotency-Key':'myskywish-security-'+now},
      body:JSON.stringify({from:config.from || 'noreply@example.invalid',to:[config.to],subject:'灵感星球 · 站点安全提醒',
        text:iso(now)+'\n'+pending.join('\n')+'\n\n请在站点后台和服务器日志中核对。'})});
    log(res.ok?'watch provider accepted':'watch delivery failed');
  } catch { log('watch delivery failed'); }
}

async function main(){
  const now=Date.now();
  const state=join(process.env.STATE_DIRECTORY,'watch.json');
  const credential=name=>JSON.parse(readFileSync(join(process.env.CREDENTIALS_DIRECTORY,name),'utf8'));
  let history;
  try {history=JSON.parse(readFileSync(state,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;history={};}
  await check(now,await collect(now),safe(()=>credential('quota')),credential('mailer'),history,
    data=>{writeFileSync(state+'.tmp',JSON.stringify(data),{mode:0o600});renameSync(state+'.tmp',state);},
    fetch, msg=>console.log(msg));
}
if(import.meta.main)main().catch(()=>{console.error('watch internal check failed');process.exitCode=1;});
