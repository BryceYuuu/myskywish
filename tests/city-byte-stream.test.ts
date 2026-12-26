import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { cityByteStream } from '../src/lib/city-byte-stream';

const url = '/assets/city3d/packed/cn-jinan.bin?v=version';
const signal = new AbortController().signal;
const headers = { 'Content-Length': '6', 'Accept-Ranges': 'bytes', ETag: '"same"' };
const tail = { 'Content-Range': 'bytes 3-5/6', 'Content-Length': '3', ETag: headers.ETag };
const turn = () => new Promise<void>(resolve => setImmediate(resolve));

function partial(extra: HeadersInit = {}) {
  let first = true;
  return new Response(new ReadableStream<Uint8Array>({
    pull(c) {
      if (!first) return c.error(new TypeError('connection closed'));
      first = false;
      c.enqueue(new TextEncoder().encode('abc'));
    },
  }), { headers: { ...headers, ...extra } });
}

async function retry(t: TestContext, begin: Response, finish: Response, ranged: boolean) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const requests: Headers[] = [];
  let retries = 0;
  t.mock.method(globalThis, 'fetch', async (path: string, init: RequestInit) => {
    assert.equal(path, url);
    requests.push(new Headers(init.headers));
    return requests.length === 1 ? begin : finish;
  });
  const result = cityByteStream(url, signal, 1000, {
    type: 'application/x-city3d', idle: true, onRetry() { retries++; },
  });
  await turn();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].get('Range'), null);
  t.mock.timers.tick(350);
  // Check headers even when the second response fails validation.
  const check = () => {
    assert.equal(retries, 1);
    assert.equal(requests.length, 2);
    assert.equal(requests[1].get('Range'), ranged ? 'bytes=3-' : null);
    assert.equal(requests[1].get('If-Range'), ranged ? headers.ETag : null);
  };
  return result.finally(check);
}

test('a disconnected city transfer resumes at the first missing byte and preserves the packed type', async t => {
  const response = new Response('def', { status: 206, headers: tail });
  const blob = await retry(t, partial(), response, true);
  assert.equal(await blob.text(), 'abcdef');
  assert.equal(blob.type, 'application/x-city3d');
});

test('a truncated body that closes normally still requires the missing bytes', async t => {
  const response = new Response('def', { status: 206, headers: tail });
  const blob = await retry(t, new Response('abc', { headers }), response, true);
  assert.equal(await blob.text(), 'abcdef');
});

test('a full response replaces the old prefix if the server ignored Range or changed versions', async t => {
  const response = new Response('new file', { headers: { ETag: '"new"', 'Content-Length': '8' } });
  assert.equal(await (await retry(t, partial(), response, true)).text(), 'new file');
});

for (const [name, value] of [
  ['Content-Encoding', 'br'], ['ETag', 'W/"same"'], ['ETag', 'invalid'], ['Accept-Ranges', 'none'], ['Content-Length', ''],
]) {
  test(`${name}=${value} only permits a whole-file retry`, async t => {
    const blob = await retry(t, partial({ [name]: value }), new Response('abcdef'), false);
    assert.equal(await blob.text(), 'abcdef');
  });
}

for (const [name, value] of [
  ['Content-Range', 'bytes 2-5/6'], ['Content-Range', 'bytes 3-5/7'], ['ETag', '"changed"'],
  ['Content-Length', '2'], ['Content-Encoding', 'gzip'], ['Content-Type', 'multipart/byteranges'],
]) {
  test(`never join a conflicting 206 with ${name}=${value}`, async t => {
    const response = new Response('def', { status: 206, headers: { ...tail, [name]: value } });
    await assert.rejects(retry(t, partial(), response, true), /Unexpected city asset range/);
  });
}

test('a truncated second transfer fails without a third request', async t => {
  const response = new Response('de', { status: 206, headers: tail });
  await assert.rejects(retry(t, partial(), response, true), /Incomplete city asset/);
});

test('cancel during retry backoff drops the prefix and does not report a retry', async t => {
  const controller = new AbortController();
  const fetch = t.mock.method(globalThis, 'fetch', async () => partial());
  const result = cityByteStream(url, controller.signal, 1000, { onRetry() { assert.fail('cancelled'); } });
  await turn();
  controller.abort();
  await assert.rejects(result, { name: 'AbortError' });
  assert.equal(fetch.mock.callCount(), 1);
});

test('a stalled partial response resumes once at the offset of its latest progress', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const chunks = new TransformStream<Uint8Array, Uint8Array>();
  const writer = chunks.writable.getWriter();
  const requests: Headers[] = [];
  t.mock.method(globalThis, 'fetch', async (_: string, init: RequestInit) => {
    requests.push(new Headers(init.headers));
    if (requests.length === 2) return new Response('def', { status: 206, headers: tail });
    init.signal!.addEventListener('abort', () => { void writer.abort(init.signal!.reason); });
    return new Response(chunks.readable, { headers });
  });
  let retries = 0;
  const result = cityByteStream(url, signal, 1000, { idle: true, onRetry() { retries++; } });
  for (const text of ['a', 'bc']) {
    t.mock.timers.tick(800);
    await writer.write(new TextEncoder().encode(text));
    await turn();
  }
  t.mock.timers.tick(1000);
  await turn();
  assert.equal(requests.length, 1);
  t.mock.timers.tick(350);
  assert.equal(await (await result).text(), 'abcdef');
  assert.equal(retries, 1);
  assert.equal(requests[1].get('Range'), 'bytes=3-');
});

test('an overlong range response cannot be spliced into the asset', async t => {
  const response = new Response('defg', { status: 206, headers: tail });
  await assert.rejects(retry(t, partial(), response, true), /Oversized city asset/);
});
