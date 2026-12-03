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
