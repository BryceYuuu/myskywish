import type { LanternColor } from './lantern-colors';

export const TYPES = { dream: '我有一个梦想', idea: '我有一个创意', need: '我遇到一个问题' } as const;
export type IdeaType = keyof typeof TYPES;
export const TYPE_SHORT = { dream: '梦想', idea: '创意', need: '需求' } as const;
export const TAGS = ['生活', '工作', '教育', '科技', '艺术', '旅行', '公益', '其他'] as const;
export const INTENTS = ['只是分享', '希望得到建议', '寻找合作者', '需要资源帮助'] as const;
export const PROGRESS = { seeking: '寻找回应', building: '正在推进', realized: '已经实现', paused: '暂时搁置' } as const;
export type Progress = keyof typeof PROGRESS;
export type ModerationStatus = 'pending' | 'approved' | 'rejected' | 'withdrawn' | 'removed';
export const STATUS_LABELS: Record<ModerationStatus, string> = { pending: '待审核', approved: '已公开', rejected: '未通过', withdrawn: '已撤回', removed: '已下架' };
export interface Place { id: string; name: string; country: string; countryName: string; lat: number; lng: number; level: 'country' | 'city' | 'region' }
export interface IdeaInput { lanternColor?: LanternColor; type: IdeaType; body: string; title?: string; nickname?: string; tags: string[]; locationId?: string; intent: string; acceptsContact: boolean; consent: boolean; }
export interface Idea { lanternColor?: LanternColor; id: string; type: IdeaType; title: string; body: string; nickname: string; tags: string[]; location: Place | null; intent: string; progress: Progress; publishedAt: string | null; supports: number; sameNeeds: number; dislikes: number; acceptsContact: boolean; example: boolean; }
export interface OwnIdea extends Idea { revision?: number; status: ModerationStatus; createdAt: string; rejectionReason?: string; }
export interface Filters { q: string; type: string; tag: string; country: string; time: string; contact: string; progress: string; sort: string; }
export const DEFAULT_FILTERS: Filters = { q: '', type: '', tag: '', country: '', time: 'all', contact: '', progress: '', sort: 'latest' };
export interface GlobePoint { id: string; lat: number; lng: number; count: number; name: string; ideas: Idea[]; }
export interface PublicResult { ideas: Idea[]; total: number; points: GlobePoint[]; unlocated: number; }
export interface SessionInfo { mode: 'demo' | 'live' | 'maintenance'; authenticated: boolean; emailVerified: boolean; email?: string; admin: boolean; mailAvailable: boolean; authEmailAvailable?: boolean; demoAdminAvailable?: boolean; }
export interface ContactRequest { id: string; ideaId: string; ideaTitle: string; message: string; status: 'pending' | 'rejected' | 'queued' | 'sent' | 'failed'; createdAt: string; reason?: string; }
export interface Report { id: string; ideaId: string; ideaTitle: string; reason: string; status: string; createdAt: string; }
export interface AdminResult { ideas: OwnIdea[]; contacts: ContactRequest[]; reports: Report[]; }
export type ReactionKind = 'support' | 'same_need' | 'dislike';
export interface ReactionState { support: boolean; same_need: boolean; dislike: boolean; }
export interface ReactionCounts { supports: number; sameNeeds: number; dislikes: number; }
export interface ReactionResult extends ReactionCounts { reactions: ReactionState; }
export interface DailyRankingItem { rank: number; idea: Idea; score: number; daily: ReactionCounts; simulated: boolean; }
export interface DailyRankingResult { date: string; timeZone: 'Asia/Shanghai'; startsAt: string; endsAt: string; limit: 50; total: number; hasDemoBaseline: boolean; items: DailyRankingItem[]; }

export interface PlacementResult { location: Place | null; source: 'ip' | 'unavailable'; message?: string; }
