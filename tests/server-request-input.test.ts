import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { readAction, readJSON, readBoundedBody } from '../src/lib/server/request-input';

const origin = 'https://planet.invalid';
process.env.APP_ORIGIN = origin;
const endpoint = origin + '/api/app';
const headers = { origin, 'content-type': 'application/json', 'x-requested-with': 'inspiration-planet' };
function write(body: BodyInit, extra: Record<string, string> = {}) {
  return new NextRequest(endpoint, { method: 'POST', headers: { ...headers, ...extra }, body });
}

test('the JSON byte limit accepts an exact UTF-8 boundary with and without a length header', async () => {
  const text = JSON.stringify({ action: 'publish', body: '心愿' });
  const bytes = Buffer.from(text);
  const chunks = new ReadableStream({
    start(controller) {
      for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    },
  });
  const streamed = write(chunks, { 'content-type': 'application/json; charset=UTF-8' });
  assert.equal(streamed.headers.has('content-length'), false);
  assert.deepEqual(await readJSON(streamed, bytes.length), JSON.parse(text));
  const declared = write(text, { 'content-length': String(bytes.length) });
  assert.deepEqual(await readJSON(declared, bytes.length), JSON.parse(text));
  await assert.rejects(readJSON(write(text), bytes.length - 1), { status: 413 });
});

test('an upload stops pulling and cancels at the first excess byte without Content-Length', async () => {
  let cancelled = false;
  let reads = 0;
  const chunks = new ReadableStream<Uint8Array>({
    pull(controller) { reads++; controller.enqueue(new Uint8Array(reads === 1 ? 32 : 1)); },
    cancel() { cancelled = true; },
  }, { highWaterMark: 0 });
  const req = write(chunks);
  await assert.rejects(readBoundedBody(req, 32), { status: 413 });
  assert.equal(reads, 2);
  assert.ok(cancelled);
  assert.equal(req.body?.locked, false);
});

test('invalid or too large lengths are rejected before reading and truncated input is rejected', async () => {
  const req = write('{}', { 'content-length': '4001' });
  await assert.rejects(readJSON(req, 4000), { status: 413 });
  assert.equal(req.bodyUsed, false);
  for (const length of ['-1', '1.5', '1', '3']) {
    await assert.rejects(readJSON(write('{}', { 'content-length': length }), 4000), { status: 400 });
  }
  const badUtf8 = Uint8Array.from([...Buffer.from('{"action":"'), 0xff, ...Buffer.from('"}')]);
  await assert.rejects(readAction(write(badUtf8)), { status: 400 });
});

test('writes accept same-origin UTF-8 JSON only, with no reliance on optional Fetch Metadata', async () => {
  const valid = '{"action":"reply"}';
  const request = write(valid, { 'sec-fetch-site': 'same-origin', 'content-type': 'application/json; charset="utf-8"' });
  assert.equal((await readAction(request)).action, 'reply');
  for (const contentType of ['text/plain', 'application/json-patch+json', 'application/json; charset=UTF-16']) {
    await assert.rejects(readAction(write(valid, { 'content-type': contentType })), { status: 415 });
  }
  await assert.rejects(readAction(write(valid, { 'content-encoding': 'gzip' })), { status: 415 });
  for (const [name, value] of [['origin', 'https://elsewhere.invalid'], ['sec-fetch-site', 'cross-site'], ['x-requested-with', '']]) {
    const rejected = write(valid, { [name]: value });
    await assert.rejects(readAction(rejected), { status: 403 });
    assert.equal(rejected.bodyUsed, false);
  }
});

test('actions have a single string name and query data must be an object within the byte budget', async () => {
  for (const text of ['null', '[]', '{"action":["reply"]}']) {
    await assert.rejects(readAction(write(text)), { status: 400 });
  }
  for (const query of ['action=list&action=session', 'action=list&data=[]', 'action=list&data={}&data={}',
    'action=list&data=' + encodeURIComponent(JSON.stringify({ q: '愿'.repeat(2700) }))]) {
    await assert.rejects(readAction(new NextRequest(endpoint + '?' + query)), { status: 400 });
  }
});
