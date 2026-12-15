-- Lux Estate: Online-Spiele. Schreiben darf nur die Edge Function "estate" (Service-Rolle).
-- Mitspieler dürfen ihr eigenes Spiel lesen (für Realtime-Benachrichtigungen), sonst niemand.
create table if not exists public.estate_games (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  host uuid not null references auth.users(id) on delete cascade,
  status text not null default 'lobby' check (status in ('lobby', 'play', 'done')),
  members uuid[] not null default '{}',
  seats jsonb not null default '[]'::jsonb,
  rounds int not null default 20 check (rounds between 0 and 60),
  state jsonb,
  ver int not null default 0,
  turn_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists estate_games_members on public.estate_games using gin (members);
create index if not exists estate_games_host on public.estate_games (host, status);
create index if not exists estate_games_updated on public.estate_games (updated_at);

alter table public.estate_games enable row level security;
drop policy if exists estate_members_read on public.estate_games;
create policy estate_members_read on public.estate_games for select to authenticated using ((select auth.uid()) = any (members));
revoke all on public.estate_games from anon, authenticated;
grant select on public.estate_games to authenticated;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'estate_games') then
    alter publication supabase_realtime add table public.estate_games;
  end if;
end $$;
