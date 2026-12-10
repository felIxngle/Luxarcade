-- lux.arcade: User-Tags + Admin-Dashboard (NICHT automatisch angewendet – erst nach Durchsicht im Supabase-SQL-Editor ausführen).
-- Additiv: ändert weder scores/leaderboard noch bestehende Funktionen. Rückbau siehe ganz unten.

create table if not exists public.tag_defs (
  tag   text primary key check (tag ~ '^[a-z0-9_]{2,20}$'),
  label text not null check (char_length(label) between 1 and 24),
  color text not null default '#d4af37' check (color ~ '^#[0-9a-fA-F]{6}$'),
  auto  boolean not null default false,
  sort  int not null default 100
);
create table if not exists public.user_tags (
  user_id    uuid not null references auth.users(id) on delete cascade,
  tag        text not null references public.tag_defs(tag) on delete cascade,
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, tag)
);
alter table public.tag_defs  enable row level security;
alter table public.user_tags enable row level security;
-- Lesen der Tag-Definitionen ist öffentlich; user_tags nur über Funktionen (keine Policies = kein Direktzugriff).
drop policy if exists tag_defs_select_all on public.tag_defs;
create policy tag_defs_select_all on public.tag_defs for select using (true);

insert into public.tag_defs(tag,label,color,auto,sort) values
 ('admin','Admin','#ff6b6b',false,1),
 ('mod','Mod','#7cc4ff',false,2),
 ('vip','VIP','#f6e3a1',false,3),
 ('creator','Creator','#c77dff',false,4),
 ('tester','Beta-Tester','#5fe3a1',false,5),
 ('champion','Rekordhalter','#d4af37',true,6)
on conflict (tag) do nothing;

-- Admin-Prüfung (serverseitig – das ist die eigentliche Zugriffskontrolle für das Dashboard)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_tags where user_id = auth.uid() and tag = 'admin');
$$;

-- Tags für bis zu 100 Nutzer: manuelle Tags + automatischer „Rekordhalter“ (Platz 1 in mindestens einem Spiel)
create or replace function public.tags_for(p_ids uuid[])
returns table(user_id uuid, tag text, label text, color text)
language sql stable security definer set search_path = '' as $$
  with ids as (select unnest(p_ids[1:100]) as id),
  manual as (
    select ut.user_id, ut.tag from public.user_tags ut join ids on ids.id = ut.user_id
  ),
  champs as (
    select distinct l.user_id, 'champion'::text as tag
    from public.leaderboard l join ids on ids.id = l.user_id
    where l.score = (select max(x.score) from public.leaderboard x where x.game = l.game)
  )
  select a.user_id, a.tag, d.label, d.color
  from (select * from manual union select * from champs) a
  join public.tag_defs d on d.tag = a.tag
  order by a.user_id, d.sort;
$$;

-- Öffentliche Einstellungen (Werbung) – nur freigegebene Schlüssel, keine Geheimnisse
create or replace function public.public_settings() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'ads_enabled',      coalesce((select value from public.app_settings where key='ads_enabled') <> 'false', true),
    'ads_provider',     coalesce((select value from public.app_settings where key='ads_provider'), 'placeholder'),
    'ads_duration',     (select nullif(value,'')::int from public.app_settings where key='ads_duration'),
    'ads_skip',         (select nullif(value,'')::int from public.app_settings where key='ads_skip'),
    'ads_gap',          (select nullif(value,'')::int from public.app_settings where key='ads_gap'),
    'ads_publisher_id', (select value from public.app_settings where key='ads_publisher_id'),
    'ads_tag_url',      (select value from public.app_settings where key='ads_tag_url')
  );
$$;

