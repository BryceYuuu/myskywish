import type { DatabaseSync } from 'node:sqlite';
import { demoStore } from './demo';
import { assert } from './common';
export function ensureSuspensions(database:DatabaseSync){database.exec('CREATE TABLE IF NOT EXISTS operations_suspensions(scope TEXT NOT NULL,user_id TEXT NOT NULL,revision INTEGER NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(scope,user_id))');}
/** Scope is a server cookie, never a client-selected workspace. Optional actor supports isolated fixture checks. */
export function assertDemoActorActive(scope:string,actor=scope){const database=demoStore.db();ensureSuspensions(database);const row=database.prepare('SELECT payload FROM operations_suspensions WHERE scope=? AND user_id=?').get(scope,actor) as {payload:string}|undefined;if(!row)return;const v=JSON.parse(row.payload);assert(!v.suspended||v.until&&Date.parse(v.until)<=Date.now(),'账号已停用，暂时不能执行写入操作',403);}
