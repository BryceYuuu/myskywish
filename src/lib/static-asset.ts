type RetryOptions = { signal?: AbortSignal; onRetry?: () => void };
type AssetOptions = RetryOptions & {
  singleAttempt?: boolean;
  timeoutMs?: number;
  priority?: RequestPriority;
  retryHeaders?: () => HeadersInit | undefined;
};

export class AssetHttpError extends Error {
  constructor(readonly response: Response) {
    super(`Asset request failed with HTTP ${response.status}`);
  }
}

function waitBeforeRetry(signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    function cancel() {
      clearTimeout(timer);
      reject(signal!.reason);
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', cancel);
      resolve();
    }, 350);
    signal?.addEventListener('abort', cancel, { once: true });
  });
}

/** Only for idempotent static assets. Never replay an abandoned navigation or a permanent HTTP error. */
export async function retryStaticAsset<T>(load: () => Promise<T>, { signal, onRetry }: RetryOptions = {}): Promise<T> {
  if (signal?.aborted) throw signal.reason;
  try {
    return await load();
  } catch (error) {
    if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) throw error;
    if (error instanceof AssetHttpError) {
      const { status, headers } = error.response;
      if ((status !== 408 && status < 500) || headers.has('Retry-After')) throw error;
    }
    await waitBeforeRetry(signal);
    if (signal?.aborted) throw signal.reason;
    onRetry?.();
    return load();
  }
}

/** Keep the same cache key and cover body transfer, not just the initial response headers. */
export function fetchStaticAsset<T>(url: string, read: (response: Response, progress: () => void) => Promise<T>, {
  signal, timeoutMs = 15_000, onRetry, retryHeaders, priority, singleAttempt,
}: AssetOptions = {}): Promise<T> {
  let headers: HeadersInit | undefined;
  const attempt = async () => {
    const request = new AbortController();
    const abort = () => request.abort(signal?.reason);
    signal?.addEventListener('abort', abort, { once: true });
    const expire = () => request.abort(new DOMException('Asset request timed out', 'TimeoutError'));
    let timeout = setTimeout(expire, timeoutMs);
    // Only streaming readers opt in. All other callers keep their original absolute deadline.
    const progress = () => {
      clearTimeout(timeout);
      if (!request.signal.aborted) timeout = setTimeout(expire, timeoutMs);
    };
    try {
      const response = await fetch(url, { signal: request.signal, headers, priority, ...(singleAttempt && { redirect: 'error' as const }) });
      if (!response.ok) throw new AssetHttpError(response);
      const value = await read(response, progress);
      request.signal.throwIfAborted();
      return value;
    } catch (error) {
      // Reading an interrupted response body can mask the timeout as a generic AbortError.
      throw request.signal.aborted ? request.signal.reason : error;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', abort);
    }
  };
  if (singleAttempt) return signal?.aborted ? Promise.reject(signal.reason) : attempt();
  return retryStaticAsset(attempt, { signal, onRetry() {
    headers = retryHeaders?.();
    onRetry?.();
  } });
}
