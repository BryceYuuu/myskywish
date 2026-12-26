import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { generate, inlineHashes } from '../ops/browser-security/hash-policy.mjs';

test('production script CSP hashes only the exact executable inline content', () => {
  const html = '<!-- <script>ignore</script> --><script src="/main.js">ignore</script>'
    + '<script nonce="abc">a\r\nb</script><script>a\nb</script>';
  const hash = createHash('sha256').update('a\nb').digest('base64');
  assert.deepEqual(inlineHashes(html), ["'sha256-" + hash + "'"]);
});

test('CSP map only covers immutable successful routes, with distinct hashes per route', t => {
  const root = mkdtempSync(join(tmpdir(),'wish-static-'));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const dir = join(root,'server/app');
  mkdirSync(dir,{recursive:true});
  for (const name of ['index','admin','refresh','missing','invalid$var']) {
    writeFileSync(join(dir,name+'.html'),'<script>'+name+'</script>');
  }
  writeFileSync(join(dir,'missing.meta'),JSON.stringify({status:404}));
  const routes = Object.fromEntries(['/','/admin','/refresh','/missing','/invalid$var']
    .map(key=>[key,{initialRevalidateSeconds:key==='/refresh'?30:false}]));
  writeFileSync(join(root,'prerender-manifest.json'),JSON.stringify({routes}));
  const result = generate(dir);
  assert.equal(result.count,2);
  assert.ok(result.config.includes('"/admin" "script-src'));
  assert.ok(result.config.includes('"/" "script-src'));
  assert.doesNotMatch(result.config,/unsafe-inline|missing|refresh|invalid/);
  assert.equal(new Set(result.config.match(/sha256-[\w+/]+=+/g)).size,2);
  writeFileSync(join(dir,'admin.html'),Array.from({length:120},(_,i)=>'<script>'+i+'</script>').join(''));
  assert.throws(()=>generate(dir),/Oversized/);
});
