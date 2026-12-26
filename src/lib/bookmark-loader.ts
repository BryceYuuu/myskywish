/** Keep the limit across refreshes; old in-flight requests still occupy their slots. */
export function createBookmarkLoader<T>(load: (id: string, signal: AbortSignal) => Promise<T>, concurrency = 4) {
  const limit = Math.max(1, Math.floor(concurrency));
  let active = 0;
  const queue: Array<{ id: string; signal: AbortSignal; resolve: (value: T) => void; reject: (error: unknown) => void }> = [];
  const run = () => {
    while (active < limit && queue.length) {
      const job = queue.shift()!;
      if (job.signal.aborted) { job.reject(new Error('Bookmark read cancelled.')); continue; }
      active++;
      void Promise.resolve().then(() => load(job.id, job.signal)).then(job.resolve, job.reject).finally(() => { active--; run(); });
    }
  };
  return (id: string, signal: AbortSignal): Promise<T> => new Promise((resolve, reject) => {
    queue.push({ id, signal, resolve, reject }); run();
  });
}
