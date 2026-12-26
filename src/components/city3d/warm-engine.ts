import { warmGeometryWorker } from './city-geometry-client';

// Keep the speculative and required imports identical. The module runtime
// shares in-flight requests, while a failed hint can still be retried.
export const loadCityEngine = () => import('./city-3d');

export function warmCityEngine() {
  if (typeof window === 'undefined' || document.hidden) return;
  warmGeometryWorker();
  void loadCityEngine().catch(() => { /* The selected visit handles errors. */ });
}
