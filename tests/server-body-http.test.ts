import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

test('HTTP route enforces the five-codepoint wish minimum using an isolated database and no listening server',()=>{
 const dir=mkdtempSync(join(tmpdir(),'planet-body-http-'));
 try {
  const result=spawnSync(process.execPath,['--conditions=react-server','--import','tsx','tests/helpers/server-body-route-check.ts'],{
   cwd:process.cwd(),encoding:'utf8',timeout:20000,
   env:{...process.env,APP_MODE:'demo',APP_ORIGIN:'http://127.0.0.1:3002',DEMO_DB_PATH:join(dir,'route.sqlite')},
  });
  assert.equal(result.status,0,result.stderr||result.stdout);assert.match(result.stdout,/PASS: real route/);
 } finally {rmSync(dir,{recursive:true,force:true});}
});
