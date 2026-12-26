import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { BOOKMARK_PREFIX, readBookmarkIds, writeBookmark } from '../src/lib/bookmark-storage';
import { createBookmarkLoader } from '../src/lib/bookmark-loader';
import { useBookmarks } from '../src/lib/bookmarks';
import { api } from '../src/lib/api';

class MemoryStorage implements Storage {
  constructor(readonly data = new Map<string, string>()) {}
  get length() { return this.data.size; }
  key(index: number) { return [...this.data.keys()][index] ?? null; }
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
  removeItem(key: string) { this.data.delete(key); }
  clear() { this.data.clear(); }
}

test('bookmarks persist IDs only, reload correctly and preserve unrelated browser data', () => {
  const storage = new MemoryStorage();
  storage.setItem('planet-draft', 'existing unpublished draft');
  writeBookmark(storage, 'demo-01', true); writeBookmark(storage, 'demo-hz-lakeside-reading', true); writeBookmark(storage, 'demo-01', true);
  assert.deepEqual(readBookmarkIds(new MemoryStorage(storage.data)), ['demo-01', 'demo-hz-lakeside-reading']);
  assert.equal(storage.getItem(BOOKMARK_PREFIX + 'demo-01'), 'demo-01');
  assert.equal(storage.length, 3);
  writeBookmark(storage, 'demo-01', false);
  assert.deepEqual(readBookmarkIds(storage), ['demo-hz-lakeside-reading']);
  assert.equal(storage.getItem('planet-draft'), 'existing unpublished draft');
});

test('separate tabs editing different IDs cannot overwrite each other through stale arrays', () => {
  const shared = new Map<string, string>(), tabA = new MemoryStorage(shared), tabB = new MemoryStorage(shared);
  assert.deepEqual(readBookmarkIds(tabA), []); assert.deepEqual(readBookmarkIds(tabB), []);
  writeBookmark(tabA, 'demo-01', true); writeBookmark(tabB, 'demo-02', true);
  assert.deepEqual(readBookmarkIds(tabA), ['demo-01', 'demo-02']);
  writeBookmark(tabA, 'demo-01', false);
  assert.deepEqual(readBookmarkIds(tabB), ['demo-02']);
});

test('storage failures are explicit and never claim a save or removal succeeded', () => {
  class FullStorage extends MemoryStorage { setItem() { throw new Error('QuotaExceededError'); } }
  const full = new FullStorage(); assert.throws(() => writeBookmark(full, 'demo-01', true), /收藏未能保存/); assert.deepEqual(readBookmarkIds(full), []);
  class LockedStorage extends MemoryStorage { removeItem() { throw new Error('SecurityError'); } }
  const locked = new LockedStorage(); writeBookmark(locked, 'demo-01', true);
  assert.throws(() => writeBookmark(locked, 'demo-01', false), /收藏未能保存/); assert.deepEqual(readBookmarkIds(locked), ['demo-01']);
  class UnreadableStorage extends MemoryStorage { get length(): number { throw new Error('SecurityError'); } }
  assert.throws(() => readBookmarkIds(new UnreadableStorage()), /无法读取浏览器收藏/);
  class SilentStorage extends MemoryStorage { setItem() {} }
  assert.throws(() => writeBookmark(new SilentStorage(), 'demo-01', true), /收藏未能保存/);
});

test('malformed local data cannot provide cached private text or invalid detail IDs', () => {
  const storage = new MemoryStorage();
  storage.setItem(BOOKMARK_PREFIX + 'demo-01', JSON.stringify({ id: 'demo-01', body: 'private old text' }));
  storage.setItem(BOOKMARK_PREFIX + '../private', '../private');
  storage.setItem('unrelated', 'demo-02');
  assert.deepEqual(readBookmarkIds(storage), []);
  assert.throws(() => writeBookmark(storage, '../private', true), /编号无效/);
  assert.equal(storage.getItem(BOOKMARK_PREFIX + 'demo-01'), '{"id":"demo-01","body":"private old text"}');
});

test('refreshes share a bounded detail queue and skip cancelled queued reads', async () => {
  const started: string[] = [], releases: Array<() => void> = [];
  let running = 0, peak = 0;
  const load = createBookmarkLoader(async id => {
    started.push(id); running++; peak = Math.max(peak, running);
    await new Promise<void>(resolve => releases.push(resolve)); running--;
    if (id === 'failed') throw new Error('not public');
    return id;
  }, 2);
  const first = new AbortController(), second = new AbortController();
  const pending = ['a', 'failed', 'cancelled'].map(id => load(id, first.signal));
  const settled = Promise.allSettled([...pending, load('fresh', second.signal)]);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(started, ['a', 'failed']); first.abort();
  releases.shift()!(); releases.shift()!();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(started, ['a', 'failed', 'fresh']); assert.equal(peak, 2);
  releases.shift()!(); const results = await settled;
  assert.equal(results[1].status, 'rejected'); assert.equal(results[2].status, 'rejected'); assert.deepEqual(results[3], {status:'fulfilled',value:'fresh'});
});

test('the bookmark hook renders safely without browser globals during SSR', () => {
  function View() { const { ids, ready } = useBookmarks(); return createElement('span', null, `${ready}:${ids.length}`); }
  assert.equal(renderToString(createElement(View)), '<span>false:0</span>');
});

test('cancelling a detail read aborts its real fetch signal, without changing the public read endpoint', async () => {
  const originalFetch = globalThis.fetch;
  const controller = new AbortController();
  let url = '', method = '';
  globalThis.fetch = (async (input, options) => {
    url = String(input); method = options?.method ?? '';
    assert.equal(options?.signal, controller.signal);
    return new Promise<Response>((_resolve, reject) => options?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true }));
  }) as typeof fetch;
  try {
    const pending = api.detail('demo-01', controller.signal);
    controller.abort(); await assert.rejects(pending, { name: 'AbortError' });
    assert.equal(method, 'GET'); assert.match(url, /^\/api\/app\?action=detail&data=/);
  } finally { globalThis.fetch = originalFetch; }
});
