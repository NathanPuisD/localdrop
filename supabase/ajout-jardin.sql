-- Hopdurab 5.2 : le jardin (code ami, demandes à accepter, petits mots, banc, défi du mois, grand verger de la ville).
-- À coller en entier dans Supabase > SQL Editor > New query, puis Run. Peut être relancé sans rien perdre.
-- À faire après ajout-fraicheur.sql. Résultat attendu : « Base à jour, version 5.2 ».

-- 5.1 : le jardin. 5.2 : code ami séparé, demandes à accepter, petits mots, banc, défi du mois.
-- On ne montre d'un ami que son prénom et son jardin, et seulement après un oui.
create table if not exists vd.pals (a uuid not null references vd.users (id) on delete cascade, b uuid not null references vd.users (id) on delete cascade, off_by uuid, at bigint not null, primary key (a, b), check (a < b));
create table if not exists vd.seeds (giver uuid not null references vd.users (id) on delete cascade, taker uuid not null references vd.users (id) on delete cascade, day text not null, primary key (giver, taker, day));
create index if not exists seeds_taker on vd.seeds (taker);
alter table vd.users add column if not exists pal_code text;
create unique index if not exists users_pal_code on vd.users (pal_code);
-- ok : les deux sont d'accord ; asked_by : qui a demandé ; met : amis au moins une fois (le banc reste)
alter table vd.pals add column if not exists ok boolean not null default true;
alter table vd.pals add column if not exists asked_by uuid;
alter table vd.pals add column if not exists met boolean not null default true;
alter table vd.seeds add column if not exists msg int not null default 0;
create table if not exists vd.quests (id bigint generated always as identity primary key, month text not null, by_id uuid references vd.users (id) on delete set null, won boolean not null default false, at bigint not null);
create table if not exists vd.quest_in (quest bigint not null references vd.quests (id) on delete cascade, user_id uuid not null references vd.users (id) on delete cascade, primary key (quest, user_id));
create index if not exists quest_in_user on vd.quest_in (user_id);
alter table vd.pals enable row level security; alter table vd.seeds enable row level security; alter table vd.quests enable row level security; alter table vd.quest_in enable row level security;
revoke all on vd.pals, vd.seeds, vd.quests, vd.quest_in from public, anon, authenticated;

create or replace function vd.town(addr text) returns text language sql immutable as $$ select nullif(btrim(regexp_replace(coalesce(substring(addr from '\m\d{5}\s+(.+)$'), ''), ',.*$', '')), '') $$;
create or replace function vd.first(name text) returns text language sql immutable as $$ select left(split_part(btrim(coalesce(name, '')), ' ', 1), 20) $$;
-- 7 lettres et chiffres sans ceux qui se confondent, tirés au hasard par la base
create or replace function vd.new_pal(uid uuid) returns text language plpgsql as $$
declare c text; abc text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  loop
    select string_agg(substr(abc, 1 + get_byte(uuid_send(gen_random_uuid()), 0) % 32, 1), '') into c from generate_series(1, 7);
    begin update vd.users set pal_code = c where id = uid; return c; exception when unique_violation then null; end;
  end loop;
end $$;
-- Un message du jardin par jour au plus : le reste se lit dans le jardin
create or replace function vd.jardin_dit(uid uuid, t text) returns void language plpgsql as $$
begin
  if exists (select 1 from vd.messages where user_id = uid and at > vd.ms() - 72000000 and (txt like '% t''a offert une graine.' or txt like '% veut visiter ton jardin.' or txt like '% a accepté : vos jardins sont ouverts.')) then return; end if;
  perform vd.notify(uid, t); perform vd.bump();
end $$;

