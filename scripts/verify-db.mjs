import { PGlite } from '@electric-sql/pglite';
import { readFile, readdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const db = new PGlite();
const owner = '11111111-1111-4111-8111-111111111111';
const member = '22222222-2222-4222-8222-222222222222';
const outsider = '33333333-3333-4333-8333-333333333333';
const query = async (sql, params = []) => (await db.query(sql, params)).rows;
async function asUser(id) {
  await db.exec('reset role');
  await db.exec('set role authenticated');
  await query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
}
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to authenticated, anon;
  `);
  await db.query('insert into auth.users(id) values ($1), ($2), ($3)', [owner, member, outsider]);
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).filter(f => f.endsWith('.sql')).sort()) {
    const migration = await readFile(new URL(file, migrations), 'utf8');
    // PGlite has no Supabase Realtime publication.
    await db.exec(migration.replace(/alter publication supabase_realtime[^;]*;/gi, ''));
  }
  await asUser(owner);
  const [{ import_list: list }] = await query('select public.import_list($1,$2,$3::jsonb)', [
    'account:list', 'Aile', JSON.stringify([{ id: 'task1', title: 'Alışveriş', completed: false,
      due_at: null, reminder_at: '2030-01-02T12:30:00Z', steps: [{ title: 'Ekmek', completed: false }] }]),
  ]);
  const [{ import_list: repeated }] = await query('select public.import_list($1,$2,$3::jsonb)', ['account:list', 'Aile', '[]']);
  assert.equal(repeated, list);
  const [{ id: task, version }] = await query('select id,version from public.tasks where list_id=$1', [list]);
  assert.equal((await query('select reminder_at is not null as present from public.tasks where id=$1', [task]))[0].present, true);
  assert.equal((await query('select id from public.steps where task_id=$1', [task])).length, 1);
  const token = 'a'.repeat(64);
  await query('select public.create_invite($1,$2)', [list, token]);
  await assert.rejects(() => query('select public.accept_invite($1)', [token]));
  await asUser(outsider);
  assert.equal((await query('select * from public.list_member_profiles($1)', [list])).length, 0);
  await assert.rejects(() => query('select public.rename_list($1,$2)', [list, 'Yetkisiz']));
  await assert.rejects(() => query('select public.delete_list($1)', [list]));
  assert.equal((await query('select id from public.lists where id=$1', [list])).length, 0);
  assert.equal((await query('select id from public.tasks where id=$1', [task])).length, 0);
  await assert.rejects(() => query('insert into public.list_members values($1,$2)', [list, outsider]));
  await assert.rejects(() => query('select public.create_invite($1,$2)', [list, 'b'.repeat(64)]));
  await asUser(member);
  assert.equal((await query('select public.accept_invite($1) as id', [token]))[0].id, list);
  assert.equal((await query('select id from public.tasks where id=$1', [task])).length, 1);
  assert.equal((await query('select * from public.list_member_profiles($1)', [list])).length, 2);
  await assert.rejects(() => query('select public.rename_list($1,$2)', [list, 'Yetkisiz']));
  await assert.rejects(() => query('select public.delete_list($1)', [list]));
  await asUser(outsider);
  await assert.rejects(() => query('select public.accept_invite($1)', [token]));
  await asUser(owner);
  assert.equal((await query('update public.tasks set completed=true where id=$1 and version=$2 returning id', [task, version])).length, 1);
  await asUser(member);
  assert.equal((await query('update public.tasks set title=$1 where id=$2 and version=$3 returning id', ['Eski düzenleme', task, version])).length, 0);
  const [{ version: currentVersion }] = await query('select version from public.tasks where id=$1', [task]);
  assert.equal((await query('update public.tasks set title=$1 where id=$2 and version=$3 returning id', ['Yeni düzenleme', task, currentVersion])).length, 1);
  await asUser(owner);
  assert.equal((await query('select title from public.tasks where id=$1', [task]))[0].title, 'Yeni düzenleme');
  await query('select public.rename_list($1,$2)', [list, 'Yeni liste']);
  await assert.rejects(() => query('select public.leave_list($1)', [list]));
  await asUser(member);
  await query('select public.leave_list($1)', [list]);
  assert.equal((await query('select id from public.tasks where id=$1', [task])).length, 0);
  await asUser(owner);
  await query('select public.delete_list($1)', [list]);
  assert.equal((await query('select id from public.tasks where id=$1', [task])).length, 0);
  console.log('Yerel PostgreSQL doğrulaması geçti. İçe aktarma, RLS, davet ve sürüm kontrolü doğrulandı.');
} finally {
  await db.close();
}
