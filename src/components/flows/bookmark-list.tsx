'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Bookmark, RefreshCw, X } from 'lucide-react';
import { api } from '@/lib/api';
import { useBookmarks } from '@/lib/bookmarks';
import { createBookmarkLoader } from '@/lib/bookmark-loader';
import { useLocale } from '@/lib/i18n';
import type { Idea } from '@/lib/types';
import { usePlanet } from '../app-shell';
import DetailDrawer from '../detail-drawer';
import './bookmarks.css';

// Shared across mounts so changing tabs while a slow request runs never doubles concurrency.
const loadDetail = createBookmarkLoader((id, signal) => api.detail(id, AbortSignal.any([signal, AbortSignal.timeout(12_000)])), 4);
type Row = { idea: Idea } | { unavailable: true };
export default function BookmarkList() {
  const { ids, ready, error: storageError, setBookmarked, refresh, storageKind, demo, importableCount, importLocal, importError } = useBookmarks();
  const { t, localizeType, localizePlace } = useLocale();
  const { revision } = usePlanet();
  const [limit, setLimit] = useState(12);
  const [generation, setGeneration] = useState(0);
  const [content, setContent] = useState<{ key: string; rows: Record<string, Row> }>({ key: '', rows: {} });
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const visibleIds = useMemo(() => ids.slice(0, limit), [ids, limit]);
  const requestKey = JSON.stringify([visibleIds, revision, generation]);
  const rows = content.key === requestKey ? content.rows : {};
  const reload = useCallback(() => { refresh(); setGeneration(value => value + 1); }, [refresh]);
  useEffect(() => {
    if (!ready || storageError) return;
    const controller = new AbortController();
    const commit = (id: string, row: Row) => {
      if (controller.signal.aborted) return;
      setContent(previous => ({ key: requestKey, rows: { ...(previous.key === requestKey ? previous.rows : {}), [id]: row } }));
    };
    for (const id of visibleIds) void loadDetail(id, controller.signal).then(idea => commit(id, { idea }), () => commit(id, { unavailable: true }));
    return () => controller.abort();
  }, [ready, storageError, visibleIds, requestKey]);
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') reload(); };
    window.addEventListener('focus', reload); document.addEventListener('visibilitychange', onVisible);
    return () => { window.removeEventListener('focus', reload); document.removeEventListener('visibilitychange', onVisible); };
  }, [reload]);
  const remove = async (id: string) => {
    if (busy) return; setBusy(id); setError(''); setNotice('');
    try { await setBookmarked(id, false); setNotice('已取消收藏。'); }
    catch (cause) { setError(cause instanceof Error ? cause.message : '收藏未能保存，请检查浏览器存储空间或权限后重试。'); }
    finally { setBusy(''); }
  };
  const closeDetail = () => { setSelected(null); reload(); };
  return <section className="bookmarks" data-testid="bookmarks" aria-label={t('我的收藏')}>
    <div className="bookmark-heading"><div><p>{t(storageKind === 'account' ? '登录同一邮箱，即可在其他设备找回。' : demo && storageKind === 'identity' ? '当前为演示身份收藏，正式跨设备同步尚未启用。' : storageKind === 'identity' ? '连接邮箱后，这些收藏就能跟随账号。' : '收藏不会同步到其他设备，清除浏览器数据后会移除。')}</p></div><button className="icon-button" onClick={reload} aria-label={t('重新检查收藏')}><RefreshCw size={17}/></button></div>
    {importableCount > 0 && <div className="bookmark-import-note"><p>{t('发现 {count} 个旧浏览器收藏，可合并到当前身份。', { count: importableCount })}</p><button className="button button-secondary" disabled={!!busy} onClick={async () => { setBusy('import'); setNotice(''); try { await importLocal(); setNotice('旧收藏已合并到当前身份。'); } catch { /* importError provides the retryable error. */ } finally { setBusy(''); } }}>{t(busy === 'import' ? '正在合并…' : '合并旧收藏')}</button></div>}
    {(storageError || error || importError) && <div className="notice flow-error" role="alert"><span>{t(storageError || error || importError)}</span>{storageError && <button className="button button-secondary" onClick={reload}>{t('重试')}</button>}</div>}
    {notice && <p className="bookmark-notice" role="status">{t(notice)}</p>}
    {!ready ? <p className="bookmark-loading" role="status">{t('正在找回收藏…')}</p> : !storageError && !ids.length ? <div className="bookmark-empty"><Bookmark size={30} aria-hidden="true"/><h2>{t('还没有收藏的愿望')}</h2><Link className="button button-secondary" href="/explore">{t('去看看')}<ArrowUpRight size={16}/></Link></div> : !storageError && <>
      <div className="bookmark-list">{visibleIds.map(id => {
        const row = rows[id];
        return <article className="bookmark-item" key={id} data-testid="bookmark-item" data-bookmark-id={id}>
          {row && 'idea' in row ? <button className="bookmark-open" onClick={() => setSelected(id)} aria-label={t('打开收藏：{title}', { title: row.idea.title })}><span className="bookmark-meta"><span className={`type-label type-${row.idea.type}`}>{localizeType(row.idea.type)}</span><span>{localizePlace(row.idea.location)}</span>{row.idea.example && <span className="example-label">{t('示例')}</span>}</span><p>{row.idea.body}</p><span className="bookmark-open-arrow" aria-hidden="true"><ArrowUpRight size={18}/></span></button> : <div className="bookmark-unavailable">{row ? <><h3>{t('这盏灯暂不可见')}</h3><p>{t('内容可能已停止公开，或暂时无法连接。你可以重试，也可以取消收藏。')}</p><button className="text-button" onClick={reload}>{t('重试')}</button></> : <p role="status">{t('正在读取这盏灯…')}</p>}</div>}
          <button className="bookmark-remove icon-button" disabled={!!busy} onClick={() => void remove(id)} aria-label={t('取消收藏')} title={t('取消收藏')}><X size={17}/></button>
        </article>;
      })}</div>
      {ids.length > limit && <button className="button button-secondary bookmark-more" onClick={() => setLimit(value => value + 12)}>{t('加载更多收藏')}</button>}
    </>}
    {selected && <DetailDrawer id={selected} onClose={closeDetail} onHide={closeDetail}/>}
  </section>;
}