create or replace function public.vd_garden() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); v text; n int; q vd.quests; m int; k int; mo text := left(vd.today(), 7);
begin
  if u.pal_code is null and u.role = 'client' then u.pal_code := vd.new_pal(u.id); end if;
  -- Ma ville : celle du dernier panier, sinon la plus active
  select vd.town(s.addr) into v from vd.bookings b join vd.shops s on s.id = b.shop_id where b.user_id = u.id and b.status <> 'cancelled' and vd.town(s.addr) is not null order by b.created desc limit 1;
  if v is null then select vd.town(s.addr) into v from vd.shops s where s.status = 'active' and vd.town(s.addr) is not null group by 1 order by count(*) desc, 1 limit 1; end if;
  select count(*) into n from vd.bookings b join vd.shops s on s.id = b.shop_id where b.status = 'done' and (v is null or lower(vd.town(s.addr)) = lower(v));
  -- Défi du mois : 5 paniers récupérés par personne, comptés ensemble ; on ne dit jamais qui a fait combien
  select x.* into q from vd.quests x join vd.quest_in i on i.quest = x.id where i.user_id = u.id and x.month = mo limit 1;
  if q.id is not null then
    select count(*) into m from vd.quest_in where quest = q.id;
    select count(*) into k from vd.bookings b join vd.quest_in i on i.user_id = b.user_id where i.quest = q.id and b.status = 'done' and left(b.day, 7) = mo;
    if not q.won and k >= m * 5 then update vd.quests set won = true where id = q.id; q.won := true; end if;
  end if;
  return jsonb_build_object('code', u.pal_code, 'city', jsonb_build_object('name', coalesce(v, 'Hopdurab'), 'n', n),
    'seeds', (select count(*) from vd.seeds where taker = u.id),
    'bench', exists (select 1 from vd.pals where met and (a = u.id or b = u.id)),
    'mill', exists (select 1 from vd.quests x join vd.quest_in i on i.quest = x.id where i.user_id = u.id and x.won),
    'quest', case when q.id is not null then jsonb_build_object('people', m, 'goal', m * 5, 'n', least(k, m * 5), 'won', q.won) end,
    'words', (select coalesce(jsonb_agg(jsonb_build_object('name', vd.first(w.name), 'msg', w.msg) order by w.day desc), '[]'::jsonb) from (select x.name, z.msg, z.day from vd.seeds z join vd.users x on x.id = z.giver where z.taker = u.id and z.msg > 0 order by z.day desc limit 5) w),
    'asks', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', vd.first(x.name)) order by p.at), '[]'::jsonb) from vd.pals p join vd.users x on x.id = p.asked_by where (p.a = u.id or p.b = u.id) and not p.ok and p.asked_by <> u.id and p.off_by is null and x.status = 'active'),
    'sent', (select count(*) from vd.pals p where (p.a = u.id or p.b = u.id) and p.asked_by = u.id and (not p.ok or p.off_by <> u.id) and p.off_by is distinct from u.id),
    'friends', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', vd.first(x.name), 'j', coalesce(x.g -> 'j', '{}'::jsonb),
        'w', (select count(*) from vd.seeds z where z.taker = x.id), 'gave', exists (select 1 from vd.seeds z where z.giver = u.id and z.taker = x.id and z.day = vd.today()),
        'b', exists (select 1 from vd.pals y where y.met and (y.a = x.id or y.b = x.id)), 'm', exists (select 1 from vd.quests y join vd.quest_in i on i.quest = y.id where i.user_id = x.id and y.won),
        'l', (select coalesce(jsonb_agg(o1.cat order by o1.created), '[]'::jsonb) from (select coalesce(o.cat, s.cat, 'fruit') cat, b.created from vd.bookings b left join vd.offers o on o.id = b.offer_id left join vd.shops s on s.id = b.shop_id where b.user_id = x.id and b.status <> 'cancelled' order by b.created desc limit 150) o1)) order by p.at), '[]'::jsonb)
      from vd.pals p join vd.users x on x.id = case when p.a = u.id then p.b else p.a end where (p.a = u.id or p.b = u.id) and p.ok and p.off_by is null and x.status = 'active'));
end $$;

