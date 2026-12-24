-- Somewhere Within: database, privacy rules and private photo storage.
-- Generated from lib/schema.ts by "npm run sql". Paste it into the Supabase SQL editor once.

create table public.settings (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null default '',
  birthday date,
  photo_id text not null default '',
  mode text not null default '',
  accent text not null default '',
  envelope boolean not null default false,
  mood_on boolean not null default false,
  remind boolean not null default false,
  intention text not null default '',
  intention_on date,
  seeded boolean not null default false,
  primary key (id),
  unique (id, user_id),
  unique (user_id)
);
create index on public.settings (user_id);
alter table public.settings enable row level security;
create policy "only mine" on public.settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.settings from anon;
grant select, insert, update, delete on public.settings to authenticated;

create table public.reminders (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  text text not null default '',
  favourite boolean not null default false,
  primary key (id),
  unique (id, user_id)
);
create index on public.reminders (user_id);
alter table public.reminders enable row level security;
create policy "only mine" on public.reminders for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.reminders from anon;
grant select, insert, update, delete on public.reminders to authenticated;

create table public.moods (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  date date,
  mood text not null default '',
  note text not null default '',
  primary key (id),
  unique (id, user_id)
);
create index on public.moods (user_id);
alter table public.moods enable row level security;
create policy "only mine" on public.moods for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.moods from anon;
grant select, insert, update, delete on public.moods to authenticated;

create table public.trips (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null default '',
  destination text not null default '',
  start_on date,
  end_on date,
  people text not null default '',
  budget double precision,
  currency text not null default '',
  status text not null default 'dreaming' check (status in ('dreaming', 'planned', 'travelling', 'completed')),
  notes text not null default '',
  lat double precision,
  lng double precision,
  primary key (id),
  unique (id, user_id)
);
create index on public.trips (user_id);
alter table public.trips enable row level security;
create policy "only mine" on public.trips for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.trips from anon;
grant select, insert, update, delete on public.trips to authenticated;

create table public.books (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null default '',
  author text not null default '',
  status text not null default 'want' check (status in ('want', 'reading', 'completed', 'abandoned')),
  started_on date,
  finished_on date,
  rating integer check (rating between 0 and 5),
  favourite boolean not null default false,
  quotes text not null default '',
  notes text not null default '',
  feelings text not null default '',
  primary key (id),
  unique (id, user_id)
);
create index on public.books (user_id);
alter table public.books enable row level security;
create policy "only mine" on public.books for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.books from anon;
grant select, insert, update, delete on public.books to authenticated;

