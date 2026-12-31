-- Hopdurab 0.9.3 : déconnecter un appareil au choix. À coller après la 0.9. Ne supprime aucune donnée. Peut être relancé.

create or replace function vd.me() returns vd.users language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users; a record; c text; m text;
begin
  if auth.uid() is null then raise exception 'Connecte-toi pour continuer.'; end if;
  -- 0.9.3 : un appareil déconnecté à distance s'arrête tout de suite, sans attendre la fin de son jeton
  if auth.jwt() ->> 'session_id' ~ '^[0-9a-f-]{36}$' and not exists (select 1 from auth.sessions s where s.id = (auth.jwt() ->> 'session_id')::uuid) then raise exception 'Cet appareil a été déconnecté.' using errcode = 'PT401'; end if;
  select * into u from vd.users where id = auth.uid();
  if found then
    -- 4.4 : adresse e-mail changée et confirmée
    select email into m from auth.users where id = u.id;
    if coalesce(m, '') <> '' and m <> u.email then update vd.users set email = m where id = u.id returning * into u; perform vd.bump(); end if;
    return u;
  end if;
  select id, email, raw_user_meta_data m into a from auth.users where id = auth.uid();
  if not found then raise exception 'Connecte-toi pour continuer.'; end if;
  loop c := vd.newcode(7); exit when not exists (select 1 from vd.users where code = c); end loop;
  insert into vd.users (id, role, name, email, created, code)
  values (a.id, case when a.m ->> 'role' = 'merchant' then 'merchant' else 'client' end,
    coalesce(nullif(left(btrim(coalesce(a.m ->> 'name', '')), 40), ''), 'Toi'), coalesce(a.email, ''), vd.ms(), c)
  on conflict (id) do nothing;
  select * into u from vd.users where id = auth.uid();
  perform vd.say(u, 'Nouveau compte ' || case when u.role = 'merchant' then 'commerçant' else 'client' end, u.id::text);
  -- 5.0 : beaucoup d'inscriptions d'un coup, on prévient les propriétaires
  if (select count(*) from vd.users where created > vd.ms() - 3600000) = 40 then
    perform vd.notify(o.id, 'Hopdurab : 40 comptes créés en une heure. Vérifie que ce ne sont pas des robots.') from vd.users o where o.team = 'owner';
  end if;
  perform vd.bump();
  return u;
end $$;

create or replace function public.vd_sessions() returns jsonb language plpgsql stable security definer set search_path = vd, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Connecte-toi pour continuer.'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'ua', left(coalesce(s.user_agent, ''), 300), 'here', s.id::text = coalesce(auth.jwt() ->> 'session_id', ''),
      'seen', (extract(epoch from greatest(s.created_at, s.updated_at, s.refreshed_at at time zone 'utc')) * 1000)::bigint)), '[]'::jsonb)
    from auth.sessions s where s.user_id = auth.uid() and (s.not_after is null or s.not_after > now()));
end $$;
revoke all on function public.vd_sessions() from public, anon, authenticated;
grant execute on function public.vd_sessions() to authenticated;
-- 0.9.3 : fermer un seul appareil, choisi dans la liste. Chacun ne peut fermer que les siens.
create or replace function public.vd_session_out(p_id uuid) returns boolean language plpgsql security definer set search_path = vd, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Connecte-toi pour continuer.'; end if;
  delete from auth.sessions where id = p_id and user_id = auth.uid();
  return found;
end $$;
revoke all on function public.vd_session_out(uuid) from public, anon, authenticated;
grant execute on function public.vd_session_out(uuid) to authenticated;

select case when has_function_privilege('authenticated', 'public.vd_session_out(uuid)', 'execute') and not has_function_privilege('anon', 'public.vd_session_out(uuid)', 'execute') then 'OK, la 0.9.3 est en place' else 'À revoir' end as resultat;
