'use client';
import { useCallback, useEffect, useState } from 'react';
import { BOOKMARK_PREFIX, BOOKMARK_READ_ERROR, BOOKMARK_WRITE_ERROR, claimImportedBookmarks, readBookmarkIds, unclaimedBookmarkIds, writeBookmark } from './bookmark-storage';
import { useJourney } from './use-journey';

const CHANGE_EVENT = 'planet:bookmarks';
export function useBookmarks() {
  const journey = useJourney();
  const [localIds, setLocalIds] = useState<string[]>([]);
  const [importableIds, setImportableIds] = useState<string[]>([]);
  const [localReady, setLocalReady] = useState(false);
  const [localError, setLocalError] = useState('');
  const [importError, setImportError] = useState('');
  const cloud = !!journey.journey?.identityKey;
  const refreshLocal = useCallback(() => {
    try {
      const next = readBookmarkIds(window.localStorage);
      setLocalIds(previous => previous.length === next.length && previous.every((id, index) => id === next[index]) ? previous : next);
      setImportableIds(unclaimedBookmarkIds(window.localStorage)); setLocalError('');
    } catch { setLocalIds([]); setImportableIds([]); setLocalError(BOOKMARK_READ_ERROR); }
    setLocalReady(true);
  }, []);
  useEffect(() => {
    const onStorage = (event: StorageEvent) => { if (event.key === null || event.key.startsWith(BOOKMARK_PREFIX) || event.key.startsWith('planet-bookmark-import:')) refreshLocal(); };
    window.addEventListener(CHANGE_EVENT, refreshLocal); window.addEventListener('storage', onStorage); window.addEventListener('focus', refreshLocal); refreshLocal();
    return () => { window.removeEventListener(CHANGE_EVENT, refreshLocal); window.removeEventListener('storage', onStorage); window.removeEventListener('focus', refreshLocal); };
  }, [refreshLocal]);
  const refresh = useCallback(() => { refreshLocal(); void journey.refresh(); }, [refreshLocal, journey.refresh]);
  const setBookmarked = useCallback(async (id: string, active: boolean) => {
    if (!journey.ready || journey.error) throw new Error(journey.error || '正在连接你的收藏，请稍后重试。');
    if (cloud) { await journey.bookmarkSet(id, active); return; }
    if (typeof window === 'undefined') throw new Error(BOOKMARK_WRITE_ERROR);
    let storage: Storage;
    try { storage = window.localStorage; } catch { throw new Error(BOOKMARK_WRITE_ERROR); }
    writeBookmark(storage, id, active); window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [cloud, journey.ready, journey.error, journey.bookmarkSet]);
  const importLocal = useCallback(async () => {
    setImportError('');
    try {
      if (!journey.journey?.identityKey) throw new Error('请先连接你的身份后重试。');
      const candidates = unclaimedBookmarkIds(localStorage);
      if (!candidates.length) return;
      const result = await journey.bookmarkImport(candidates);
      // Preserve the anonymous collection, but bind each imported ID to its first destination.
      claimImportedBookmarks(localStorage, candidates, result.identityKey!);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch (cause) { const message = cause instanceof Error ? cause.message : BOOKMARK_WRITE_ERROR; setImportError(message); throw cause; }
  }, [journey.journey?.identityKey, journey.bookmarkImport]);
  return {
    ids: cloud ? journey.journey!.bookmarkIds : localIds,
    ready: localReady && journey.ready,
    error: journey.error || (!cloud ? localError : ''),
    setBookmarked, refresh, importLocal, importError,
    importableCount: cloud ? importableIds.length : 0,
    storageKind: cloud ? (journey.session?.mode === 'live' && journey.session.emailVerified ? 'account' : 'identity') : 'local',
    demo: journey.session?.mode === 'demo',
  };
}
