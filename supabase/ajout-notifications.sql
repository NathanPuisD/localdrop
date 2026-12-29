-- Hopdurab 6.6 : à coller une fois dans Supabase (SQL Editor, puis Run). Ne supprime aucune donnée. Peut être relancé.

-- 6.6 : combien de personnes ont accepté les notifications, pour l'administration. Des nombres seulement, jamais de noms.
create or replace function public.vd_reach() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me();
begin
  if not vd.can(u, 'message') then raise exception 'Ton rôle ne permet pas cette action.'; end if;
  return (select jsonb_build_object('client', count(*) filter (where x.role = 'client'), 'merchant', count(*) filter (where x.role = 'merchant'), 'ready', exists (select 1 from vd.vapid))
    from vd.users x where x.status = 'active' and exists (select 1 from vd.subs q where q.user_id = x.id) and not coalesce(jsonb_typeof(x.g -> 'no') = 'array' and (x.g -> 'no') ? 'h', false));
end $$;
revoke all on function public.vd_reach() from public, anon, authenticated;
grant execute on function public.vd_reach() to authenticated;
notify pgrst, 'reload schema';
select 'Base à jour, version 6.6' as resultat;
