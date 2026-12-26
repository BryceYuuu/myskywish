'use client';
import { request } from './api';
import type { AdminReview, Appeal, NotificationPage, NotificationPreferences, Reply, ReplyPage } from './community-types';

export const communityApi = {
  replies: (ideaId: string, cursor?: string, signal?: AbortSignal, focusId?: string) => request<ReplyPage>('replies', { ideaId, cursor, focusId }, 'GET', false, signal),
  myReplies: (cursor?: string) => request<Reply[]>('myReplies', { cursor }, 'GET'),
  reply: (ideaId: string, body: string, parentId: string | null, idempotencyKey: string, nickname?: string) => request<Reply>('reply', { ideaId, body, parentId, idempotencyKey, ...(nickname?.trim() ? { nickname: nickname.trim() } : {}) }),
  withdrawReply: (id: string) => request<void>('withdrawReply', { id }),
  replySettings: (ideaId: string, enabled: boolean) => request<void>('replySettings', { ideaId, enabled }),
  helpfulReply: (id: string, active: boolean) => request<void>('helpfulReply', { id, active }),
  reportReply: (id: string, reason: string, idempotencyKey: string) => request<void>('reportReply', { id, reason, idempotencyKey }),
  notifications: (cursor?: string) => request<NotificationPage>('notifications', { cursor }, 'GET'),
  readNotifications: (ids?: string[]) => request<void>('readNotifications', { ids }),
  notificationPreferences: () => request<NotificationPreferences>('notificationPreferences', {}, 'GET'),
  notificationPreferencesSet: (enabled: boolean) => request<NotificationPreferences>('notificationPreferencesSet', { enabled }),
  appeal: (target: 'idea' | 'reply', id: string, reason: string, idempotencyKey: string) => request<Appeal>('appeal', { target, id, reason, idempotencyKey }),
  myAppeals: (cursor?: string) => request<Appeal[]>('myAppeals', { cursor }, 'GET'),
  adminReview: (cursor?: string) => request<AdminReview>('adminReview', { cursor }, 'GET'),
  review: (target: 'idea' | 'reply' | 'report' | 'appeal', id: string, decision: 'approve' | 'reject' | 'remove' | 'resolve', reason: string, expectedRevision?: number) => request<void>('review', { target, id, decision, reason, expectedRevision }),
  demoReply: (ideaId: string, idempotencyKey: string) => request<Reply>('demoReply', { ideaId, idempotencyKey }),
};
