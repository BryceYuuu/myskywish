import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const migrationFile = '202612240021_deepseek_moderation.sql';
const migration = readFileSync(`supabase/migrations/${migrationFile}`, 'utf8');
const scenarios = readFileSync('tests/sql/deepseek-moderation.sql', 'utf8');
const getProcedure = `select oid, proacl, pg_get_functiondef(oid) as definition from pg_proc
  where oid = 'private.mutate_before_optional_reason(uuid,text,jsonb)'::regprocedure`;

test('DeepSeek migration preserves RPC permissions, replays, fails closed on drift and rolls back', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz,
        created_at timestamptz default now(), last_sign_in_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$select null::uuid$$;
    `);
    for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql') && f < migrationFile).sort()) {
      await db.exec(readFileSync(`supabase/migrations/${file}`, 'utf8'));
    }
    const procedure = async () => (await db.query<{oid:number; proacl:string; definition:string}>(getProcedure)).rows[0];
    const before = await procedure();
    await db.exec('begin');
    try {
      await db.exec(migration);
      const after = await procedure();
      assert.equal(after.oid, before.oid);
      assert.deepEqual(after.proacl, before.proacl);
      assert.notEqual(after.definition, before.definition);
      await db.exec(migration);
      assert.deepEqual(await procedure(), after);
      await db.exec(scenarios);
    } finally {
      await db.exec('rollback');
    }
    assert.deepEqual(await procedure(), before);
    assert.equal((await db.query('select * from private.ideas')).rows.length, 0);
    await db.exec(before.definition.replace("='openai'", "='unknown'"));
    const drifted = await procedure();
    await assert.rejects(db.exec(migration), /Unexpected moderation function definition/);
    assert.deepEqual(await procedure(), drifted);
    await db.exec(before.definition);
    await db.exec('grant execute on function public.app_mutate(uuid,text,jsonb) to authenticated');
    await assert.rejects(db.exec(migration), /Unexpected moderation function grants/);
    assert.deepEqual(await procedure(), before);
  } finally {
    await db.close();
  }
});
