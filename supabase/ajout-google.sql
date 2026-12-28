-- Hopdurab 5.9 : l'administration demande toujours le mot de passe Hopdurab, même après une connexion Google.
-- À coller en entier dans Supabase > SQL Editor > New query, puis Run. Peut être relancé.

create or replace function vd.sure() returns boolean language sql stable security definer set search_path = vd, pg_temp as $$
  select coalesce(auth.jwt() ->> 'session_id', '') = '' or (
    -- 5.9 : une connexion Google ne suffit pas, il faut le mot de passe Hopdurab
    (auth.jwt() -> 'amr' is null or auth.jwt() -> 'amr' @> '[{"method":"password"}]' or auth.jwt() -> 'amr' @> '["password"]')
    and exists (select 1 from auth.sessions s where s.id::text = auth.jwt() ->> 'session_id' and s.created_at > now() - interval '2 hours')) $$;
revoke all on function vd.sure() from public, anon, authenticated;
select 'Base à jour, version 5.9' as resultat;
