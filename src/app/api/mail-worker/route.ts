import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { serviceClient } from '@/lib/server/live';
import { mailAvailable } from '@/lib/server/config';
import { noticeAllowed, observeResend, recordEmailAttempt, refreshQuota } from '@/lib/server/quota-state';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
function authorized(req: Request) {
 const expected=process.env.MAIL_WORKER_SECRET,actual=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
 return !!expected&&!!actual&&expected.length>=32&&Buffer.byteLength(actual)===Buffer.byteLength(expected)&&timingSafeEqual(Buffer.from(actual),Buffer.from(expected));
}
export async function POST(req:NextRequest) {
 const headers={'Cache-Control':'no-store'};
 if(!authorized(req))return NextResponse.json({error:'未授权'},{status:401,headers});
 if(!mailAvailable())return NextResponse.json({error:'真实邮件服务尚未配置，未发送邮件'},{status:503,headers});
 const db=serviceClient();let sent=0;
 await refreshQuota(() => db.rpc('app_quota_snapshot'));
 for(let n=0;n<10;n++){
  if(!noticeAllowed())break;
  // Deliberately never claim from the retired contact outbox, even when historical rows remain.
  const claim=await db.rpc('app_claim_notification_mail');
  if(claim.error)return NextResponse.json({error:'任务领取失败'},{status:503,headers});
  if(!claim.data)break;
  const job=claim.data as {id:string;lease:string;to:string;ideaId:string};
  const check=await db.rpc('app_check_notification_mail',{p_id:job.id,p_lease:job.lease,p_to:job.to});
  if(check.error)return NextResponse.json({error:'邮件订阅状态核验失败'},{status:503,headers});
  if(check.data!==true)continue;
  // An OTP may have reserved the last slot during the subscription check.
  // Leave this job leased for a later retry without calling the provider.
  if(!recordEmailAttempt('notice'))break;
  let success=false;
  try{
   const origin=new URL(process.env.APP_ORIGIN!).origin;
   const response=await fetch('https://api.resend.com/emails',{
    method:'POST',
    headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':`planet-notification-${job.id}`},
    body:JSON.stringify({
     from:process.env.MAIL_FROM,to:[job.to],subject:'灵感星球 · 你有新的站内回应',
     text:`你订阅的站内回应有了更新。\n\n回到灵感星球查看回应\n${origin}/my?view=responses\n\n如需退订，请在「我的灯」中打开「账号设置」，关闭「新回应邮件提醒」。\n\n此邮件不包含愿望或回应正文。请勿直接回复。`,
    }),
    signal:AbortSignal.timeout(15000),
   });
   observeResend(response.headers);
   const data=await response.json();success=response.ok&&typeof data?.id==='string'&&data.id.trim().length>0;
  }catch{/* Never log recipient, content or provider payload. */}
  const finished=await db.rpc('app_finish_notification_mail',{p_id:job.id,p_lease:job.lease,p_success:success});
  if(finished.error)return NextResponse.json({error:'投递结果保存失败，将使用相同幂等标识重试'},{status:503,headers});
  // Let the outbox apply its backoff. Do not burn more leases on a provider outage.
  if(!success)return NextResponse.json({sent,failed:1,error:'邮件服务未确认接收，已记录本次失败'},{status:503,headers});
  sent++;
 }
 return NextResponse.json({sent,failed:0,message:'邮件服务已接收不代表已送达或已阅读。'},{headers});
}
