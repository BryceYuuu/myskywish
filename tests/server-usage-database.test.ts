import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const admin = '00000000-0000-4000-8000-000000000001', alice = '00000000-0000-4000-8000-000000000002';
const record = (events: unknown) => db.query('select public.app_usage_record($1::jsonb)', [JSON.stringify(events)]);
const read = async (actor: string, days = 14) => (await db.query<{ value: { day: string; event: string; key: string; count: number }[] }>('select public.app_usage_read($1,$2) value', [actor, days])).rows[0].value;
before(async () => {
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,created_at timestamptz default now());create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`);
  await db.exec(`create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id text primary key,bucket_id text);alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated;grant select,insert,update,delete on storage.objects to anon,authenticated;`);
  await db.exec('alter table auth.users add column last_sign_in_at timestamptz');
  for (const id of [admin, alice]) await db.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())', [id, `${id}@example.invalid`]);
  for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort()) await db.exec(readFileSync(`supabase/migrations/${file}`, 'utf8'));
  await db.query('insert into private.admins values($1)', [admin]);
});
after(() => db.close());

test('counts add up per day, event and key; malformed pairs are skipped', async () => {
  await record([['view', 'home'], ['view', 'home'], ['visit', ''], ['city3d-open', 'cn-nanjing'], ['Bad Event', ''], ['view', 'UPPER'], 'x']);
  await record([['view', 'home'], ['visit']]);
  const rows = await read(admin);
  assert.deepEqual(rows.map(row => [row.event, row.key, row.count]), [['city3d-open', 'cn-nanjing', 1], ['view', 'home', 3], ['visit', '', 2]]);
  assert.equal(new Set(rows.map(row => row.day)).size, 1);
  await assert.rejects(record(Array.from({ length: 21 }, () => ['visit', ''])), /统计格式不正确/); await assert.rejects(record({ a: 1 }), /统计格式不正确/);
});

test('the table holds a count and nothing about the visitor', async () => {
  const columns = (await db.query<{ column_name: string }>("select column_name from information_schema.columns where table_schema='private' and table_name='usage_daily' order by ordinal_position")).rows.map(row => row.column_name);
  assert.deepEqual(columns, ['day', 'event', 'key', 'count']);
});

test('bounded load categories aggregate in the existing usage RPC without a migration', async () => {
  const event = ['city3d-timing', 'unknown-switch-context-lost-retry'];
  await record([event, event]);
  const counters = (await read(admin)).filter(row => row.event === event[0]);
  assert.deepEqual(counters.map(({key, count}) => [key, count]), [[event[1], 2]]);
});

test('only administrators read, and ordinary roles reach neither the functions nor the table', async () => {
  await assert.rejects(read(alice), /需要管理员身份/);
  for (const role of ['anon', 'authenticated']) {
    await db.exec(`set role ${role}`);
    try { await assert.rejects(record([['visit', '']]), /permission denied/); await assert.rejects(read(admin), /permission denied/); await assert.rejects(db.exec('select * from private.usage_daily'), /permission denied/); }
    finally { await db.exec('reset role'); }
  }
  await db.exec('set role service_role');
  try { await record([['visit', '']]); assert.equal((await read(admin)).find(row => row.event === 'visit')?.count, 3); await assert.rejects(db.exec('select * from private.usage_daily'), /permission denied/); }
  finally { await db.exec('reset role'); }
});

test('older days fall out of the requested window', async () => {
  await db.exec("insert into private.usage_daily values((now() at time zone 'Asia/Shanghai')::date - 20,'visit','',5)");
  assert.equal((await read(admin, 14)).some(row => row.count === 5), false); assert.equal((await read(admin, 30)).some(row => row.count === 5), true);
});

test('quota sampler is service-only and exposes aggregate counters only', async () => {
  for (const role of ['anon', 'authenticated']) {
    await db.exec('set role ' + role);
    try { await assert.rejects(db.exec('select public.app_quota_snapshot()'), /permission denied/); }
    finally { await db.exec('reset role'); }
  }
  await db.exec('set role service_role');
  try {
    const {rows} = await db.query<{sample: {bytes: number; users: number}}>('select public.app_quota_snapshot() sample');
    assert.deepEqual(Object.keys(rows[0].sample).sort(),['bytes','users']);
    assert.equal(rows[0].sample.users,2);
    assert.ok(rows[0].sample.bytes > 0);
  } finally { await db.exec('reset role'); }
});
