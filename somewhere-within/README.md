# Somewhere Within

A little space for everything that makes me, me.

Double-click **Open Somewhere Within** in the folder above this one.

## Where everything is kept

By default, everything stays on this computer in `my-world`. Use **Settings > Download a backup** now and then, and keep the copy somewhere else.

## Using it on every device

This needs a free Supabase project (accounts, database, private photos) and a host for the site, such as Vercel.

There is no email or phone sign-in: the space has one password. Supabase needs an email for its account, so the app uses a fixed stand-in address that never receives mail (`lib/data/driver.ts`).

1. Create a project at supabase.com. Open its **SQL editor**, paste all of `supabase/migrations/0001_somewhere_within.sql`, and run it once.
2. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key. Never use the `service_role` or secret key here.
3. In Supabase under **Authentication > Sign In / Providers**, turn **Confirm email** off.
4. Run `npm run build` and open the app. Press **First time here** and choose a password of at least 8 characters.
5. On the welcome screen press **Bring it all with me** to move the journal from this computer, or choose a backup file.
6. On the same Supabase page, turn **Allow new users to sign up** off, so nobody else can make an account.
7. Deploy this folder to your host with the same two environment variables.

The password can't be reset by email. If it's forgotten, it has to be changed from the Supabase dashboard.

`.env.local` and `my-world` are ignored by git. Keep the repository private anyway.

## For developers

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 4128 |
| `npm run build`, `npm start` | Production build and server |
| `npm run sql` | Rewrites the migration from `lib/schema.ts` |
| `npm run test:db` | Runs the migration in an in-memory Postgres and checks the privacy rules |

- `lib/schema.ts` describes every table. SQL, validation, backups and cascading deletes all come from it.
- `lib/data/driver.ts` has the two places data can live: this computer, or Supabase.
- `lib/data/store.ts` holds everything in memory and saves changes in order, retrying until they land.
- `app/` has one folder per section. `components/` has the shared pieces.

The travel map loads its tiles from OpenStreetMap, and place searches go to its Nominatim service. Nothing else leaves the app.
