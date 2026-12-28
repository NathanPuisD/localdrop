-- Hopdurab 6.0 : la base garde la preuve que chacun a accepté les conditions, à la création de son compte.
-- À coller en entier dans Supabase > SQL Editor > New query, puis Run. Peut être relancé sans rien perdre.

-- 6.0 : la preuve que chacun a accepté les conditions, une seule fois, à la création du compte. La base écrit elle-même la date et l'heure.
create table if not exists vd.accords (
  user_id uuid not null references vd.users (id) on delete cascade, version text not null check (version ~ '^\d{4}-\d\d-\d\d$'),
  role text not null, at timestamptz not null default now(), primary key (user_id, version)
);
alter table vd.accords enable row level security;
revoke all on vd.accords from public, anon, authenticated;
create or replace function vd.accord_new() returns trigger language plpgsql security definer set search_path = vd, pg_temp as $$
declare c text;
begin
  select raw_user_meta_data ->> 'charte' into c from auth.users where id = new.id;
  if c ~ '^\d{4}-\d\d-\d\d$' then insert into vd.accords (user_id, version, role, at) values (new.id, c, new.role, to_timestamp(new.created / 1000.0)) on conflict do nothing; end if;
  return new;
end $$;
drop trigger if exists accord_new on vd.users;
create trigger accord_new after insert on vd.users for each row execute function vd.accord_new();
-- Comptes créés avec la nouvelle page avant cette mise à jour
insert into vd.accords (user_id, version, role, at) select u.id, a.raw_user_meta_data ->> 'charte', u.role, to_timestamp(u.created / 1000.0) from vd.users u join auth.users a on a.id = u.id
  where a.raw_user_meta_data ->> 'charte' ~ '^\d{4}-\d\d-\d\d$' on conflict do nothing;
-- Ma preuve, ou celle d'un compte si je suis dans l'équipe
create or replace function public.vd_accord(who uuid default null) returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); w uuid := coalesce(who, u.id);
begin
  if w <> u.id and not vd.can(u, 'read') then raise exception 'Réservé à l''équipe.'; end if;
  return (select jsonb_build_object('version', version, 'at', at, 'role', role) from vd.accords where user_id = w order by at desc limit 1);
end $$;
revoke all on function vd.accord_new(), public.vd_accord(uuid) from public, anon, authenticated;
grant execute on function public.vd_accord(uuid) to authenticated;

-- La sauvegarde garde aussi ces preuves
create or replace function vd.save_all() returns jsonb language plpgsql as $$
declare r jsonb := '{}'; t text; l jsonb;
begin
  foreach t in array array['settings', 'users', 'accords', 'shops', 'offers', 'bookings', 'reviews', 'issues', 'scheds', 'staff', 'losses', 'gifts', 'abos', 'waits', 'messages', 'log'] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(ligne)), ''[]''::jsonb) from vd.%I ligne', t) into l; r := r || jsonb_build_object(t, l);
  end loop;
  return jsonb_build_object('hopdurab', 5, 'at', vd.ms(), 'tables', r);
end $$;
-- Remet ce qui manque, sans toucher à ce qui existe. À lancer dans SQL Editor : voir supabase/restaurer.sql
-- Une personne qui a recréé son compte avec le même e-mail retrouve ses données. Sans compte, ses ventes reviennent sans son nom.
create or replace function vd.restore(j jsonb) returns text language plpgsql as $$
declare x record; t text; l jsonb; n int; tot int := 0; txt text; ids text[];
begin
  if j ->> 'hopdurab' is null or jsonb_typeof(j -> 'tables') <> 'object' then return 'Ce fichier n''est pas une sauvegarde Hopdurab.'; end if;
  txt := (j -> 'tables')::text;
  for x in select o.v ->> 'id' old, a.id::text neu from jsonb_array_elements(j -> 'tables' -> 'users') o(v) join auth.users a on lower(a.email) = lower(o.v ->> 'email') where not exists (select 1 from auth.users z where z.id::text = o.v ->> 'id') loop
    delete from vd.users where id::text = x.neu; txt := replace(txt, x.old, x.neu);
  end loop;
  j := txt::jsonb; select coalesce(array_agg(id::text), '{}') into ids from auth.users;
  foreach t in array array['bookings', 'shops', 'messages'] loop execute format('alter table vd.%I disable trigger user', t); end loop; -- aucun e-mail pendant la remise en place
  foreach t in array array['users', 'accords', 'shops', 'offers', 'bookings', 'reviews', 'issues', 'scheds', 'staff', 'losses', 'gifts', 'abos', 'waits', 'messages', 'log'] loop
    select coalesce(jsonb_agg(case
        when t = 'users' and not coalesce(v ->> 'ref_by' = any (ids), false) then v || '{"ref_by":null}'
        when t = 'shops' and not coalesce(v ->> 'owner' = any (ids), false) then v || '{"owner":null}'
        when t in ('bookings', 'reviews', 'issues') and not coalesce(v ->> 'user_id' = any (ids), false) then v || '{"user_id":null}' else v end), '[]'::jsonb) into l
      from jsonb_array_elements(coalesce(j -> t, '[]'::jsonb)) v
      where case when t = 'users' then v ->> 'id' = any (ids) when t in ('accords', 'staff', 'gifts', 'abos', 'waits', 'messages') then v ->> 'user_id' = any (ids) else true end;
    if t = 'log' then l := (select coalesce(jsonb_agg(v), '[]'::jsonb) from jsonb_array_elements(l) v where not exists (select 1 from vd.log g where g.at = (v ->> 'at')::bigint and g.what = v ->> 'what')); end if;
    execute format('insert into vd.%I overriding system value select * from jsonb_populate_recordset(null::vd.%I, $1) on conflict do nothing', t, t) using l;
    get diagnostics n = row_count; tot := tot + n;
  end loop;
  foreach t in array array['bookings', 'shops', 'messages'] loop execute format('alter table vd.%I enable trigger user', t); end loop;
  foreach t in array array['messages', 'log', 'gifts'] loop execute format('select setval(pg_get_serial_sequence(''vd.%I'', ''id''), greatest(1, (select coalesce(max(id), 0) from vd.%I)))', t, t); end loop;
  perform vd.bump();
  return tot || ' lignes remises en place.';
end $$;


revoke all on function vd.save_all(), vd.restore(jsonb) from public, anon, authenticated;
notify pgrst, 'reload schema';
select 'Base à jour, version 6.0' as resultat;
