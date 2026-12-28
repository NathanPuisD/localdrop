-- Hopdurab 5.1 : le jardin (amis, graines, grand verger de la ville).
-- À coller en entier dans Supabase > SQL Editor > New query, puis Run. Peut être relancé sans rien perdre.
-- À faire après ajout-fraicheur.sql. Résultat attendu : « Base à jour, version 5.1 ».

-- 5.1 : le jardin. Amis (code échangé), graines offertes, grand verger de la ville. On ne montre d'un ami que son prénom et son jardin.
create table if not exists vd.pals (a uuid not null references vd.users (id) on delete cascade, b uuid not null references vd.users (id) on delete cascade, off_by uuid, at bigint not null, primary key (a, b), check (a < b));
create table if not exists vd.seeds (giver uuid not null references vd.users (id) on delete cascade, taker uuid not null references vd.users (id) on delete cascade, day text not null, primary key (giver, taker, day));
create index if not exists seeds_taker on vd.seeds (taker);
alter table vd.pals enable row level security; alter table vd.seeds enable row level security;
revoke all on vd.pals, vd.seeds from public, anon, authenticated;

create or replace function vd.town(addr text) returns text language sql immutable as $$ select nullif(btrim(regexp_replace(coalesce(substring(addr from '\m\d{5}\s+(.+)$'), ''), ',.*$', '')), '') $$;

create or replace function public.vd_garden() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); v text; n int;
begin
  -- Ma ville : celle du dernier panier, sinon la plus active
  select vd.town(s.addr) into v from vd.bookings b join vd.shops s on s.id = b.shop_id where b.user_id = u.id and b.status <> 'cancelled' and vd.town(s.addr) is not null order by b.created desc limit 1;
  if v is null then select vd.town(s.addr) into v from vd.shops s where s.status = 'active' and vd.town(s.addr) is not null group by 1 order by count(*) desc, 1 limit 1; end if;
  select count(*) into n from vd.bookings b join vd.shops s on s.id = b.shop_id where b.status = 'done' and (v is null or lower(vd.town(s.addr)) = lower(v));
  return jsonb_build_object('city', jsonb_build_object('name', coalesce(v, 'Hopdurab'), 'n', n),
    'seeds', (select count(*) from vd.seeds where taker = u.id),
    'friends', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', left(split_part(btrim(x.name), ' ', 1), 20), 'j', coalesce(x.g -> 'j', '{}'::jsonb),
        'w', (select count(*) from vd.seeds z where z.taker = x.id), 'gave', exists (select 1 from vd.seeds z where z.giver = u.id and z.taker = x.id and z.day = vd.today()),
        'l', (select coalesce(jsonb_agg(q.cat order by q.created), '[]'::jsonb) from (select coalesce(o.cat, s.cat, 'fruit') cat, b.created from vd.bookings b left join vd.offers o on o.id = b.offer_id left join vd.shops s on s.id = b.shop_id where b.user_id = x.id and b.status <> 'cancelled' order by b.created desc limit 150) q)) order by p.at), '[]'::jsonb)
      from vd.pals p join vd.users x on x.id = case when p.a = u.id then p.b else p.a end where (p.a = u.id or p.b = u.id) and p.off_by is null and x.status = 'active'));
end $$;

create or replace function public.vd_pal(act text, v text) returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); x vd.users; p vd.pals;
begin
  if u.role <> 'client' or u.status <> 'active' then raise exception 'Action impossible.'; end if;
  if act = 'add' then select * into x from vd.users where code = upper(btrim(coalesce(v, ''))) and role = 'client' and status = 'active';
  else select * into x from vd.users where id::text = v; end if;
  if x.id is null then raise exception 'Code introuvable.'; end if;
  if x.id = u.id then raise exception 'C''est ton propre code.'; end if;
  select * into p from vd.pals where a = least(u.id, x.id) and b = greatest(u.id, x.id);
  if act = 'add' then
    if p.off_by = x.id then raise exception 'Code introuvable.'; end if; -- cette personne t'a retiré : on ne le dit pas
    if (select count(*) from vd.pals where (a = u.id or b = u.id) and off_by is null) >= 50 then raise exception 'Tu as déjà 50 amis.'; end if;
    insert into vd.pals values (least(u.id, x.id), greatest(u.id, x.id), null, vd.ms()) on conflict (a, b) do update set off_by = null;
  elsif p.a is null or p.off_by is not null then raise exception 'Code introuvable.';
  elsif act = 'off' then update vd.pals set off_by = u.id where a = p.a and b = p.b;
  elsif act = 'seed' then insert into vd.seeds values (u.id, x.id, vd.today()) on conflict do nothing;
  else raise exception 'Action impossible.'; end if;
  return public.vd_garden();
end $$;
revoke all on function vd.town(text) from public, anon, authenticated;
revoke all on function public.vd_garden(), public.vd_pal(text, text) from public, anon, authenticated;
grant execute on function public.vd_garden(), public.vd_pal(text, text) to authenticated;
notify pgrst, 'reload schema';
select 'Base à jour, version 5.1' as resultat;