create table public.entries (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null default '',
  html text not null default '',
  text text not null default '',
  date date,
  location text not null default '',
  mood text not null default '',
  category text not null default '',
  tags text[] not null default '{}',
  font text not null default '',
  favourite boolean not null default false,
  song text not null default '',
  good text not null default '',
  trip_id uuid,
  primary key (id),
  unique (id, user_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete set null (trip_id)
);
create index on public.entries (user_id);
create index on public.entries (trip_id);
alter table public.entries enable row level security;
create policy "only mine" on public.entries for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.entries from anon;
grant select, insert, update, delete on public.entries to authenticated;

create table public.replies (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  entry_id uuid not null,
  kind text not null default 'reply' check (kind in ('reply', 'reflection')),
  text text not null default '',
  date date,
  primary key (id),
  unique (id, user_id),
  foreign key (entry_id, user_id) references public.entries (id, user_id) on delete cascade
);
create index on public.replies (user_id);
create index on public.replies (entry_id);
alter table public.replies enable row level security;
create policy "only mine" on public.replies for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.replies from anon;
grant select, insert, update, delete on public.replies to authenticated;

create table public.letters (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  recipient text not null default '',
  title text not null default '',
  html text not null default '',
  text text not null default '',
  written_on date,
  open_on date,
  opened_on date,
  primary key (id),
  unique (id, user_id)
);
create index on public.letters (user_id);
alter table public.letters enable row level security;
create policy "only mine" on public.letters for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.letters from anon;
grant select, insert, update, delete on public.letters to authenticated;

create table public.goals (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null default '',
  description text not null default '',
  category text not null default '',
  target_on date,
  priority text not null default 'low' check (priority in ('low', 'medium', 'high')),
  progress integer check (progress between 0 and 100),
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed', 'paused')),
  notes text not null default '',
  completed_on date,
  primary key (id),
  unique (id, user_id)
);
create index on public.goals (user_id);
alter table public.goals enable row level security;
create policy "only mine" on public.goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.goals from anon;
grant select, insert, update, delete on public.goals to authenticated;

create table public.milestones (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  goal_id uuid not null,
  title text not null default '',
  done boolean not null default false,
  position double precision,
  primary key (id),
  unique (id, user_id),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);
create index on public.milestones (user_id);
create index on public.milestones (goal_id);
alter table public.milestones enable row level security;
create policy "only mine" on public.milestones for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.milestones from anon;
grant select, insert, update, delete on public.milestones to authenticated;

create table public.stops (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  trip_id uuid not null,
  day integer,
  position double precision,
  kind text not null default 'place' check (kind in ('place', 'activity', 'food', 'hotel', 'transport')),
  name text not null default '',
  time text not null default '',
  travel_time text not null default '',
  cost double precision,
  link text not null default '',
  notes text not null default '',
  lat double precision,
  lng double precision,
  visited boolean not null default false,
  primary key (id),
  unique (id, user_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);
create index on public.stops (user_id);
create index on public.stops (trip_id);
alter table public.stops enable row level security;
create policy "only mine" on public.stops for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.stops from anon;
grant select, insert, update, delete on public.stops to authenticated;

create table public.checklist (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  trip_id uuid not null,
  text text not null default '',
  done boolean not null default false,
  position double precision,
  primary key (id),
  unique (id, user_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);
create index on public.checklist (user_id);
create index on public.checklist (trip_id);
alter table public.checklist enable row level security;
create policy "only mine" on public.checklist for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.checklist from anon;
grant select, insert, update, delete on public.checklist to authenticated;

create table public.expenses (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  trip_id uuid not null,
  title text not null default '',
  amount double precision,
  date date,
  primary key (id),
  unique (id, user_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);
create index on public.expenses (user_id);
create index on public.expenses (trip_id);
alter table public.expenses enable row level security;
create policy "only mine" on public.expenses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.expenses from anon;
grant select, insert, update, delete on public.expenses to authenticated;

create table public.routines (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null default '',
  days text[] not null default '{}',
  remind_at text not null default '',
  active boolean not null default false,
  position double precision,
  primary key (id),
  unique (id, user_id)
);
create index on public.routines (user_id);
alter table public.routines enable row level security;
create policy "only mine" on public.routines for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.routines from anon;
grant select, insert, update, delete on public.routines to authenticated;

create table public.routine_logs (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  routine_id uuid not null,
  date date,
  primary key (id),
  unique (id, user_id),
  foreign key (routine_id, user_id) references public.routines (id, user_id) on delete cascade,
  unique (routine_id, date)
);
create index on public.routine_logs (user_id);
create index on public.routine_logs (routine_id);
alter table public.routine_logs enable row level security;
create policy "only mine" on public.routine_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.routine_logs from anon;
grant select, insert, update, delete on public.routine_logs to authenticated;

create table public.people (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null default '',
  relation text not null default '',
  birthday date,
  remind boolean not null default false,
  memories text not null default '',
  notes text not null default '',
  gifts text not null default '',
  remember text not null default '',
  primary key (id),
  unique (id, user_id)
);
create index on public.people (user_id);
alter table public.people enable row level security;
create policy "only mine" on public.people for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.people from anon;
grant select, insert, update, delete on public.people to authenticated;

create table public.person_dates (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  person_id uuid not null,
  title text not null default '',
  date date,
  primary key (id),
  unique (id, user_id),
  foreign key (person_id, user_id) references public.people (id, user_id) on delete cascade
);
create index on public.person_dates (user_id);
create index on public.person_dates (person_id);
alter table public.person_dates enable row level security;
create policy "only mine" on public.person_dates for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.person_dates from anon;
grant select, insert, update, delete on public.person_dates to authenticated;

create table public.notes (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null default '',
  text text not null default '',
  folder text not null default '',
  tags text[] not null default '{}',
  pinned boolean not null default false,
  primary key (id),
  unique (id, user_id)
);
create index on public.notes (user_id);
alter table public.notes enable row level security;
create policy "only mine" on public.notes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.notes from anon;
grant select, insert, update, delete on public.notes to authenticated;

create table public.comforts (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  category text not null default '',
  text text not null default '',
  favourite boolean not null default false,
  primary key (id),
  unique (id, user_id)
);
create index on public.comforts (user_id);
alter table public.comforts enable row level security;
create policy "only mine" on public.comforts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.comforts from anon;
grant select, insert, update, delete on public.comforts to authenticated;

create table public.things (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  kind text not null default 'someday' check (kind in ('someday', 'bucket', 'happy', 'looking', 'overcome', 'moment')),
  title text not null default '',
  note text not null default '',
  type text not null default '',
  date date,
  done boolean not null default false,
  done_on date,
  primary key (id),
  unique (id, user_id)
);
create index on public.things (user_id);
alter table public.things enable row level security;
create policy "only mine" on public.things for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.things from anon;
grant select, insert, update, delete on public.things to authenticated;

create table public.reflections (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  period text not null default '',
  answers jsonb,
  primary key (id),
  unique (id, user_id)
);
create index on public.reflections (user_id);
alter table public.reflections enable row level security;
create policy "only mine" on public.reflections for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.reflections from anon;
grant select, insert, update, delete on public.reflections to authenticated;

create table public.albums (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null default '',
  note text not null default '',
  position double precision,
  primary key (id),
  unique (id, user_id)
);
create index on public.albums (user_id);
alter table public.albums enable row level security;
create policy "only mine" on public.albums for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.albums from anon;
grant select, insert, update, delete on public.albums to authenticated;

create table public.boards (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null default '',
  items jsonb,
  primary key (id),
  unique (id, user_id)
);
create index on public.boards (user_id);
alter table public.boards enable row level security;
create policy "only mine" on public.boards for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.boards from anon;
grant select, insert, update, delete on public.boards to authenticated;

create table public.photos (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  path text not null default '',
  thumb text not null default '',
  caption text not null default '',
  date date,
  location text not null default '',
  tags text[] not null default '{}',
  favourite boolean not null default false,
  width integer,
  height integer,
  primary key (id),
  unique (id, user_id)
);
create index on public.photos (user_id);
alter table public.photos enable row level security;
create policy "only mine" on public.photos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.photos from anon;
grant select, insert, update, delete on public.photos to authenticated;

create table public.photo_links (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  photo_id uuid not null,
  album_id uuid,
  entry_id uuid,
  trip_id uuid,
  goal_id uuid,
  person_id uuid,
  book_id uuid,
  position double precision,
  primary key (id),
  unique (id, user_id),
  foreign key (photo_id, user_id) references public.photos (id, user_id) on delete cascade,
  foreign key (album_id, user_id) references public.albums (id, user_id) on delete cascade,
  foreign key (entry_id, user_id) references public.entries (id, user_id) on delete cascade,
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade,
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade,
  foreign key (person_id, user_id) references public.people (id, user_id) on delete cascade,
  foreign key (book_id, user_id) references public.books (id, user_id) on delete cascade,
  check (num_nonnulls(album_id, entry_id, trip_id, goal_id, person_id, book_id) = 1)
);
create index on public.photo_links (user_id);
create index on public.photo_links (photo_id);
create index on public.photo_links (album_id);
create index on public.photo_links (entry_id);
create index on public.photo_links (trip_id);
create index on public.photo_links (goal_id);
create index on public.photo_links (person_id);
create index on public.photo_links (book_id);
alter table public.photo_links enable row level security;
create policy "only mine" on public.photo_links for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.photo_links from anon;
grant select, insert, update, delete on public.photo_links to authenticated;

-- Photos live in a private bucket, in a folder named after their owner.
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
