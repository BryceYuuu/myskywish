/** Administrator DTOs never contain email addresses, tokens, IPs or service credentials. */
export type OperationsMode = 'demo' | 'live';
export interface OperationsOverview {
  mode: OperationsMode; asOf: string; timeZone: 'Asia/Shanghai';
  counts: { users: number; suspendedUsers: number; ideas: number; publishedIdeas: number; pendingIdeas: number; replies: number; pendingReplies: number; pendingReports: number; pendingAppeals: number; unreadNotifications: number; assets: number; sampleIdeas: number };
  days: { date: string; ideas: number; replies: number; users: number }[];
  scopeNote: string;
}
export interface OperationsUser { id: string; emailVerified: boolean; admin: boolean; isSelf: boolean; example: boolean; createdAt: string | null; ideas: number; replies: number; suspended: boolean; suspendedUntil: string | null; reason: string; revision: number }
export interface OperationsPage<T> { items: T[]; nextCursor: string | null }
export interface SceneSettings { nightAssetId: string | null; dayAssetId: string | null; theme: 'original' | 'warm' | 'cool'; motionIntensity: number; startsAt: string | null; endsAt: string | null }
export interface OperationsScene { id: string; label: string; revision: number; defaults: SceneSettings; draft: SceneSettings | null; published: SceneSettings | null; publishedAt: string | null }
export interface OperationsAsset { id: string; label: string; source: string; src: string; width: number | null; height: number | null; bytes: number; mime: 'image/webp' | 'image/png' | 'image/jpeg'; builtin: boolean; active: boolean; references: string[]; createdAt: string | null; revision: number }
export interface OperationsAudit { id: string; actorId: string; action: string; targetId: string; reason: string; createdAt: string }
export interface PublicSceneOverride { id: string; nightSrc: string | null; daySrc: string | null; theme: SceneSettings['theme']; motionIntensity: number; revision: number }
export interface PublicSceneSettings { mode: OperationsMode | 'maintenance'; scenes: PublicSceneOverride[]; asOf: string; nextChangeAt: string | null }
export const OPERATIONS_UPLOAD_LIMIT = 5 * 1024 * 1024;
