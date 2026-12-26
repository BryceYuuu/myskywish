/** A loaded map can still have an empty canvas. Only a painted frame ends startup. */
export type Startup = {
  phase: 'loading' | 'drawing' | 'visible' | 'failed';
  lightweight: boolean;
  reason?: string;
};
export const initialStartup: Startup = { phase: 'loading', lightweight: false };

// The primary display mounts with its landmark, including the West Lake causeway.
export const winterDisplayName = (cityId: string) => 'winter-display:' + cityId;
type Event =
  | { type: 'loaded' }
  | { type: 'load-error' }
  | { type: 'frame'; lightweight: boolean }
  | { type: 'render-error'; lightweight: boolean };

export function cityStartup(state: Startup, event: Event): Startup {
  if (state.phase === 'failed') return state;
  if (event.type === 'loaded') return state.phase === 'loading' ? { ...state, phase: 'drawing' } : state;
  if (event.type === 'load-error') {
    return { ...state, phase: 'failed', reason: '城市资源加载失败，请重试。' };
  }
  // Ignore events from a canvas being disposed after a retry.
  if (state.lightweight !== event.lightweight || state.phase === 'loading') return state;
  if (event.type === 'frame') return { ...state, phase: 'visible' };
  if (!state.lightweight) return { phase: 'drawing', lightweight: true };
  return { ...state, phase: 'failed', reason: '3D 画面未能启动，请重试或切换到 2D。' };
}

/** Called only by the city's mesh after it submits a draw to its renderer. */
export function hasCityFrame(gl: WebGLRenderingContext | WebGL2RenderingContext, calls: number): boolean {
  return calls > 0 && gl.drawingBufferWidth > 0 && gl.drawingBufferHeight > 0 && !gl.isContextLost();
}
