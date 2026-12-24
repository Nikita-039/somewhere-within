// Runs the real migration in an in-memory Postgres and checks the privacy rules hold.
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
// A small stand-in for the parts of Supabase the migration relies on.
await db.exec(`
  create role anon; create role authenticated;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id serial primary key, bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant usage on schema auth, storage, public to anon, authenticated;
  grant all on storage.objects to authenticated; grant usage on all sequences in schema storage to authenticated;
  insert into auth.users values ('${A}'), ('${B}');`);
await db.exec(readFileSync(new URL('../supabase/migrations/0001_somewhere_within.sql', import.meta.url), 'utf8'));

let bad = 0;
const check = (name: string, ok: boolean) => { console.log(ok ? 'ok  ' : 'FAIL', name); if (!ok) bad++; };
const as = (role: string, id = '') => db.exec(`reset role; set app.uid = '${id}'; set role ${role}`);
const fails = async (sql: string) => { try { await db.exec(sql); return false; } catch { return true; } };
const count = async (sql: string) => Number((await db.query<{ n: number }>(`select count(*)::int n from ${sql}`)).rows[0].n);

await as('authenticated', A);
const trip = (await db.query<{ id: string }>(`insert into trips (title) values ('mine') returning id`)).rows[0].id;
const entry = (await db.query<{ id: string }>(`insert into entries (title, trip_id) values ('secret', '${trip}') returning id`)).rows[0].id;
await db.exec(`insert into replies (entry_id, text) values ('${entry}', 'hi'); insert into storage.objects (bucket_id, name) values ('photos', '${A}/x.jpg')`);
check('owner can read their entry', await count('entries') === 1);
check('someone else\'s id is refused on insert', await fails(`insert into entries (title, user_id) values ('x', '${B}')`));
check('photo folder of someone else is refused', await fails(`insert into storage.objects (bucket_id, name) values ('photos', '${B}/x.jpg')`));
await as('authenticated', B);
check('another person sees no entries', await count('entries') === 0);
check('another person sees no photos', await count('storage.objects') === 0);
await db.exec(`update entries set title = 'hacked'; delete from entries`);
check('another person cannot link to my entry', await fails(`insert into replies (entry_id, text) values ('${entry}', 'x')`));
await as('anon');
check('signed-out visitors are refused', await fails('select * from entries'));
await as('authenticated', A);
check('entry is untouched', (await db.query<any>('select title from entries')).rows[0]?.title === 'secret');
await db.exec(`delete from trips where id = '${trip}'`);
check('removing a trip keeps its diary entry', await count('entries where trip_id is null') === 1);
await db.exec('select delete_my_account()');
await db.exec('reset role');
check('account deletion removes everything', await count('entries') === 0 && await count('replies') === 0 && await count(`auth.users where id = '${B}'`) === 1);
const open = await db.query<any>(`select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where nspname = 'public' and relkind = 'r' and not relrowsecurity`);
check('every table has privacy rules on', open.rows.length === 0);
process.exit(bad ? 1 : 0);