-- Hilfsfunktion: Anzeigename eines Nutzers (wie in submit_score)
create or replace function public.display_of(p_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select public.clean_name(raw_app_meta_data ->> 'username') from auth.users where id = p_id;
$$;

-- ===== Admin-RPCs (alle prüfen is_admin()) =====
create or replace function public.admin_stats() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return json_build_object(
    'users',     (select count(*) from auth.users),
    'signups7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'scores',    (select count(*) from public.scores),
    'pro',       (select count(*) from public.pro_members where until > now()),
    'waitlist',  (select count(*) from public.pro_waitlist),
    'per_game',  coalesce((select json_agg(x order by x.n desc) from (select game, count(*) n from public.scores group by game) x), '[]'::json),
    'recent',    coalesce((select json_agg(r) from (select s.id, s.game, s.score, s.display_name, s.created_at from public.scores s order by s.created_at desc limit 15) r), '[]'::json)
  );
end $$;

create or replace function public.admin_users(p_q text default '', p_limit int default 50)
returns table(id uuid, name text, created_at timestamptz, pro_until timestamptz, scores bigint, tags text[])
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
    select u.id, public.clean_name(u.raw_app_meta_data ->> 'username'), u.created_at,
           (select pm.until from public.pro_members pm where pm.user_id = u.id and pm.until > now()),
           (select count(*) from public.scores s where s.user_id = u.id),
           coalesce((select array_agg(ut.tag order by ut.tag) from public.user_tags ut where ut.user_id = u.id), '{}')
    from auth.users u
    where coalesce(p_q,'') = '' or lower(u.raw_app_meta_data ->> 'username') like '%' || lower(replace(replace(p_q,'%',''),'_','')) || '%'
    order by u.created_at desc
    limit least(greatest(p_limit,1), 200);
end $$;

create or replace function public.admin_set_tag(p_user uuid, p_tag text, p_on boolean) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not exists (select 1 from public.tag_defs where tag = p_tag and not auto) then return 'unknown_tag'; end if;
  -- Schutz: letzten Admin nicht entfernen
  if p_tag = 'admin' and not p_on and (select count(*) from public.user_tags where tag = 'admin') <= 1 then return 'last_admin'; end if;
  if p_on then
    insert into public.user_tags(user_id, tag, granted_by) values (p_user, p_tag, auth.uid()) on conflict do nothing;
  else
    delete from public.user_tags where user_id = p_user and tag = p_tag;
  end if;
  return 'ok';
end $$;

create or replace function public.admin_pro(p_user uuid, p_days int) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_days is null or p_days <= 0 then delete from public.pro_members where user_id = p_user; return 'revoked'; end if;
  if p_days > 36500 then p_days := 36500; end if;
  insert into public.pro_members(user_id, until) values (p_user, now() + make_interval(days => p_days))
    on conflict (user_id) do update set until = greatest(public.pro_members.until, now()) + make_interval(days => p_days);
  return 'granted';
end $$;

create or replace function public.admin_delete_score(p_id bigint) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from public.scores where id = p_id; return 'ok';
end $$;

create or replace function public.admin_get_settings() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return (select coalesce(json_object_agg(key, value), '{}'::json) from public.app_settings
          where key in ('discord_invite','ads_enabled','ads_provider','ads_duration','ads_skip','ads_gap','ads_publisher_id','ads_tag_url'));
end $$;

create or replace function public.admin_set_setting(p_key text, p_value text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_key not in ('discord_invite','ads_enabled','ads_provider','ads_duration','ads_skip','ads_gap','ads_publisher_id','ads_tag_url') then return 'unknown_key'; end if;
  if p_key = 'ads_provider' and p_value not in ('placeholder','ima','adsense') then return 'invalid'; end if;
  if p_key = 'ads_enabled' and p_value not in ('true','false') then return 'invalid'; end if;
  if p_key in ('ads_duration','ads_skip','ads_gap') and (p_value !~ '^[0-9]{1,4}$') then return 'invalid'; end if;
  if p_key = 'ads_tag_url' and p_value <> '' and p_value !~ '^https://' then return 'invalid'; end if;
  if p_key = 'discord_invite' and p_value <> '' and p_value !~ '^https://(discord\.gg|discord\.com/invite)/[A-Za-z0-9-]+$' then return 'invalid'; end if;
  insert into public.app_settings(key, value) values (p_key, left(p_value, 2000)) on conflict (key) do update set value = excluded.value;
  return 'ok';
end $$;

-- Rechte: nur angemeldete Nutzer dürfen Funktionen aufrufen; Admin-Funktionen prüfen zusätzlich is_admin().
revoke all on function public.is_admin(), public.tags_for(uuid[]), public.public_settings(), public.display_of(uuid),
  public.admin_stats(), public.admin_users(text,int), public.admin_set_tag(uuid,text,boolean), public.admin_pro(uuid,int),
  public.admin_delete_score(bigint), public.admin_get_settings(), public.admin_set_setting(text,text) from public, anon, authenticated;
grant execute on function public.tags_for(uuid[]), public.public_settings() to anon, authenticated;
grant execute on function public.is_admin(), public.admin_stats(), public.admin_users(text,int), public.admin_set_tag(uuid,text,boolean),
  public.admin_pro(uuid,int), public.admin_delete_score(bigint), public.admin_get_settings(), public.admin_set_setting(text,text) to authenticated;

-- ERSTEN ADMIN SETZEN (einmalig, im SQL-Editor; DEIN_BENUTZERNAME ersetzen):
-- insert into public.user_tags(user_id, tag)
--   select id, 'admin' from auth.users where lower(raw_app_meta_data ->> 'username') = lower('DEIN_BENUTZERNAME');

-- RÜCKBAU:
-- drop function if exists public.admin_set_setting(text,text), public.admin_get_settings(), public.admin_delete_score(bigint), public.admin_pro(uuid,int),
--   public.admin_set_tag(uuid,text,boolean), public.admin_users(text,int), public.admin_stats(), public.display_of(uuid), public.public_settings(),
--   public.tags_for(uuid[]), public.is_admin();
-- drop table if exists public.user_tags, public.tag_defs;
