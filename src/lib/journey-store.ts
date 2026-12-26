import type { Journey } from './journey-types';
import type { SessionInfo } from './types';

export interface JourneySnapshot { journey: Journey | null; session: SessionInfo | null; ready: boolean; error: string; }
export const EMPTY_JOURNEY_SNAPSHOT: JourneySnapshot = { journey: null, session: null, ready: false, error: '' };

/** In-memory only: a previous account's private journey never becomes a local cache. */
export function createJourneyStore(read: () => Promise<{ journey: Journey; session: SessionInfo }>) {
  let state = EMPTY_JOURNEY_SNAPSHOT;
  let readSequence = 0;
  let identityEpoch = 0;
  let pending: Promise<void> | null = null;
  const listeners = new Set<() => void>();
  const publish = (next: JourneySnapshot) => { state = next; listeners.forEach(listener => listener()); };
  const refresh = (identityMayHaveChanged = false): Promise<void> => {
    if (identityMayHaveChanged) { identityEpoch++; pending = null; publish({ ...EMPTY_JOURNEY_SNAPSHOT }); }
    if (pending) return pending;
    const sequence = ++readSequence;
    pending = read().then(({ journey, session }) => {
      if (sequence !== readSequence) return;
      if (state.journey?.identityKey !== journey.identityKey) identityEpoch++;
      // A concurrent committed mutation may have a newer revision than this read.
      const latest = state.journey?.identityKey === journey.identityKey && state.journey.revision > journey.revision ? state.journey : journey;
      publish({ journey: latest, session, ready: true, error: '' });
    }, cause => {
      if (sequence === readSequence) publish({ journey: null, session: null, ready: true, error: cause instanceof Error ? cause.message : '暂时无法读取你的云岛，请重试。' });
    }).finally(() => { if (sequence === readSequence) pending = null; });
    return pending;
  };
  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    refresh,
    async mutate(action: () => Promise<Journey>): Promise<Journey> {
      if (!state.ready) await refresh();
      if (state.error) throw new Error(state.error);
      const epoch = identityEpoch;
      const identity = state.journey?.identityKey;
      const next = await action();
      if (epoch !== identityEpoch || (identity && identity !== next.identityKey)) throw new Error('身份已切换，请重新打开后再试。');
      if (!state.journey || next.identityKey !== state.journey.identityKey || next.revision >= state.journey.revision) publish({ ...state, journey: next, error: '' });
      return next;
    },
  };
}
