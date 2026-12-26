import type { ModerationStatus, OwnIdea } from './types';

export interface MachineReview {
  engine: 'rules' | 'openai' | 'deepseek' | 'unavailable';
  mode: 'shadow' | 'enforce';
  decision: 'approve' | 'review' | 'reject';
  reason: string;
  categories: string[];
  checkedAt: string;
}
export interface ModerationEngine { configured: boolean; mode: 'shadow' | 'enforce'; provider: string; message: string }
export interface ReviewContext { revision?: number; body: string; ideaId: string; ideaBody?: string; parentBody?: string; status: ModerationStatus }
export interface Reply {
  revision: number;
  id: string; ideaId: string; parentId: string | null; body: string; nickname: string;
  isAuthor: boolean; isMine: boolean; helpful: boolean; status: ModerationStatus;
  reason?: string; createdAt: string; example: boolean;
}
export interface ReplyPage { items: Reply[]; nextCursor: string | null; repliesEnabled: boolean; canManage: boolean }
export interface CommunityNotification {
  id: string; ideaId: string | null; replyId: string | null; kind: 'reply' | 'followup';
  read: boolean; available: boolean; createdAt: string;
}
export interface NotificationPage { items: CommunityNotification[]; nextCursor: string | null; unreadCount: number }
export interface NotificationPreferences { emailNotifications: boolean; emailAvailable: boolean; emailVerified: boolean }
export interface CommunityReport { id: string; target: 'idea' | 'reply'; targetId: string; reason: string; status: 'pending' | 'resolved'; createdAt: string; context?: ReviewContext }
export interface Appeal { id: string; target: 'idea' | 'reply'; targetId: string; reason: string; status: 'pending' | 'resolved'; resolution?: string; createdAt: string; context?: ReviewContext }
export interface ReviewAudit { id: string; target: string; targetId: string; decision: string; reason: string; createdAt: string }
export interface AdminReview {
  nextCursor: string | null;
  ideas: (OwnIdea & { machineReview?: MachineReview })[];
  replies: (Reply & { machineReview?: MachineReview; context?: ReviewContext })[];
  reports: CommunityReport[]; appeals: Appeal[]; audits: ReviewAudit[]; engine: ModerationEngine;
}
