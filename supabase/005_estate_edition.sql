-- Lux Estate: Stadt-Edition pro Raum (Standard: Lux Classic). Vor dem Deployen der Edge Function ausführen.
alter table public.estate_games add column if not exists edition text not null default 'lux';
