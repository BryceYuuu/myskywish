import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJourneyStore } from '../src/lib/journey-store';
import { DEFAULT_ISLAND_PROFILE, type Journey } from '../src/lib/journey-types';
import { claimImportedBookmarks, readBookmarkIds, unclaimedBookmarkIds, writeBookmark } from '../src/lib/bookmark-storage';
import { wrapPostcardText } from '../src/components/sanctuary/postcard-export';
const session = { mode: 'live' as const, authenticated: true, emailVerified: true, admin: false, mailAvailable: false };
const journey = (id = 'account-a', revision = 0, ids: string[] = []): Journey => ({ identityKey: id, revision, bookmarkIds: ids, profile: DEFAULT_ISLAND_PROFILE, visits: [], keepsakes: [] });
const deferred = <T>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(res => { resolve = res; }); return { promise, resolve }; };

class MemoryStorage implements Storage {
  private map = new Map<string, string>(); get length() { return this.map.size; }
  getItem(key: string) { return this.map.get(key) ?? null; }
  setItem(key: string, value: string) { this.map.set(key, value); }
  removeItem(key: string) { this.map.delete(key); }
  key(index: number) { return [...this.map.keys()][index] ?? null; }
  clear() { this.map.clear(); }
}

test('a failed remote save never reports an added bookmark or replaces the committed snapshot', async () => {
  const store = createJourneyStore(async () => ({ journey: journey(), session })); await store.refresh();
  await assert.rejects(store.mutate(async () => { throw new Error('offline'); }), /offline/);
  assert.deepEqual(store.getSnapshot().journey?.bookmarkIds, []);
  await store.mutate(async () => journey('account-a', 1, ['wish-1']));
  assert.deepEqual(store.getSnapshot().journey?.bookmarkIds, ['wish-1']);
});

test('a slower earlier read cannot overwrite a successful mutation at a newer revision', async () => {
  let next = Promise.resolve({ journey: journey(), session });
  const store = createJourneyStore(() => next); await store.refresh();
  const stale = deferred<{ journey: Journey; session: typeof session }>(); next = stale.promise;
  const refreshing = store.refresh();
  await store.mutate(async () => journey('account-a', 8, ['saved']));
  stale.resolve({ journey: journey('account-a', 2), session }); await refreshing;
  assert.equal(store.getSnapshot().journey?.revision, 8); assert.deepEqual(store.getSnapshot().journey?.bookmarkIds, ['saved']);
});

test('identity refresh clears private data immediately and rejects an old in-flight mutation', async () => {
  let account = 'account-a'; const store = createJourneyStore(async () => ({ journey: journey(account, 1, [account]), session })); await store.refresh();
  const action = deferred<Journey>(); const pending = store.mutate(() => action.promise);
  account = 'account-b'; const refreshed = store.refresh(true);
  assert.equal(store.getSnapshot().journey, null);
  await refreshed; action.resolve(journey('account-a', 9, ['private-a']));
  await assert.rejects(pending, /身份已切换/);
  assert.deepEqual(store.getSnapshot().journey?.bookmarkIds, ['account-b']);
});

test('explicit import claims cannot silently follow a second account; anonymous saves remain intact', () => {
  const storage = new MemoryStorage(); writeBookmark(storage, 'first', true); writeBookmark(storage, 'second', true);
  assert.deepEqual(unclaimedBookmarkIds(storage), ['first', 'second']);
  claimImportedBookmarks(storage, ['first', 'second'], 'account-a');
  assert.deepEqual(unclaimedBookmarkIds(storage), []); assert.deepEqual(readBookmarkIds(storage), ['first', 'second']);
  writeBookmark(storage, 'later', true); assert.deepEqual(unclaimedBookmarkIds(storage), ['later']);
  claimImportedBookmarks(storage, ['later'], 'account-b'); assert.deepEqual(unclaimedBookmarkIds(storage), []);
});

test('postcard wrapping handles multilingual text, explicit lines and bounded long captions', () => {
  assert.deepEqual(wrapPostcardText('淮安运河\n灯光', value => Array.from(value).length * 10, 40), ['淮安运河', '灯光']);
  const result = wrapPostcardText('🌙字'.repeat(40), value => Array.from(value).length * 10, 40, 3);
  assert.equal(result.length, 3); assert.match(result[2], /…$/); assert.ok(result.every(line => !line.includes('\uFFFD')));
});
