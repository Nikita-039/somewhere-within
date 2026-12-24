// Writes the Supabase migration from lib/schema.ts. Run with: npm run sql
import { writeFileSync } from 'node:fs';
import { SCHEMA, TABLES, cols, type Col } from '../lib/schema.ts';

const type = (c: Col) => c.ref ? 'uuid' : { text: 'text', date: 'date', int: 'integer', num: 'double precision', bool: 'boolean', tags: 'text[]', json: 'jsonb' }[c.t];
const extra = (k: string, c: Col) => {
  if (c.ref) return '';
  if (c.t === 'bool') return ' not null default false';
  if (c.t === 'tags') return " not null default '{}'";
  if (c.oneOf) return ` not null default '${c.oneOf[0]}' check (${k} in (${c.oneOf.map(v => `'${v}'`).join(', ')}))`;
  if (c.t === 'text') return " not null default ''";
  return c.max !== undefined ? ` check (${k} between ${c.min ?? 0} and ${c.max})` : '';
};
// These only make sense attached to their parent.
const required = new Set(['replies.entry_id', 'milestones.goal_id', 'stops.trip_id', 'checklist.trip_id', 'expenses.trip_id', 'routine_logs.routine_id', 'person_dates.person_id', 'photo_links.photo_id']);

let sql = `-- Somewhere Within: database, privacy rules and private photo storage.
-- Generated from lib/schema.ts by "npm run sql". Paste it into the Supabase SQL editor once.

`;
for (const t of TABLES) {
  const lines = ['id uuid not null default gen_random_uuid()', 'user_id uuid not null default auth.uid() references auth.users (id) on delete cascade',
    'created_at timestamptz not null default now()', 'updated_at timestamptz not null default now()'];
  for (const [k, c] of cols(t)) lines.push(`${k} ${type(c)}${extra(k, c)}${required.has(`${t}.${k}`) ? ' not null' : ''}`);
  lines.push('primary key (id)', 'unique (id, user_id)');
  // Including user_id in every link means a row can never point at someone else's data.
  for (const [k, c] of cols(t)) if (c.ref) lines.push(`foreign key (${k}, user_id) references public.${c.ref} (id, user_id) on delete ${t === 'entries' ? `set null (${k})` : 'cascade'}`);
  if (t === 'settings') lines.push('unique (user_id)');
  if (t === 'routine_logs') lines.push('unique (routine_id, date)');
  if (t === 'photo_links') lines.push('check (num_nonnulls(album_id, entry_id, trip_id, goal_id, person_id, book_id) = 1)');
  sql += `create table public.${t} (\n  ${lines.join(',\n  ')}\n);\n`;
  sql += `create index on public.${t} (user_id);\n`;
  for (const [k, c] of cols(t)) if (c.ref) sql += `create index on public.${t} (${k});\n`;
  sql += `alter table public.${t} enable row level security;
create policy "only mine" on public.${t} for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.${t} from anon;
grant select, insert, update, delete on public.${t} to authenticated;\n\n`;
}
sql += `-- Photos live in a private bucket, in a folder named after their owner.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 20971520, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = false;
create policy "my photos only" on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Lets a signed-in person delete their own account, and everything in it.
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
`;
writeFileSync(new URL('../supabase/migrations/0001_somewhere_within.sql', import.meta.url), sql);
console.log(`Wrote ${Object.keys(SCHEMA).length} tables.`);
