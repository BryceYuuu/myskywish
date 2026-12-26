/** Each ID has its own atomic storage entry, so tabs editing different wishes do not overwrite each other. */
export const BOOKMARK_PREFIX = 'planet-bookmark:v1:';
export const BOOKMARK_READ_ERROR = '无法读取浏览器收藏，请检查浏览器存储设置后重试。';
export const BOOKMARK_WRITE_ERROR = '收藏未能保存，请检查浏览器存储空间或权限后重试。';
const IMPORT_CLAIM_PREFIX = 'planet-bookmark-import:v1:';
type BookmarkStorage = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>;
const validId = (id: unknown): id is string => typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,159}$/.test(id);

export function readBookmarkIds(storage: BookmarkStorage): string[] {
  try {
    const ids: string[] = [];
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (!key?.startsWith(BOOKMARK_PREFIX)) continue;
      const id = key.slice(BOOKMARK_PREFIX.length);
      // Ignore unrelated or malformed entries. Never turn stored objects into rendered content.
      if (validId(id) && storage.getItem(key) === id) ids.push(id);
    }
    return [...new Set(ids)].sort();
  } catch { throw new Error(BOOKMARK_READ_ERROR); }
}

export function writeBookmark(storage: BookmarkStorage, id: string, active: boolean): void {
  if (!validId(id)) throw new Error('这盏灯的编号无效，无法收藏。');
  const key = BOOKMARK_PREFIX + id;
  try {
    if (active) storage.setItem(key, id); else storage.removeItem(key);
    if (storage.getItem(key) !== (active ? id : null)) throw new Error('Storage did not retain the change.');
  } catch { throw new Error(BOOKMARK_WRITE_ERROR); }
}

/** Import is explicit. Claimed local IDs cannot silently follow another account. */
export function unclaimedBookmarkIds(storage: BookmarkStorage): string[] {
  try { return readBookmarkIds(storage).filter(id => !storage.getItem(IMPORT_CLAIM_PREFIX + id)); }
  catch { throw new Error(BOOKMARK_READ_ERROR); }
}
export function claimImportedBookmarks(storage: BookmarkStorage, ids: string[], identityKey: string): void {
  if (!identityKey) throw new Error('请先连接你的身份后重试。');
  try {
    for (const id of ids) {
      if (!validId(id)) continue;
      storage.setItem(IMPORT_CLAIM_PREFIX + id, identityKey);
      if (storage.getItem(IMPORT_CLAIM_PREFIX + id) !== identityKey) throw new Error('Import marker was not retained.');
    }
  } catch { throw new Error('收藏已合并，但浏览器未能记住导入记录。请检查存储权限。'); }
}
