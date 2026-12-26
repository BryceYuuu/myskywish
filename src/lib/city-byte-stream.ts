import { fetchStaticAsset } from './static-asset';

type Prefix = { parts: BlobPart[]; size: number; total: number; tag: string };

function invalid(response: Response): never {
  void response.body?.cancel().catch(() => {});
  throw new Error('Unexpected city asset range');
}

/**
 * Keep a prefix only during this one download. HTTP ranges count representation
 * bytes, whereas fetch returns decoded bytes. Never splice a compressed body.
 */
export function cityByteStream(url: string, signal: AbortSignal, timeoutMs: number, {
  type = '', idle = false, onRetry, priority, edge = false,
}: { edge?: boolean; type?: string; idle?: boolean; priority?: RequestPriority; onRetry: () => void }) {
  let prefix: Prefix | undefined;
  return fetchStaticAsset(url, async (response, progress) => {
    const headers = response.headers;
    const tag = headers.get('etag') ?? '';
    const range = headers.get('content-range');
    const identity = (headers.get('content-encoding') ?? 'identity').toLowerCase() === 'identity';
    const length = headers.get('content-length');
    const size = identity && length && /^\d+$/.test(length) ? Number(length) : undefined;
    // Reject redirects, CDN challenge pages and transformed bodies. The
    // caller will restart with a clean stream at the original versioned URL.
    if (edge && (response.redirected || !identity || /^(text\/|application\/(?:json|xml))/i.test(headers.get('content-type') ?? ''))) invalid(response);
    let body: Prefix;
    if (response.status === 206) {
      // If-Range requires an exact validator. A malformed 206 cannot be
      // retried here without exceeding the one-retry budget.
      if (!prefix || response.redirected || !identity || tag !== prefix.tag ||
        range !== `bytes ${prefix.size}-${prefix.total - 1}/${prefix.total}` ||
        (length !== null && size !== prefix.total - prefix.size) ||
        /^multipart\//i.test(headers.get('content-type') ?? '')) invalid(response);
      body = prefix;
    } else {
      // A server that ignored Range or changed its ETag returns the whole
      // object. Drop every old byte, including on a change of encoding.
      if (response.status !== 200 || range !== null) invalid(response);
      body = { parts: [], size: 0, total: size ?? -1, tag };
      prefix = undefined;
    }

    const reader = response.body?.getReader();
    if (reader) {
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value.byteLength) continue;
          if (body.total !== -1 && body.size + value.byteLength > body.total) {
            body.size = 0; // Discard the whole response, including its prefix.
            void reader.cancel().catch(() => {});
            throw new Error('Oversized city asset');
          }
          body.parts.push(value as Uint8Array<ArrayBuffer>);
          body.size += value.byteLength;
          if (idle) progress();
        }
      } finally {
        reader.releaseLock();
        if (response.status === 200 && body.size > 0 && body.size < body.total && Number.isSafeInteger(body.total) &&
          !response.redirected && headers.get('accept-ranges')?.toLowerCase() === 'bytes' &&
          /^"[\x21\x23-\x7e\x80-\xff]*"$/.test(tag)) prefix = body;
      }
    } else {
      const data = await response.arrayBuffer();
      body.size += data.byteLength;
      body.parts.push(data);
    }
    if ((edge && !body.size) || (body.total !== -1 && body.size !== body.total)) throw new Error('Incomplete city asset');
    return new Blob(body.parts, { type });
  }, {
    signal, timeoutMs, onRetry, priority, singleAttempt: edge,
    retryHeaders: () => prefix ? { Range: `bytes=${prefix.size}-`, 'If-Range': prefix.tag } : undefined,
  });
}
