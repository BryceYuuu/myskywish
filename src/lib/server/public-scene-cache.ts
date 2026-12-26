import type { PublicSceneSettings } from '../operations-types';
import { AppError } from './common';

const ttl = 20_000;
type Entry = { value: PublicSceneSettings; until: number };
type Snapshot = { current?: Entry; pending?: Promise<Entry> };

// One shared, parameter-free snapshot for the published catalogue only. Never
// carry user clients, headers, preview data or failed queries across requests.
export class PublicSceneCache {
  private version: Snapshot = {};

  clear() {
    this.version = {};
  }

  async read(fetchPublic: () => Promise<PublicSceneSettings>): Promise<PublicSceneSettings> {
    for (let attempt = 0; attempt < 3; attempt++) {
      const snapshot = this.version;
      const start = Date.now();
      if (snapshot.current && snapshot.current.until > start) return snapshot.current.value;
      snapshot.pending ??= fetchPublic().then(value => {
        // Bound time in cache by the database's own clock. Include the RPC's
        // duration so a response crossing a scheduled transition is retried.
        const remaining = value.nextChangeAt === null
          ? ttl
          : Date.parse(value.nextChangeAt) - Date.parse(value.asOf);
        const usable = value.mode === 'live' && Array.isArray(value.scenes) && Number.isFinite(remaining);
        const entry = { value, until: usable ? start + Math.min(ttl, remaining) : 0 };
        if (usable) snapshot.current = entry;
        return entry;
      }).finally(() => { snapshot.pending = undefined; });
      const entry = await snapshot.pending;
      if (this.version === snapshot && (!entry.until || entry.until > Date.now())) return entry.value;
    }
    throw new AppError('场景配置已更新，请重新加载', 503);
  }
}
