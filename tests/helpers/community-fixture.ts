/** Empty community reads for existing read-only UI fixtures. */
export function emptyCommunityRead(action: string | null) {
  if (action === 'journey') return { identityKey: null, revision: 0, bookmarkIds: [], profile: { sceneId: 'beijing', soundId: 'silent', ornament: 'stars' }, visits: [], keepsakes: [] };
  if (action === 'replies') return { items: [], nextCursor: null, repliesEnabled: true, canManage: false };
  if (action === 'notifications') return { items: [], nextCursor: null, unreadCount: 0 };
  if (action === 'notificationPreferences') return { emailNotifications: false, emailAvailable: false, emailVerified: false };
  if (action === 'myReplies' || action === 'myAppeals') return [];
  return undefined;
}
