import type { NextRequest } from 'next/server';
import { AppError, assert } from './common';

const invalid = '请求格式不正确';

export function checkWriteOrigin(req: NextRequest) {
  const site = req.headers.get('sec-fetch-site');
  const expected = new URL(process.env.APP_ORIGIN || req.nextUrl.origin).origin;
  // Older webviews can omit Fetch Metadata. Always require the existing origin
  // and custom header, and reject contradictory metadata when present.
  assert(req.headers.get('origin') === expected &&
    req.headers.get('x-requested-with') === 'inspiration-planet' &&
    (site === null || site === 'same-origin'), '请求来源验证失败，请刷新后重试', 403);
}

export function declaredLength(req: Request, max: number) {
  const encoding = req.headers.get('content-encoding');
  assert(encoding === null || encoding.toLowerCase() === 'identity', invalid, 415);
  const raw = req.headers.get('content-length');
  if (raw === null) return null;
  assert(/^\d+$/.test(raw), invalid);
  const length = Number(raw);
  assert(length <= max, '提交内容过大', 413);
  return length;
}

// Count bytes as delivered, including chunked requests. A single allocation
// bounds retained memory even when an upload arrives in many tiny chunks.
export async function readBoundedBody(req: Request, max: number) {
  const length = declaredLength(req, max);
  const reader = req.body?.getReader();
  assert(reader, '请求正文为空');
  const bytes = Buffer.alloc(length ?? max);
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > bytes.length) {
        // Do not wait for an uncooperative source to acknowledge cancellation.
        void reader.cancel().catch(() => {});
        throw size + value.byteLength > max ? new AppError('提交内容过大', 413) : new AppError(invalid);
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
  } catch (error) {
    throw error instanceof AppError ? error : new AppError(invalid);
  } finally {
    reader.releaseLock();
  }
  assert(length === null || size === length, invalid);
  return bytes.subarray(0, size);
}

function objectFromJSON(text: string): Record<string, unknown> {
  let data;
  try { data = JSON.parse(text); } catch { throw new AppError(invalid); }
  assert(data && typeof data === 'object' && !Array.isArray(data), invalid);
  return data;
}

export async function readJSON(req: NextRequest, max: number) {
  checkWriteOrigin(req);
  assert(/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(req.headers.get('content-type') || ''), invalid, 415);
  const bytes = await readBoundedBody(req, max);
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { throw new AppError(invalid); }
  return objectFromJSON(text);
}

export async function readAction(req: NextRequest) {
  let data: Record<string, unknown>;
  if (req.method === 'POST') data = await readJSON(req, 20_000);
  else {
    const query = req.nextUrl.searchParams;
    assert(query.getAll('data').length <= 1 && query.getAll('action').length <= 1, invalid);
    const raw = query.get('data') ?? '{}';
    assert(Buffer.byteLength(raw) <= 8_000, '查询条件过长');
    data = objectFromJSON(raw);
    data.action = query.get('action');
  }
  assert(typeof data.action === 'string', invalid);
  return { data, action: data.action };
}