create or replace function public.vd_pal(act text, v text) returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); x vd.users; p vd.pals; w int := 0; ids uuid[]; mo text := left(vd.today(), 7); q bigint;
begin
  if u.role <> 'client' or u.status <> 'active' then raise exception 'Action impossible.'; end if;
  perform pg_advisory_xact_lock(5200);
  if act = 'code' then perform vd.new_pal(u.id); return public.vd_garden(); end if;
  if act = 'quest' then
    begin select array_agg(distinct e::uuid) into ids from unnest(string_to_array(v, ',')) e where e <> ''; exception when others then ids := null; end;
    if ids is null or cardinality(ids) > 7 then raise exception 'Choisis entre 1 et 7 amis.'; end if;
    if (select count(*) from vd.pals z where z.ok and z.off_by is null and ((z.a = u.id and z.b = any (ids)) or (z.b = u.id and z.a = any (ids)))) <> cardinality(ids) then raise exception 'Choisis entre 1 et 7 amis.'; end if;
    if exists (select 1 from vd.quests y join vd.quest_in i on i.quest = y.id where y.month = mo and i.user_id = u.id) then raise exception 'Tu as déjà un défi ce mois-ci.'; end if;
    if exists (select 1 from vd.quests y join vd.quest_in i on i.quest = y.id where y.month = mo and i.user_id = any (ids)) then raise exception 'Un de ces amis a déjà un défi ce mois-ci.'; end if;
    insert into vd.quests (month, by_id, at) values (mo, u.id, vd.ms()) returning id into q;
    insert into vd.quest_in select q, unnest(ids || u.id); return public.vd_garden();
  elsif act = 'leave' then
    delete from vd.quest_in i using vd.quests y where y.id = i.quest and i.user_id = u.id and y.month = mo and not y.won returning i.quest into q;
    if q is not null and (select count(*) from vd.quest_in where quest = q) < 2 then delete from vd.quests where id = q; end if;
    return public.vd_garden();
  end if;
  if act = 'seed' then w := case when split_part(v, ':', 2) ~ '^[0-5]$' then split_part(v, ':', 2)::int else 0 end; v := split_part(v, ':', 1); end if;
  if act = 'add' then select * into x from vd.users where pal_code = upper(btrim(coalesce(v, ''))) and role = 'client' and status = 'active';
  else select * into x from vd.users where id::text = v; end if;
  if x.id is null then raise exception 'Code introuvable.'; end if;
  if x.id = u.id then raise exception 'C''est ton propre code.'; end if;
  select * into p from vd.pals where a = least(u.id, x.id) and b = greatest(u.id, x.id);
  if act = 'add' then
    if p.a is null then
      if (select count(*) from vd.pals where asked_by = u.id and at > vd.ms() - 86400000) >= 20 then raise exception 'Trop de demandes aujourd''hui. Réessaie demain.'; end if;
      if (select count(*) from vd.pals where (a = u.id or b = u.id) and ok and off_by is null) >= 50 then raise exception 'Tu as déjà 50 amis.'; end if;
      insert into vd.pals (a, b, off_by, at, ok, asked_by, met) values (least(u.id, x.id), greatest(u.id, x.id), null, vd.ms(), false, u.id, false);
      perform vd.jardin_dit(x.id, vd.first(u.name) || ' veut visiter ton jardin.');
    elsif p.ok and p.off_by is null then null; -- déjà amis
    elsif not p.ok and p.off_by is null and p.asked_by = x.id then act := 'yes'; -- chacun a demandé l'autre
    elsif p.off_by = x.id then update vd.pals set asked_by = u.id where a = p.a and b = p.b; -- l'autre a dit non ou l'a retiré : on ne le dit pas
    elsif p.off_by = u.id then update vd.pals set ok = false, off_by = null, asked_by = u.id, at = vd.ms() where a = p.a and b = p.b; perform vd.jardin_dit(x.id, vd.first(u.name) || ' veut visiter ton jardin.');
    end if;
    if act = 'add' then return public.vd_garden(); end if;
  end if;
  if act in ('yes', 'no') then
    if p.a is null or p.ok or p.off_by is not null or p.asked_by = u.id then raise exception 'Cette demande n''existe plus.'; end if;
    if act = 'no' then update vd.pals set off_by = u.id where a = p.a and b = p.b;
    else update vd.pals set ok = true, met = true, at = vd.ms() where a = p.a and b = p.b; perform vd.jardin_dit(x.id, vd.first(u.name) || ' a accepté : vos jardins sont ouverts.'); end if;
  elsif p.a is null or not p.ok or p.off_by is not null then raise exception 'Vous n''êtes plus amis.';
  elsif act = 'off' then update vd.pals set off_by = u.id where a = p.a and b = p.b;
  elsif act = 'seed' then
    insert into vd.seeds (giver, taker, day, msg) values (u.id, x.id, vd.today(), w) on conflict do nothing;
    if found then perform vd.jardin_dit(x.id, vd.first(u.name) || ' t''a offert une graine.'); end if;
  else raise exception 'Action impossible.'; end if;
  return public.vd_garden();
end $$;
revoke all on function vd.town(text), vd.first(text), vd.new_pal(uuid), vd.jardin_dit(uuid, text) from public, anon, authenticated;
revoke all on function public.vd_garden(), public.vd_pal(text, text) from public, anon, authenticated;
grant execute on function public.vd_garden(), public.vd_pal(text, text) to authenticated;

-- Les alertes du jardin se coupent à part
create or replace function vd.may_push(u vd.users, t text) returns boolean language plpgsql stable as $$
declare k text; a text := split_part(coalesce(u.g ->> 'q', ''), '-', 1); b text := split_part(coalesce(u.g ->> 'q', ''), '-', 2); h text := vd.hm();
begin
  k := case when t like 'À retirer avant %' then 'r' when t like '% vient de publier : %' or t like '% te dit : %' then 'a' when t like 'Hopdurab : %' then 'h' when t like 'Il te reste quelque chose%' then 'v'
    when t like '% a annulé ta réservation%' or t like '% a rétabli ta réservation%' or t like '%remboursé%' then 'c'
    when t like '% t''a offert une graine.' or t like '% veut visiter ton jardin.' or t like '% a accepté : vos jardins sont ouverts.' then 'j' else '' end;
  if k <> '' and jsonb_typeof(u.g -> 'no') = 'array' and (u.g -> 'no') ? k then return false; end if;
  if k = 'r' or not vd.is_hm(a) or not vd.is_hm(b) or a = b then return true; end if;
  return not case when a < b then h >= a and h < b else h >= a or h < b end;
end $$;
revoke all on function vd.may_push(vd.users, text) from public, anon, authenticated;
notify pgrst, 'reload schema';
select 'Base à jour, version 5.2' as resultat;
