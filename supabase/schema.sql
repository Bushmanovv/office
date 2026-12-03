-- Office Crush Cup: run once in Supabase Dashboard -> SQL Editor.
-- Safe to re-run.

create table if not exists public.scores (
  id         bigint generated always as identity primary key,
  name       text not null check (char_length(name) between 1 and 100 and name = btrim(name)),
  name_key   text generated always as (lower(name)) stored unique, -- one row per company, case-insensitive
  score      smallint not null check (score between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Row Level Security: the public (anon) key may only READ.
-- All writes go through the Vercel API functions using the secret key.
alter table public.scores enable row level security;

drop policy if exists "Public read" on public.scores;
create policy "Public read" on public.scores for select to anon, authenticated using (true);

revoke insert, update, delete, truncate on public.scores from anon, authenticated;

-- Explicit table privileges. Newer Supabase projects do not auto-grant these on new
-- tables, which makes every query fail with "permission denied for table scores" (42501).
grant usage on schema public to anon, authenticated, service_role;
grant select on public.scores to anon, authenticated;                          -- browsers: read only
grant select, insert, update, delete on public.scores to service_role;         -- API (secret key)
grant usage, select on sequence public.scores_id_seq to service_role;          -- identity column

-- Realtime: broadcast changes so leaderboards update without refresh.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'scores'
  ) then
    alter publication supabase_realtime add table public.scores;
  end if;
end $$;
