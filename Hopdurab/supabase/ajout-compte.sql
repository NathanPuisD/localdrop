-- Hopdurab 4.4 : à coller une fois dans Supabase (SQL Editor, puis Run), si la base est déjà installée.
-- Paramètres du site : choix des notifications, heures calmes, appareils connectés, changement d'e-mail.
-- Ne supprime aucune donnée. Peut être relancé.

-- 4.4 : choix de chaque personne, rangés dans users.g. « no » : sortes de notifications coupées. « q » : heures calmes, comme 22:00-08:00.
-- r rappel de retrait, a nouveaux paniers, c changements sur une réservation, h messages de l'équipe. Le message reste toujours lisible sur le site.
create or replace function vd.may_push(u vd.users, t text) returns boolean language plpgsql stable as $$
declare k text; a text := split_part(coalesce(u.g ->> 'q', ''), '-', 1); b text := split_part(coalesce(u.g ->> 'q', ''), '-', 2); h text := vd.hm();
begin
  k := case when t like 'À retirer avant %' then 'r' when t like '% vient de publier : %' then 'a' when t like 'Hopdurab : %' then 'h'
    when t like '% a annulé ta réservation%' or t like '% a rétabli ta réservation%' or t like '%remboursé%' then 'c' else '' end;
  if k <> '' and jsonb_typeof(u.g -> 'no') = 'array' and (u.g -> 'no') ? k then return false; end if;
  if k = 'r' or not vd.is_hm(a) or not vd.is_hm(b) or a = b then return true; end if;
  return not case when a < b then h >= a and h < b else h >= a or h < b end;
end $$;
create or replace function public.vd_push_take() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare r jsonb;
begin
  with m as (
    update vd.messages x set pushed = true where x.id in (select y.id from vd.messages y where not y.pushed and y.at > vd.ms() - 900000 order by y.id limit 300 for update skip locked)
    returning x.id, x.user_id, x.txt, x.read)
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'txt', m.txt, 'endpoint', q.endpoint, 'p256dh', q.p256dh, 'auth', q.auth, 'page', q.page)), '[]'::jsonb) into r
  from m join vd.subs q on q.user_id = m.user_id join vd.users w on w.id = m.user_id and w.status = 'active' where not m.read and vd.may_push(w, m.txt);
  return r;
end $$;

create or replace function vd.me() returns vd.users language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users; a record; c text; m text;
begin
  if auth.uid() is null then raise exception 'Connecte-toi pour continuer.'; end if;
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
  perform vd.bump();
  return u;
end $$;

-- 4.4 : les appareils connectés de la personne elle-même, sans adresse IP
create or replace function public.vd_sessions() returns jsonb language plpgsql stable security definer set search_path = vd, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Connecte-toi pour continuer.'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('ua', left(coalesce(s.user_agent, ''), 300), 'here', s.id::text = coalesce(auth.jwt() ->> 'session_id', ''),
      'seen', (extract(epoch from greatest(s.created_at, s.updated_at, s.refreshed_at at time zone 'utc')) * 1000)::bigint)), '[]'::jsonb)
    from auth.sessions s where s.user_id = auth.uid() and (s.not_after is null or s.not_after > now()));
end $$;

-- ---------- Droits ----------
revoke all on function vd.may_push(vd.users, text), vd.me() from public, anon, authenticated;
revoke all on function public.vd_push_take() from public, anon, authenticated;
grant execute on function public.vd_push_take() to service_role;
revoke all on function public.vd_sessions() from public, anon, authenticated;
grant execute on function public.vd_sessions() to authenticated;
notify pgrst, 'reload schema';

select case when has_function_privilege('authenticated', 'public.vd_sessions()', 'execute') and not has_function_privilege('anon', 'public.vd_sessions()', 'execute')
  and pg_get_functiondef('public.vd_push_take()'::regprocedure) like '%may_push%' then 'Base à jour, version 4.4' else 'Il manque quelque chose' end as resultat;
