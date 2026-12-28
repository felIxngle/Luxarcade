-- Benutzername für Konten aus Google-/Apple-Anmeldung. Reine Ergänzung, mehrfach ausführbar.
create or replace function public.username_taken(p_name text) returns boolean
language sql security definer set search_path = '' stable as $$
  select exists (select 1 from auth.users where lower(raw_app_meta_data ->> 'username') = lower(p_name) or lower(email) = lower(p_name) || '@spieler.arcade.invalid');
$$;
create or replace function public.claim_username(p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); have text;
begin
  if uid is null then return 'login'; end if;
  if p_name is null or p_name !~ '^[A-Za-z0-9_.-]{3,20}$' then return 'invalid'; end if;
  if lower(p_name) ~ '(admin|arcade|support|moderator|system|spieler|root)' then return 'reserved'; end if;
  perform pg_advisory_xact_lock(hashtext(lower(p_name)));
  select raw_app_meta_data ->> 'username' into have from auth.users where id = uid;
  if have is not null and have <> '' then return 'have'; end if;
  if public.username_taken(p_name) then return 'taken'; end if;
  update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('username', p_name) where id = uid;
  return 'ok';
end $$;
revoke all on function public.username_taken(text) from public, anon, authenticated;
grant execute on function public.username_taken(text) to service_role;
revoke all on function public.claim_username(text) from public, anon;
grant execute on function public.claim_username(text) to authenticated;
