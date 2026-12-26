import { assert, idempotencyKey, optionalNickname, textInput } from './common';
import type { MachineReview } from '../community-types';
export const COMMUNITY_READS = ['replies','myReplies','notifications','notificationPreferences','myAppeals','adminReview'];
export const COMMUNITY_WRITES = ['reply','withdrawReply','replySettings','helpfulReply','reportReply','readNotifications','notificationPreferencesSet','appeal','review','demoReply'];
export const communityAction = (action: string) => COMMUNITY_READS.includes(action) || COMMUNITY_WRITES.includes(action);
export function validateCommunity(action: string, input: Record<string, unknown>) {
 const d = {...input}; delete d.machineReview; delete d.example;
 if (d.cursor !== undefined) assert(typeof d.cursor === 'string' && /^\d{1,18}$/.test(d.cursor), '分页标识无效');
 if (['reply','demoReply','reportReply','appeal'].includes(action)) d.idempotencyKey = idempotencyKey(d.idempotencyKey);
 if(action==='reply') { d.body=textInput(d.body,2,1000,'回应'); d.nickname=optionalNickname(d.nickname); assert(d.parentId==null || typeof d.parentId==='string', '被回应内容编号无效'); }
 if(action==='reportReply' || action==='appeal') d.reason=textInput(d.reason,5,500,action==='appeal'?'申诉说明':'举报原因');
 if(action==='replySettings' || action==='notificationPreferencesSet') assert(typeof d.enabled==='boolean','通知或回应设置格式不正确');
 if(action==='helpfulReply') assert(typeof d.active==='boolean','回应设置格式不正确');
 if(action==='readNotifications' && d.ids!==undefined) assert(Array.isArray(d.ids) && d.ids.length<=100 && d.ids.every(id=>typeof id==='string'),'通知编号格式不正确');
 if(action==='appeal') assert(d.target==='idea'||d.target==='reply','申诉类型无效');
 if(action==='review') { assert(['idea','reply','report','appeal'].includes(String(d.target)) && ['approve','reject','remove','resolve'].includes(String(d.decision)),'审核操作无效');d.reason=textInput(d.reason??'',0,500,'审核原因'); }
 return d;
}
/** Only a server-produced, unambiguous low-risk result may publish content. */
export function automaticallyApproved(review?: MachineReview) {
  return (review?.engine === 'deepseek' || review?.engine === 'openai')
    && review.mode === 'enforce' && review.decision === 'approve'
    && Array.isArray(review.categories) && review.categories.length === 0;
}
