import assert from 'node:assert/strict';
import { SEED_IDEAS } from '../src/lib/seed';
import { LOCATIONS } from '../src/lib/locations';
import { demoHandle } from '../src/lib/server/demo';
import { mode } from '../src/lib/server/config';
import type { PublicResult } from '../src/lib/types';
assert.equal(mode(), 'demo', '示例脚本只能用于演示模式，不能写入真实服务');
assert.equal(SEED_IDEAS.length,80);
assert(SEED_IDEAS.every(idea=>idea.example));
assert.equal(new Set(SEED_IDEAS.map(idea=>idea.id)).size,SEED_IDEAS.length);
assert(SEED_IDEAS.every(idea=>!idea.location||LOCATIONS.some(place=>place.id===idea.location?.id)));
// The demo adapter composes these immutable examples with each visitor's isolated edits.
// This initializes its persistent schema without erasing existing content or creating an identity.
const result=demoHandle('seed-validation','list',{}) as PublicResult;
console.log(`示例初始化完成：${result.total} 条明确标记的内容，${result.unlocated} 条没有地点。未创建用户、未覆盖数据、未向真实服务写入。`);
