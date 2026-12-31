-- Hopdurab 3.0 : la base commune (Supabase / Postgres)
-- À coller en entier dans Supabase > SQL Editor > New query, puis Run. Peut être relancé sans perdre de données.
--
-- Principe de sécurité : les tables sont dans le schéma privé « vd », invisible depuis internet.
-- L'app ne peut appeler que 5 fonctions : vd_rev, vd_pull, vd_push, vd_photos, vd_delete_me.
-- C'est la base qui recalcule les prix, le stock, les droits et les étapes d'une réservation, jamais le téléphone.
-- Le paiement reste simulé : aucune donnée bancaire n'est stockée (seulement les 4 derniers caractères de l'IBAN).

create schema if not exists vd;
revoke all on schema vd from public;

-- ---------- Tables ----------
create table if not exists vd.settings (
  id int primary key default 1 check (id = 1),
  commission numeric not null default 0.20,
  boost_price numeric not null default 4.99,
  max_boost int not null default 3,
  tz text not null default 'Europe/Paris',
  cleaned text not null default ''
);
insert into vd.settings (id) values (1) on conflict do nothing;

create table if not exists vd.rev (id int primary key default 1 check (id = 1), n bigint not null default 1);
insert into vd.rev (id) values (1) on conflict do nothing;

create table if not exists vd.users (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'client' check (role in ('client', 'merchant', 'admin')),
  team text check (team in ('owner', 'manager', 'support', 'reader')),
  name text not null default '',
  email text not null default '',
  status text not null default 'active' check (status in ('active', 'suspended')),
  quarter text not null default '',
  diets jsonb not null default '[]',
  favs jsonb not null default '[]',
  alerts jsonb not null default '[]',
  goal int not null default 4,
  g jsonb not null default '{}',
  credit int not null default 0,
  code text unique,
  ref_by uuid references vd.users (id) on delete set null,
  created bigint not null,
  seen bigint
);

create table if not exists vd.shops (
  id text primary key,
  owner uuid references vd.users (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'active', 'refused', 'suspended')),
  name text not null, cat text not null, addr text not null,
  lat double precision, lng double precision,
  hours jsonb, win int, note text not null default '',
  vac jsonb, close1 text,
  boost boolean not null default false, boost_until bigint,
  siret text not null default '', iban_end text not null default '',
  created bigint not null
);
create index if not exists shops_owner on vd.shops (owner);

create table if not exists vd.photos (
  id text primary key, shop_id text, user_id uuid, kind text not null check (kind in ('offer', 'issue')),
  data text not null, at bigint not null
);

create table if not exists vd.offers (
  id text primary key,
  shop_id text not null references vd.shops (id) on delete cascade,
  cat text not null, title text not null, descr text not null default '',
  old numeric not null, price numeric not null, qty int not null check (qty between 0 and 999), qty0 int not null,
  day text not null, t_from text not null, t_to text not null,
  tags jsonb not null default '[]', allerg jsonb not null default '[]', photo text,
  gone boolean not null default false, created bigint not null
);
create index if not exists offers_day on vd.offers (day);
create index if not exists offers_shop on vd.offers (shop_id, day);

create table if not exists vd.waits (
  offer_id text references vd.offers (id) on delete cascade, user_id uuid references vd.users (id) on delete cascade,
  primary key (offer_id, user_id)
);

create table if not exists vd.bookings (
  id text primary key,
  user_id uuid references vd.users (id) on delete set null,
  shop_id text not null references vd.shops (id) on delete cascade,
  offer_id text not null, title text not null,
  price numeric not null, old numeric not null, qty int not null check (qty > 0),
  code text not null, grp text, day text not null, t_from text not null, t_to text not null,
  status text not null default 'pending' check (status in ('pending', 'done', 'cancelled', 'noshow')),
  cancelled_by text, cancelled_at bigint,
  pay text not null default 'authorized' check (pay in ('authorized', 'captured', 'released', 'refunded')),
  method text not null default 'card', amount numeric not null, com numeric not null,
  coming bigint, created bigint not null, done_at bigint, captured_at bigint, refunded_at bigint
);
create index if not exists bookings_user on vd.bookings (user_id);
create index if not exists bookings_shop on vd.bookings (shop_id, day);

create table if not exists vd.reviews (
  id text primary key,
  shop_id text not null references vd.shops (id) on delete cascade,
  user_id uuid references vd.users (id) on delete set null,
  res_id text not null unique, stars int not null check (stars between 1 and 5),
  tags jsonb not null default '[]', txt text not null default '', name text not null default 'Client',
  reply text, reply_at bigint, reported boolean not null default false, kept boolean not null default false,
  hidden boolean not null default false, at bigint not null
);

create table if not exists vd.issues (
  id text primary key, res_id text not null unique references vd.bookings (id) on delete cascade,
  shop_id text not null, user_id uuid references vd.users (id) on delete set null,
  reason text not null, txt text not null default '', photo text,
  status text not null default 'open' check (status in ('open', 'refunded', 'refused')),
  answer text not null default '', closed_by text, closed_at bigint, at bigint not null
);

create table if not exists vd.messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references vd.users (id) on delete cascade,
  txt text not null, offer_id text, read boolean not null default false, at bigint not null
);
create index if not exists messages_user on vd.messages (user_id, at desc);

create table if not exists vd.scheds (
  id text primary key, shop_id text not null references vd.shops (id) on delete cascade,
  tpl jsonb not null, days jsonb not null, at text not null, active boolean not null default true, last text not null default ''
);

create table if not exists vd.log (
  id bigint generated always as identity primary key,
  at bigint not null, who text not null, what text not null, ref text
);

create table if not exists vd.pushes (id text primary key, user_id uuid, at bigint not null, errors jsonb not null default '[]');

-- ---------- 3.2 : notifications, correction d'une fiche, quartiers recherchés ----------
alter table vd.shops add column if not exists why text not null default '';
alter table vd.shops drop constraint if exists shops_status_check;
alter table vd.shops add constraint shops_status_check check (status in ('pending', 'fix', 'active', 'refused', 'suspended'));
alter table vd.messages add column if not exists pushed boolean not null default false;
alter table vd.bookings add column if not exists nudged boolean not null default false;
-- Les appareils qui acceptent les notifications
create table if not exists vd.subs (
  endpoint text primary key, user_id uuid not null references vd.users (id) on delete cascade,
  p256dh text not null, auth text not null, page text not null default 'app' check (page in ('app', 'site')), at bigint not null
);
create index if not exists subs_user on vd.subs (user_id);
create table if not exists vd.vapid (id int primary key default 1 check (id = 1), pub text not null, priv jsonb not null);
-- Combien de fois un coin d'environ 1 km a été recherché, par jour. Aucun lien avec une personne.
create table if not exists vd.demand (lat numeric not null, lng numeric not null, day text not null, n int not null default 1, primary key (lat, lng, day));

-- Double protection : même si quelqu'un exposait ce schéma, aucune ligne ne serait lisible.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'vd' loop
    execute format('alter table vd.%I enable row level security', t);
  end loop;
end $$;

-- 4.8 : Hopdurab Pro (option du commerçant), commandes pour demain et panier de la semaine
alter table vd.settings add column if not exists pro_price numeric not null default 14.99;
alter table vd.settings add column if not exists com_cmd numeric not null default 0.20;
-- 5.7 : un seul taux, 20 %, pour toutes les ventes. Les commandes pour un autre jour suivent toujours le taux général.
alter table vd.settings alter column commission set default 0.20;
alter table vd.settings alter column com_cmd set default 0.20;
create or replace function vd.one_rate() returns trigger language plpgsql set search_path = vd, pg_temp as $$ begin new.com_cmd := new.commission; return new; end $$;
drop trigger if exists one_rate on vd.settings;
create trigger one_rate before insert or update of commission, com_cmd on vd.settings for each row execute function vd.one_rate();
alter table vd.users add column if not exists pro_on boolean not null default false;
alter table vd.users add column if not exists pro_until bigint;
alter table vd.users add column if not exists pro_since bigint;
alter table vd.users add column if not exists pro_paid int not null default 0;
alter table vd.users add column if not exists pro_warned boolean not null default false;
alter table vd.users add column if not exists pro_b text not null default '';
alter table vd.shops add column if not exists x jsonb not null default '{}';
alter table vd.shops add column if not exists staff_code text;
alter table vd.shops add column if not exists msg_at bigint;
alter table vd.shops add column if not exists kit_at bigint;
alter table vd.offers add column if not exists kind text not null default 'soir';
alter table vd.bookings add column if not exists kind text not null default 'soir';
alter table vd.bookings add column if not exists abo text;
create table if not exists vd.staff (user_id uuid primary key references vd.users (id) on delete cascade, shop_id text not null references vd.shops (id) on delete cascade, at bigint not null);
create table if not exists vd.losses (id text primary key, shop_id text not null references vd.shops (id) on delete cascade, day text not null, title text not null, qty int not null, cost numeric not null, at bigint not null);
create index if not exists losses_shop on vd.losses (shop_id, day);
create table if not exists vd.gifts (id bigint generated always as identity primary key, shop_id text not null references vd.shops (id) on delete cascade, user_id uuid not null references vd.users (id) on delete cascade, n int not null, gift text not null default '', at bigint not null);
create index if not exists gifts_shop on vd.gifts (shop_id, user_id);
create table if not exists vd.abos (
  id text primary key, user_id uuid not null references vd.users (id) on delete cascade, shop_id text not null references vd.shops (id) on delete cascade,
  sched_id text not null references vd.scheds (id) on delete cascade, dow int not null check (dow between 0 and 6),
  title text not null, price numeric not null, left_n int not null default 4, paid_n int not null default 1, renew boolean not null default true, created bigint not null
);
create index if not exists abos_sched on vd.abos (sched_id, dow);
create index if not exists abos_user on vd.abos (user_id);
-- 5.0 : fraîcheur des produits, rappel avant la fermeture, copies de sauvegarde
alter table vd.offers add column if not exists fresh jsonb not null default '{}';
alter table vd.shops add column if not exists asked text not null default '';
alter table vd.settings add column if not exists saved_at bigint;
create table if not exists vd.saves (day text primary key, at bigint not null, data jsonb not null);
alter table vd.saves enable row level security;
revoke all on vd.saves from public, anon, authenticated;
-- 0.9.4 : l'assistance. Une demande = une discussion, avec la réservation jointe. seen : lu par le client, tseen : lu par l'équipe.
create table if not exists vd.tickets (
  id text primary key, user_id uuid not null references vd.users (id) on delete cascade,
  subj text not null check (subj in ('resa', 'paie', 'compte', 'commerce', 'autre')), res_id text, title text not null default '',
  status text not null default 'open' check (status in ('open', 'done')), msgs jsonb not null default '[]',
  seen bigint not null default 0, tseen bigint not null default 0, created bigint not null, upd bigint not null
);
-- 0.9.5 : le client demande la clôture (ask = quand), seule l'équipe clôture
alter table vd.tickets add column if not exists ask bigint;
alter table vd.photos drop constraint if exists photos_kind_check; alter table vd.photos add constraint photos_kind_check check (kind in ('offer', 'issue', 'help'));
create index if not exists tickets_user on vd.tickets (user_id, upd desc);
alter table vd.tickets enable row level security;
revoke all on vd.tickets from public, anon, authenticated;
-- 7.0 : employés invités par e-mail, avec des accès réglables et dans plusieurs commerces ; avis du commerce sur un remboursement
do $x$ begin if (select count(*) from information_schema.key_column_usage where table_schema = 'vd' and table_name = 'staff' and constraint_name = 'staff_pkey') = 1 then
  alter table vd.staff drop constraint staff_pkey; alter table vd.staff add primary key (user_id, shop_id); end if; end $x$;
alter table vd.staff add column if not exists can jsonb not null default '["scan","ventes","stock","publier"]'; -- les employés déjà là gardent ce qu'ils faisaient
alter table vd.staff alter column can set default '["scan","ventes"]';
create table if not exists vd.invites (id text primary key, shop_id text not null references vd.shops (id) on delete cascade, email text not null, can jsonb not null default '["scan","ventes"]', at bigint not null, unique (shop_id, email));
alter table vd.invites enable row level security; revoke all on vd.invites from public, anon, authenticated;
alter table vd.issues add column if not exists say boolean; alter table vd.issues add column if not exists say_txt text not null default '';
alter table vd.issues add column if not exists say_at bigint; alter table vd.issues add column if not exists say_by text not null default '';
alter table vd.shops add column if not exists phone text not null default ''; alter table vd.shops add column if not exists bill text not null default ''; alter table vd.shops add column if not exists holder text not null default '';
-- 0.8 : s'abonner à un commerce (alerts), ventes privées pour les abonnés, panier proposé d'avance
alter table vd.shops add column if not exists priv int; -- minutes d'avance pour les abonnés : 10, 15 ou 30, avec Pro
alter table vd.shops add column if not exists proposed text; alter table vd.shops add column if not exists prop_no text; alter table vd.shops add column if not exists prop_key text;
alter table vd.offers add column if not exists open_at bigint; -- réservée aux abonnés jusque-là
create index if not exists offers_open on vd.offers (open_at) where open_at is not null;
create index if not exists users_alerts on vd.users using gin (alerts);
alter table vd.offers add column if not exists last_at bigint; alter table vd.offers add column if not exists price0 numeric; -- 0.9 : la dernière chance, le prix baissé une fois dans la dernière heure, et le prix d'avant
create table if not exists vd.fan_days (shop_id text not null references vd.shops (id) on delete cascade, day text not null, n int not null, primary key (shop_id, day));
alter table vd.fan_days enable row level security; revoke all on vd.fan_days from public, anon, authenticated;
alter table vd.settings add column if not exists suivi boolean not null default false;
-- Une seule fois : les cœurs et les alertes de commerce deviennent des abonnements
do $x$ begin if not (select suivi from vd.settings) then
  update vd.users u set alerts = (select coalesce(jsonb_agg(distinct v), '[]'::jsonb) from (select jsonb_array_elements_text(u.alerts || u.favs) v) q),
    favs = (select coalesce(jsonb_agg(distinct v), '[]'::jsonb) from (select jsonb_array_elements_text(u.alerts || u.favs) v) q where exists (select 1 from vd.shops z where z.id = v)) where u.favs <> '[]' or u.alerts <> '[]';
  update vd.settings set suivi = true where id = 1; end if; end $x$;
alter table vd.staff enable row level security;
alter table vd.losses enable row level security;
alter table vd.gifts enable row level security;
alter table vd.abos enable row level security;
revoke all on vd.staff, vd.losses, vd.gifts, vd.abos from public, anon, authenticated;

-- ---------- Petits outils ----------
create or replace function vd.ms() returns bigint language sql volatile as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;
create or replace function vd.loc() returns timestamp language sql stable as $$ select now() at time zone (select tz from vd.settings) $$;
create or replace function vd.today() returns text language sql stable as $$ select to_char(vd.loc(), 'YYYY-MM-DD') $$;
create or replace function vd.hm() returns text language sql stable as $$ select to_char(vd.loc(), 'HH24:MI') $$;
create or replace function vd.txt(v jsonb, k text, n int) returns text language sql immutable as $$ select left(btrim(coalesce(v ->> k, '')), n) $$;
create or replace function vd.is_hm(t text) returns boolean language sql immutable as $$ select coalesce(t ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$', false) $$;
create or replace function vd.is_day(t text) returns boolean language sql immutable as $$ select coalesce(t ~ '^20[0-9]{2}-[01][0-9]-[0-3][0-9]$', false) $$;
create or replace function vd.num(v jsonb, k text) returns numeric language plpgsql immutable as $$
begin return (v ->> k)::numeric; exception when others then return null; end $$;
create or replace function vd.words(a jsonb, n int default 60) returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select x from jsonb_array_elements_text(case when jsonb_typeof(a) = 'array' then a else '[]'::jsonb end) x
    where x ~ '^[a-zA-Z0-9_-]{1,40}$' limit n) q $$;
create or replace function vd.ident(t text) returns text language plpgsql immutable as $$
begin if t is null or t !~ '^[a-zA-Z0-9-]{3,40}$' then raise exception 'Identifiant invalide.'; end if; return t; end $$;
create or replace function vd.fr(n numeric) returns text language sql immutable as $$ select replace(to_char(n, 'FM999990.00'), '.', ',') || ' €' $$;
create or replace function vd.newcode(n int) returns text language sql volatile as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, n) $$;
create or replace function vd.say(u vd.users, what text, ref text default null) returns void language sql as $$
  insert into vd.log (at, who, what, ref) values (vd.ms(), coalesce(u.email, 'système'), what, ref) $$;
create or replace function vd.notify(uid uuid, t text, o text default null) returns void language plpgsql as $$
begin
  if uid is null then return; end if;
  insert into vd.messages (user_id, txt, offer_id, at) values (uid, t, o, vd.ms());
  delete from vd.messages m where m.user_id = uid and m.id not in (select id from vd.messages where user_id = uid order by id desc limit 30);
end $$;
-- Verrou : une seule écriture à la fois, donc jamais deux ventes du même dernier panier
create or replace function vd.bump() returns void language sql as $$ update vd.rev set n = n + 1 where id = 1 $$;
create or replace function vd.closed(s vd.shops, d text) returns boolean language sql stable as $$
  select coalesce(s.close1 = d, false) or coalesce(d >= s.vac ->> 0 and d <= s.vac ->> 1, false) $$;
-- 5.3 : l'administration s'ouvre avec le mot de passe redonné depuis moins de deux heures, pas avec une vieille connexion
create or replace function vd.sure() returns boolean language sql stable security definer set search_path = vd, pg_temp as $$
  select coalesce(auth.jwt() ->> 'session_id', '') = '' or (
    -- 5.9 : une connexion Google ne suffit pas, il faut le mot de passe Hopdurab
    (auth.jwt() -> 'amr' is null or auth.jwt() -> 'amr' @> '[{"method":"password"}]' or auth.jwt() -> 'amr' @> '["password"]')
    and exists (select 1 from auth.sessions s where s.id::text = auth.jwt() ->> 'session_id' and s.created_at > now() - interval '2 hours')) $$;
-- Le commerce de cette personne, ou celui où elle travaille : elle n'y achète pas et ne le note pas
create or replace function vd.inshop(uid uuid, sid text) returns boolean language sql stable as $$
  select exists (select 1 from vd.shops where id = sid and owner = uid) or exists (select 1 from vd.staff where shop_id = sid and user_id = uid) $$;
-- 6.9 : un membre de l'équipe peut avoir un commerce ou y travailler, mais il n'y fait aucune action d'administration
create or replace function vd.not_mine(u vd.users, sid text) returns void language plpgsql stable as $$
begin if vd.inshop(u.id, sid) then raise exception 'Tu fais partie de ce commerce : une autre personne de l''équipe doit s''en occuper.'; end if; end $$;
create or replace function vd.can(u vd.users, what text) returns boolean language sql stable as $$
  select coalesce(u.role = 'admin' and u.status = 'active' and vd.sure() and case u.team
    when 'owner' then true
    when 'manager' then what in ('read', 'shops', 'users', 'refund', 'reviews', 'message', 'help')
    when 'support' then what in ('read', 'refund', 'reviews', 'help')
    when 'reader' then what = 'read' end, false) $$;

-- Le compte de la personne connectée, créé à sa première visite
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

-- 4.8 : Pro en cours, droit de travailler dans un commerce, tampons de fidélité
create or replace function vd.ispro(uid uuid) returns boolean language sql stable as $$ select exists (select 1 from vd.users where id = uid and pro_until > vd.ms()) $$;
create or replace function vd.works(u vd.users, sid text) returns boolean language sql stable as $$
  select exists (select 1 from vd.shops s where s.id = sid and (s.owner = u.id or exists (select 1 from vd.staff t where t.user_id = u.id and t.shop_id = s.id
    and (vd.ispro(s.owner) or (select count(*) from vd.staff z where z.shop_id = s.id and (z.at, z.user_id) < (t.at, t.user_id)) < 2)))) $$;
-- 7.0 : ce qu'un employé a le droit de faire. Le propriétaire peut tout. Sans Pro, les deux premiers employés seulement.
create or replace function vd.allow(u vd.users, sid text, what text) returns boolean language sql stable as $$
  select exists (select 1 from vd.shops where id = sid and owner = u.id) or (vd.works(u, sid) and exists (select 1 from vd.staff where shop_id = sid and user_id = u.id and can ? what)) $$;
create or replace function vd.cans(p jsonb) returns jsonb language sql immutable as $$
  select '["scan"]'::jsonb || coalesce((select jsonb_agg(distinct y) from jsonb_array_elements_text(case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end) y where y in ('ventes', 'stock', 'publier', 'annuler', 'avis', 'argent', 'fiche')), '[]'::jsonb) $$;
-- Page du commerce : tout avec Pro, une photo de vitrine sans
create or replace function vd.xpub(own uuid, x jsonb) returns jsonb language sql stable as $$
  select case when vd.ispro(own) then x when x -> 'photos' ->> 0 is not null then jsonb_build_object('photos', jsonb_build_array(x -> 'photos' -> 0)) end $$;
-- Carte de fidélité : chaque panier compte avec les règles en place ce jour-là (points de bienvenue w, prix minimum min, jours doublés d)
create or replace function vd.fid_rule(f jsonb, t bigint) returns jsonb language sql immutable as $$
  select coalesce((select r from jsonb_array_elements(coalesce(f -> 'rules', '[]'::jsonb)) with ordinality z (r, i) where (r ->> 'at')::bigint <= t order by i desc limit 1), '{"w":0,"min":0,"d":[]}'::jsonb) $$;
create or replace function vd.stamps(s vd.shops, uid uuid) returns int language sql stable as $$
  with b as (select b.qty, b.price, b.day, b.done_at, vd.fid_rule(s.x -> 'fid', b.done_at) r from vd.bookings b where b.shop_id = s.id and b.user_id = uid and b.status = 'done' and b.done_at >= coalesce((s.x -> 'fid' ->> 'at')::bigint, 0)),
    c as (select * from b where price >= (r ->> 'min')::numeric)
  select greatest(0, coalesce((select sum(qty * case when r -> 'd' ? extract(dow from day::date)::int::text then 2 else 1 end) from c), 0) + coalesce((select (r ->> 'w')::int from c order by done_at limit 1), 0)
    - coalesce((select sum(g.n) from vd.gifts g where g.shop_id = s.id and g.user_id = uid), 0))::int $$;
create or replace function vd.fid_set(old jsonb, p jsonb, n bigint) returns jsonb language plpgsql stable as $$
declare q int := vd.num(p, 'n')::int; g text := vd.txt(p, 'gift', 60); r jsonb; z jsonb; rs jsonb; w int := coalesce(vd.num(p, 'w'), 0)::int; m numeric := round(coalesce(vd.num(p, 'min'), 0), 2);
begin
  if (p ->> 'on')::boolean and (q is null or q not between 3 and 30 or g = '') then raise exception 'Choisis un cadeau et un nombre de paniers entre 3 et 30.'; end if;
  if q not between 3 and 30 then q := 10; end if;
  r := jsonb_build_object('at', n, 'w', least(3, greatest(0, w)), 'min', least(50, greatest(0, m)),
    'd', (select coalesce(jsonb_agg(d::text order by d), '[]'::jsonb) from generate_series(0, 6) d where jsonb_typeof(p -> 'd') = 'array' and p -> 'd' ? d::text));
  -- L'histoire des règles : une ligne de plus seulement si elles changent, la première vaut depuis toujours
  rs := coalesce(old -> 'rules', case when old is null then '[]' else '[{"at":0,"w":0,"min":0,"d":[]}]' end::jsonb); z := rs -> -1;
  if z is null then rs := jsonb_build_array(r || '{"at":0}'); elsif (z - 'at') <> (r - 'at') then
    if jsonb_array_length(rs) >= 200 then raise exception 'Trop d''essais. Réessaie dans quelques minutes.'; end if; rs := rs || jsonb_build_array(r); end if;
  return jsonb_build_object('on', coalesce((p ->> 'on')::boolean, false), 'n', coalesce(q, 10), 'gift', g, 'at', coalesce((old ->> 'at')::bigint, n), 'rules', rs,
    'color', case when p ->> 'color' in ('vert', 'clair', 'orange', 'miel') then p ->> 'color' else 'vert' end, 'icon', case when p ->> 'icon' in ('panier', 'coeur', 'etoile', 'fleur', 'croissant', 'pizza') then p ->> 'icon' else 'panier' end,
    'name', vd.txt(p, 'name', 30), 'msg', vd.txt(p, 'msg', 80));
end $$;
-- Pour le commerçant : combien de cartes, combien de cadeaux
create or replace function vd.fid_view(s vd.shops) returns jsonb language sql stable as $$
  select case when not vd.ispro(s.owner) then '{}'::jsonb when s.x -> 'fid' is null then '{"fids":{"cards":0,"ready":0,"given":0}}'::jsonb else jsonb_build_object('fids', (select jsonb_build_object('cards', count(*) filter (where c > 0), 'ready', count(*) filter (where c >= coalesce((s.x -> 'fid' ->> 'n')::int, 10)),
    'given', (select count(*) from vd.gifts g where g.shop_id = s.id)) from (select vd.stamps(s, u) c from (select distinct b.user_id u from vd.bookings b where b.shop_id = s.id and b.user_id is not null and b.status = 'done') y) z)) end $$;
create or replace function vd.next_day() returns text language sql stable as $$ select to_char(vd.loc() + interval '1 day', 'YYYY-MM-DD') $$;
-- Une commande pour un autre jour se prend et s'annule jusqu'à 21 h la veille
create or replace function vd.before21(d text) returns boolean language sql stable as $$ select d > vd.next_day() or (d = vd.next_day() and vd.hm() < '21:00') $$;
-- Panier de la semaine : réserve d'office pour les abonnés dès que le panier sort
create or replace function vd.abo_run(s vd.shops, sid text, oid text, w int) returns void language plpgsql as $$
declare a vd.abos; f vd.offers; c text;
begin
  for a in select z.* from vd.abos z join vd.users y on y.id = z.user_id and y.status = 'active' where z.sched_id = sid and z.dow = w and (z.left_n > 0 or z.renew) order by z.created loop
    select * into f from vd.offers where id = oid; exit when f.id is null or f.qty < 1;
    if a.left_n = 0 then update vd.abos set left_n = 4, paid_n = paid_n + 1 where id = a.id; end if; -- quatre semaines de plus, un seul paiement
    loop c := vd.newcode(4); exit when not exists (select 1 from vd.bookings where shop_id = s.id and day = f.day and code = c); end loop;
    update vd.offers set qty = qty - 1 where id = oid;
    insert into vd.bookings (id, user_id, shop_id, offer_id, title, price, old, qty, code, day, t_from, t_to, amount, com, created, abo)
    values ('a' || lower(vd.newcode(12)), a.user_id, s.id, oid, f.title, a.price, greatest(f.old, a.price), 1, c, f.day, f.t_from, f.t_to, a.price, (select commission from vd.settings), vd.ms(), a.id);
    update vd.abos set left_n = left_n - 1 where id = a.id;
    perform vd.notify(a.user_id, s.name || ' : ton panier de la semaine t''attend de ' || f.t_from || ' à ' || f.t_to || '.');
  end loop;
end $$;
-- Fin d'un panier de la semaine : ce qui n'a pas été livré est rendu
create or replace function vd.abo_end(a vd.abos, why text) returns void language plpgsql as $$
begin
  delete from vd.abos where id = a.id;
  if why <> '' then perform vd.notify(a.user_id, why || case when a.left_n > 0 then ' ' || vd.fr(a.left_n * a.price) || ' te sont rendus.' else '' end); end if;
end $$;

-- ---------- Offres ----------
create or replace function vd.photo(u vd.users, pid text, d text, k text, sid text) returns text language plpgsql as $$
begin
  if pid is null or d is null then return null; end if;
  if length(d) > 900000 or d !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' then raise exception 'Photo refusée : format ou taille non accepté.'; end if;
  insert into vd.photos (id, shop_id, user_id, kind, data, at) values (vd.ident(pid), sid, u.id, k, d, vd.ms()) on conflict (id) do nothing;
  return pid;
end $$;

-- Alertes : le commerce suivi, ou une demande sur mesure écrite par le site (voir site/plus.js)
-- a_catégorie_centimes_heure_régime_lat_lng, positions en centièmes de degré, x = peu importe
-- 0.9 : « Préviens-moi ». Un produit d'un commerce, reconnu par son nom, quelle que soit l'offre.
create or replace function vd.pk(sid text, t text) returns text language sql immutable as $$ select 'p_' || left(md5(sid || '|' || lower(btrim(coalesce(t, '')))), 12) $$;
create or replace function vd.want(w text, s vd.shops, o jsonb) returns boolean language sql stable as $$
  select case when w = s.id then true when w like 'p\_%' then w = vd.pk(s.id, o ->> 'title')
    when w !~ '^a_[a-z]+_([0-9]{1,6}|x)_([0-9]{4}|x)_[a-z]+_(-?[0-9]{1,5}_-?[0-9]{1,5}|x_x)$' then false
    else (select (q[2] = 'x' or q[2] = o ->> 'cat')
      and coalesce(vd.num(o, 'price') * 100 <= nullif(q[3], 'x')::numeric, true)
      and (q[4] = 'x' or o ->> 'to' > left(q[4], 2) || ':' || right(q[4], 2))
      and (q[5] = 'x' or coalesce(o -> 'tags', '[]'::jsonb) ? q[5])
      and (q[6] = 'x' or coalesce(12742 * asin(least(1, sqrt(
        power(sin(radians(s.lat::float8 - nullif(q[6], 'x')::float8 / 100) / 2), 2)
        + cos(radians(nullif(q[6], 'x')::float8 / 100)) * cos(radians(s.lat::float8)) * power(sin(radians(s.lng::float8 - nullif(q[7], 'x')::float8 / 100) / 2), 2)))) <= 6, false))
      from (select string_to_array(w, '_') q) z) end $$;

-- 5.0 : date du produit. k : dlc « à consommer jusqu'au », ddm « de préférence avant », jour « à manger le jour même », sans « pas de date » (pain, fruits).
-- n : nombre de jours après le retrait, pour un panier qui revient chaque semaine. cold : à garder au froid.
create or replace function vd.fresh(o jsonb, jour text) returns jsonb language plpgsql stable as $$
declare f jsonb := case when jsonb_typeof(o -> 'fresh') = 'object' then o -> 'fresh' else '{}'::jsonb end; k text := f ->> 'k'; cat text := o ->> 'cat'; q date; n int := vd.num(f, 'n')::int;
begin
  if k is null then
    if cat in ('bouch', 'epic', 'autre') then raise exception 'Indique la date limite du produit.'; end if;
    return '{}'::jsonb; -- version précédente de l'app : « non indiquée » pour les clients
  end if;
  if k not in ('dlc', 'ddm', 'jour', 'sans') then raise exception 'Indique la date limite du produit.'; end if;
  if cat = 'bouch' and k in ('ddm', 'sans') then raise exception 'Pour la viande et la charcuterie, indique la date limite, ou « à manger le jour même ».'; end if;
  if k in ('dlc', 'ddm') then
    begin q := case when n is not null then jour::date + greatest(0, least(730, n)) else (f ->> 'd')::date end; exception when others then q := null; end;
    if q is null then raise exception 'Indique la date limite du produit.'; end if;
    if k = 'dlc' and q < jour::date then raise exception 'La date limite est dépassée : ce produit ne peut pas être vendu.'; end if;
  end if;
  return jsonb_strip_nulls(jsonb_build_object('k', k, 'd', to_char(q, 'YYYY-MM-DD'), 'cold', case when cat = 'bouch' or coalesce(f ->> 'cold' = 'true', false) then true end));
end $$;

create or replace function vd.put_offer(s vd.shops, o jsonb, d text) returns void language plpgsql as $$
declare p numeric := round(vd.num(o, 'price'), 2); cmd boolean := coalesce(o ->> 'kind' = 'cmd', false); x numeric := case when cmd then p else round(vd.num(o, 'old'), 2) end; q int := vd.num(o, 'qty')::int; c record; av bigint;
begin
  if vd.txt(o, 'title', 60) = '' then raise exception 'Donne un nom au produit.'; end if;
  if p is null or x is null or p <= 0 or x > 2000 then raise exception 'Indique les deux prix.'; end if;
  if p >= x and not cmd then raise exception 'Le prix Hopdurab doit être plus bas que le prix normal.'; end if;
  if q is null or q < 1 or q > 99 then raise exception 'La quantité doit être entre 1 et 99.'; end if;
  if not vd.is_hm(o ->> 'from') or not vd.is_hm(o ->> 'to') or o ->> 'from' >= o ->> 'to' then raise exception 'L''heure de fin doit être après l''heure de début.'; end if;
  if o ->> 'cat' not in ('boul', 'patis', 'pizza', 'trait', 'fruit', 'bouch', 'epic', 'fleur', 'autre') then raise exception 'Catégorie inconnue.'; end if;
  -- 0.8 : les abonnés d'abord, s'il en a et si le retrait ne finit pas trop vite
  if s.priv > 0 and s.status = 'active' and not cmd and d = vd.today() and vd.hm() < '23:00' and to_char(vd.loc() + make_interval(mins => s.priv + 30), 'HH24:MI') < o ->> 'to' and vd.ispro(s.owner) and vd.fans(s.id) > 0 then av := vd.ms() + s.priv * 60000; end if;
  insert into vd.offers (id, shop_id, cat, title, descr, old, price, qty, qty0, day, t_from, t_to, tags, allerg, photo, created, kind, fresh, open_at)
  values (vd.ident(o ->> 'id'), s.id, o ->> 'cat', vd.txt(o, 'title', 60), vd.txt(o, 'desc', 160), x, p, q, q, d, o ->> 'from', o ->> 'to',
    vd.words(o -> 'tags', 4), vd.words(o -> 'allerg', 14), case when exists (select 1 from vd.photos where id = o ->> 'photo' and kind = 'offer') then o ->> 'photo' end, vd.ms(), case when cmd then 'cmd' else 'soir' end, vd.fresh(o, d), av);
  if s.status = 'active' and not cmd and not vd.closed(s, d) then
    for c in select id from vd.users where status = 'active' and (alerts ? s.id or av is null and exists (select 1 from jsonb_array_elements_text(alerts) w where vd.want(w, s, o))) loop
      perform vd.notify(c.id, s.name || ' vient de publier : ' || vd.txt(o, 'title', 60) || case when av is not null then ', ' || s.priv || ' minutes avant les autres' else '' end, o ->> 'id');
    end loop;
  end if;
end $$;

-- Un panier s'est libéré : on prévient la liste d'attente
create or replace function vd.freed(oid text) returns void language plpgsql as $$
declare o vd.offers; w record;
begin
  select * into o from vd.offers where id = oid and not gone and qty > 0 and day = vd.today() and t_to > vd.hm();
  if not found then return; end if;
  for w in delete from vd.waits where offer_id = oid returning user_id loop
    perform vd.notify(w.user_id, 'Un panier s''est libéré : ' || o.title, o.id);
  end loop;
end $$;

-- ---------- 0.8 : les abonnés d'un commerce ----------
create or replace function vd.fans(sid text) returns int language sql stable as $$
  select count(*)::int from vd.users y where y.status = 'active' and y.alerts ? sid and not vd.inshop(y.id, sid) $$;
-- À quelle heure ses paniers sortent d'habitude : la moyenne, sur les 30 derniers jours, de l'heure du premier panier publié chaque jour.
-- Un jour à plus de deux heures de l'heure du milieu est mis de côté (fête, essai). Arrondi au quart d'heure, avec au moins 3 jours de recul.
create or replace function vd.habit(sid text) returns text language sql stable as $$
  with j as (select min(extract(hour from t) * 60 + extract(minute from t))::int m from (select o.day, to_timestamp(o.created / 1000.0) at time zone (select tz from vd.settings) t from vd.offers o
      where o.shop_id = sid and o.kind = 'soir' and o.day < vd.today() and o.day >= to_char(vd.loc() - interval '30 days', 'YYYY-MM-DD')) q group by day),
    c as (select percentile_disc(.5) within group (order by m) c, count(*) n from j)
  select case when (select n from c) >= 3 then to_char(time '00:00' + make_interval(mins => (round(avg(j.m) / 15.0) * 15)::int % 1440), 'HH24:MI') end from j, c where abs(j.m - c.c) <= 120 $$;
-- 0.9 : « Ça revient souvent ». Ce qui a été vendu au moins 3 soirs sur les 5 dernières semaines, avec le jour quand il y en a un qui domine.
create or replace function vd.often(s vd.shops) returns jsonb language sql stable as $$
  with o as (select lower(btrim(f.title)) k, f.title, f.cat, coalesce(f.price0, f.price) price, f.photo, f.day, f.created, extract(dow from f.day::date)::int w from vd.offers f
      where f.shop_id = s.id and f.kind = 'soir' and not f.gone and f.day < vd.today() and f.day >= to_char(vd.loc() - interval '35 days', 'YYYY-MM-DD')),
    g as (select k, count(distinct day) n, percentile_disc(.5) within group (order by price) p, (array_agg(title order by created desc))[1] t, (array_agg(cat order by created desc))[1] c,
      (array_agg(photo order by created desc) filter (where photo is not null))[1] ph from o group by k having count(distinct day) >= 3),
    j as (select distinct on (k) k, w, n from (select k, w, count(distinct day) n from o group by k, w) q order by k, n desc, w)
  select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('key', vd.pk(s.id, q.k), 'title', q.t, 'cat', q.c, 'price', q.p, 'photo', q.ph, 'dow', case when j.n * 2 > q.n then j.w end)) order by q.n desc, q.k)
    from (select * from g order by n desc, k limit 6) q join j on j.k = q.k $$;
-- Ce que tout le monde voit sur la page d'un commerce. Des nombres, jamais de noms.
create or replace function vd.face(s vd.shops) returns jsonb language sql stable as $$
  select case when s.status = 'active' then jsonb_strip_nulls(jsonb_build_object('followers', vd.fans(s.id), 'saved', (select coalesce(sum(b.qty), 0) from vd.bookings b where b.shop_id = s.id and b.status = 'done'), 'hab', vd.habit(s.id), 'often', vd.often(s),
    'priv', case when s.priv > 0 and vd.ispro(s.owner) then s.priv end)) else '{}'::jsonb end $$;
-- Pour le propriétaire : la courbe (un point par semaine) et la part des paniers pris par ses abonnés sur 30 jours
create or replace function vd.fan_view(s vd.shops) returns jsonb language sql stable as $$
  select jsonb_build_object('privSet', coalesce(s.priv, 0),
    'fanDays', (select coalesce(jsonb_agg(jsonb_build_array(f.day, f.n) order by f.day), '[]'::jsonb) from vd.fan_days f where f.shop_id = s.id and f.day >= to_char(vd.loc() - interval '56 days', 'YYYY-MM-DD') and (vd.today()::date - f.day::date) % 7 = 0),
    'fanShare', (select jsonb_build_object('n', coalesce(sum(b.qty) filter (where y.alerts ? s.id), 0), 'all', coalesce(sum(b.qty), 0)) from vd.bookings b left join vd.users y on y.id = b.user_id
      where b.shop_id = s.id and b.kind = 'soir' and b.status in ('pending', 'done', 'noshow') and b.day >= to_char(vd.loc() - interval '30 days', 'YYYY-MM-DD'))) $$;
-- ---------- 0.8 : le panier proposé d'avance ----------
-- Le même produit, le même jour de la semaine, au moins 3 fois sur les 5 dernières semaines. « ask » : la date limite est à redire.
create or replace function vd.propose(s vd.shops) returns jsonb language sql stable as $$
  with j as (select vd.today() d, vd.hm() h, extract(dow from vd.loc())::int w, to_char(vd.loc() - interval '35 days', 'YYYY-MM-DD') z),
    o as (select f.*, lower(btrim(f.title)) k from vd.offers f, j where f.shop_id = s.id and f.kind = 'soir' and not f.gone and f.day < j.d and f.day >= j.z and extract(dow from f.day::date) = j.w),
    g as (select k, count(distinct day) n, percentile_disc(.5) within group (order by qty0) q from o group by k having count(distinct day) >= 3)
  select jsonb_agg(p.x order by p.n desc, p.k) from (
    select g.n, g.k, jsonb_build_object('k', l.id, 'n', g.n, 'of', least(5, greatest(g.n, (select (j.d::date - min(f.day)::date) / 7 from vd.offers f where f.shop_id = s.id))), 'cat', l.cat, 'title', l.title, 'desc', l.descr, 'old', l.old, 'price', coalesce(l.price0, l.price), 'qty', greatest(1, g.q), 'from', l.t_from, 'to', l.t_to,
      'tags', l.tags, 'allerg', l.allerg, 'fresh', l.fresh, 'photo', l.photo, 'ask', coalesce(l.fresh ->> 'k' in ('dlc', 'ddm'), l.cat in ('bouch', 'epic', 'autre'))) x
    from g cross join j cross join lateral (select * from o where o.k = g.k order by o.day desc, o.created desc limit 1) l
    where s.status = 'active' and vd.ispro(s.owner) and coalesce(s.prop_no, '') <> j.d and not vd.closed(s, j.d) and l.t_to > '00:15' and to_char(l.t_to::time - interval '15 minutes', 'HH24:MI') > j.h
      and not exists (select 1 from vd.offers f where f.shop_id = s.id and f.day = j.d and lower(btrim(f.title)) = g.k)
      and not exists (select 1 from vd.scheds c where c.shop_id = s.id and c.active and c.last <> j.d and c.days @> to_jsonb(j.w) and lower(btrim(c.tpl ->> 'title')) = g.k)
    order by g.n desc, g.k limit 3) p $$;
-- Publie ce qui n'a pas de date à redire
create or replace function vd.prop_pub(s vd.shops) returns int language plpgsql as $$
declare l jsonb; n int := 0;
begin
  for l in select value from jsonb_array_elements(coalesce(vd.propose(s), '[]'::jsonb)) where not (value ->> 'ask')::boolean loop
    perform vd.put_offer(s, l || jsonb_build_object('id', 'p' || lower(vd.newcode(12))), vd.today()); n := n + 1;
  end loop;
  return n;
end $$;

-- 5.0 : commerces à qui demander « Il te reste quelque chose ? » : ouverts, ferment dans 20 à 75 minutes, rien publié ni programmé aujourd'hui
create or replace function vd.to_ask() returns setof vd.shops language sql stable as $$
  select s.* from vd.shops s join vd.users u on u.id = s.owner, (select vd.today() d, vd.hm() h, extract(dow from vd.loc())::int w) q
  where s.status = 'active' and s.asked <> q.d and jsonb_typeof(s.hours -> q.w) = 'array' and s.hours -> q.w ->> 1 > '01:30' and not vd.closed(s, q.d)
    and q.h >= to_char((s.hours -> q.w ->> 1)::time - interval '75 minutes', 'HH24:MI') and q.h < to_char((s.hours -> q.w ->> 1)::time - interval '20 minutes', 'HH24:MI')
    and u.status = 'active' and u.seen > vd.ms() - 14 * 86400000::bigint and not coalesce(jsonb_typeof(u.g -> 'no') = 'array' and u.g -> 'no' ? 'v', false)
    and not exists (select 1 from vd.offers o where o.shop_id = s.id and o.day = q.d and o.kind = 'soir')
    and not exists (select 1 from vd.scheds c where c.shop_id = s.id and c.active and c.last <> q.d and c.days @> to_jsonb(q.w) and coalesce(c.tpl ->> 'kind', '') <> 'cmd') $$;

-- 0.8 : commerces Pro à qui proposer les paniers d'habitude, un quart d'heure avant leur heure
create or replace function vd.to_prop() returns setof vd.shops language sql stable as $$
  select s.* from vd.shops s join vd.users u on u.id = s.owner, (select vd.today() d, vd.hm() h) q
  where s.status = 'active' and u.pro_until > vd.ms() and u.status = 'active' and coalesce(s.proposed, '') <> q.d and not vd.closed(s, q.d)
    and q.h >= (select case when b > '00:15' then to_char(b::time - interval '15 minutes', 'HH24:MI') end from (select vd.habit(s.id) b) y)
    and not exists (select 1 from vd.offers o where o.shop_id = s.id and o.day = q.d and o.kind = 'soir') $$;

-- ---------- Sauvegarde : tout sauf les photos et les clés d'envoi ----------
create or replace function vd.save_all() returns jsonb language plpgsql as $$
declare r jsonb := '{}'; t text; l jsonb;
begin
  foreach t in array array['settings', 'users', 'accords', 'shops', 'fan_days', 'offers', 'bookings', 'tickets', 'reviews', 'issues', 'scheds', 'staff', 'losses', 'gifts', 'abos', 'waits', 'payouts', 'messages', 'log'] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(ligne) - ''pdf''), ''[]''::jsonb) from vd.%I ligne', t) into l; r := r || jsonb_build_object(t, l);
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
  foreach t in array array['users', 'accords', 'shops', 'fan_days', 'offers', 'bookings', 'tickets', 'reviews', 'issues', 'scheds', 'staff', 'losses', 'gifts', 'abos', 'waits', 'payouts', 'messages', 'log'] loop
    select coalesce(jsonb_agg(case
        when t = 'users' and not coalesce(v ->> 'ref_by' = any (ids), false) then v || '{"ref_by":null}'
        when t in ('shops', 'payouts') and not coalesce(v ->> 'owner' = any (ids), false) then v || '{"owner":null}'
        when t in ('bookings', 'reviews', 'issues') and not coalesce(v ->> 'user_id' = any (ids), false) then v || '{"user_id":null}' else v end), '[]'::jsonb) into l
      from jsonb_array_elements(coalesce(j -> t, '[]'::jsonb)) v
      where case when t = 'users' then v ->> 'id' = any (ids) when t in ('accords', 'tickets', 'staff', 'gifts', 'abos', 'waits', 'messages') then v ->> 'user_id' = any (ids) else true end;
    if t = 'log' then l := (select coalesce(jsonb_agg(v), '[]'::jsonb) from jsonb_array_elements(l) v where not exists (select 1 from vd.log g where g.at = (v ->> 'at')::bigint and g.what = v ->> 'what')); end if;
    execute format('insert into vd.%I overriding system value select * from jsonb_populate_recordset(null::vd.%I, $1) on conflict do nothing', t, t) using l;
    get diagnostics n = row_count; tot := tot + n;
  end loop;
  foreach t in array array['bookings', 'shops', 'messages'] loop execute format('alter table vd.%I enable trigger user', t); end loop;
  foreach t in array array['messages', 'log', 'gifts'] loop execute format('select setval(pg_get_serial_sequence(''vd.%I'', ''id''), greatest(1, (select coalesce(max(id), 0) from vd.%I)))', t, t); end loop;
  perform vd.bump();
  return tot || ' lignes remises en place.';
end $$;

-- ---------- Entretien automatique : retraits non faits, Boost terminé, paniers programmés ----------
create or replace function vd.tick() returns void language plpgsql as $$
declare d text := vd.today(); h text := vd.hm(); n bigint := vd.ms(); w int := extract(dow from vd.loc())::int; c record; s vd.shops; f vd.offers; q jsonb; z text; oid text; cmd boolean; dd text;
begin
  if not (exists (select 1 from vd.bookings where status = 'pending' and (day < d or (day = d and t_to <= h)))
    or exists (select 1 from vd.shops where boost_until < n)
    or exists (select 1 from vd.users where pro_on and (pro_until < n or (pro_paid = 0 and not pro_warned and pro_until < n + 3 * 86400000::bigint)))
    or exists (select 1 from vd.bookings bk where bk.status = 'pending' and not bk.nudged and bk.day = d and bk.t_to > h and bk.t_to > '00:45' and to_char(bk.t_to::time - interval '45 minutes', 'HH24:MI') <= h and bk.created < n - 1200000)
    or exists (select 1 from vd.scheds where active and last <> d and at <= h and days @> to_jsonb(w))
    or exists (select 1 from vd.offers where open_at <= n)
    or exists (select 1 from vd.to_prop())
    or exists (select 1 from vd.to_ask())
    or (select cleaned <> d from vd.settings)) then return; end if;
  perform vd.bump();
  update vd.bookings b set status = 'noshow',
    pay = case when pay = 'authorized' and not exists (select 1 from vd.issues i where i.res_id = b.id and i.status = 'open') then 'captured' else pay end,
    captured_at = case when pay = 'authorized' and not exists (select 1 from vd.issues i where i.res_id = b.id and i.status = 'open') then n else captured_at end
  where status = 'pending' and (day < d or (day = d and t_to <= h));
  update vd.shops set boost = false, boost_until = null where boost_until < n;
  -- Pro : prévenu trois jours avant la fin du mois offert, puis reconduit de mois en mois (paiement simulé)
  for c in update vd.users set pro_warned = true where pro_on and pro_paid = 0 and not pro_warned and pro_until < n + 3 * 86400000::bigint returning id, pro_until loop
    perform vd.notify(c.id, 'Ton mois offert de Hopdurab Pro se termine le ' || to_char(to_timestamp(c.pro_until / 1000.0) at time zone (select tz from vd.settings), 'DD/MM') || '. Tu peux l''arrêter avant, sans frais.');
  end loop;
  update vd.users set pro_until = n + 30 * 86400000::bigint, pro_paid = pro_paid + 1 where pro_on and pro_until < n;
  -- Rappel 45 minutes avant la fin du retrait, une seule fois par code
  for c in select bk.user_id qui, bk.code ref, min(bk.title) quoi, min(bk.t_to) fin from vd.bookings bk where bk.status = 'pending' and not bk.nudged and bk.day = d and bk.t_to > h and bk.t_to > '00:45' and to_char(bk.t_to::time - interval '45 minutes', 'HH24:MI') <= h and bk.created < n - 1200000 group by bk.user_id, bk.code loop
    perform vd.notify(c.qui, 'À retirer avant ' || c.fin || ' : ' || c.quoi);
  end loop;
  update vd.bookings bk set nudged = true where bk.status = 'pending' and not bk.nudged and bk.day = d and bk.t_to > h and bk.t_to > '00:45' and to_char(bk.t_to::time - interval '45 minutes', 'HH24:MI') <= h and bk.created < n - 1200000;
  -- 0.8 : fin d'une vente privée, le panier s'ouvre à tous
  for f in update vd.offers set open_at = null where open_at <= n returning * loop
    if f.gone or f.qty < 1 or f.day <> d or f.t_to <= h then delete from vd.waits where offer_id = f.id; continue; end if;
    select * into s from vd.shops where id = f.shop_id;
    for c in select id from vd.users y where y.status = 'active' and not y.alerts ? s.id and not exists (select 1 from vd.waits t where t.offer_id = f.id and t.user_id = y.id)
        and exists (select 1 from jsonb_array_elements_text(y.alerts) t where vd.want(t, s, jsonb_build_object('cat', f.cat, 'price', f.price, 'to', f.t_to, 'tags', f.tags, 'title', f.title))) loop
      perform vd.notify(c.id, s.name || ' vient de publier : ' || f.title, f.id);
    end loop;
    for c in delete from vd.waits where offer_id = f.id returning user_id loop perform vd.notify(c.user_id, 'C''est ouvert à tous : ' || f.title, f.id); end loop;
  end loop;
  -- 0.8 : « Il t'en reste souvent, je les publie ? », une fois par jour, un quart d'heure avant l'heure habituelle
  for s in select * from vd.to_prop() loop
    q := vd.propose(s);
    if q is null then update vd.shops set proposed = d where id = s.id; continue; end if;
    z := case when exists (select 1 from jsonb_array_elements(q) l where not (l ->> 'ask')::boolean) then replace(gen_random_uuid()::text, '-', '') end;
    update vd.shops set proposed = d, asked = d, prop_key = z where id = s.id;
    for c in select s.owner uid union select t.user_id from vd.staff t join vd.users y on y.id = t.user_id where t.shop_id = s.id and vd.allow(y, s.id, 'publier') loop
      perform vd.notify(c.uid, 'Il te reste quelque chose, comme d''habitude ? ' || (select string_agg((l ->> 'qty') || ' × ' || (l ->> 'title'), ', ') from jsonb_array_elements(q) l), 'prop:' || z);
    end loop;
  end loop;
  -- 5.0 : une question par jour avant la fermeture, au patron et à l'équipe
  for s in select * from vd.to_ask() loop
    update vd.shops set asked = d where id = s.id;
    perform vd.notify(s.owner, 'Il te reste quelque chose ce soir ? Publie-le avant de fermer.');
    if exists (select 1 from vd.staff where shop_id = s.id) then for c in select t.user_id from vd.staff t join vd.users y on y.id = t.user_id where t.shop_id = s.id and vd.allow(y, s.id, 'publier') loop perform vd.notify(c.user_id, 'Il te reste quelque chose ce soir ? Publie-le avant de fermer.'); end loop; end if;
  end loop;
  for c in select * from vd.scheds where active and last <> d and at <= h and days @> to_jsonb(w) for update loop
    select * into s from vd.shops where id = c.shop_id;
    if s.status = 'active' and not vd.closed(s, d) then
      update vd.scheds set last = d where id = c.id;
      cmd := coalesce(c.tpl ->> 'kind' = 'cmd', false); dd := case when cmd then vd.next_day() else d end; oid := 'p' || lower(vd.newcode(12));
      -- Une commande sort pour le lendemain, sauf si le commerce est fermé ce jour-là
      if (case when cmd then h < '21:00' and not vd.closed(s, dd) and (s.hours is null or jsonb_typeof(s.hours -> ((w + 1) % 7)) = 'array') else h < c.tpl ->> 'to' end) then
        begin perform vd.put_offer(s, c.tpl || jsonb_build_object('id', oid), dd); if not cmd then perform vd.abo_run(s, c.id, oid, w); end if;
        exception when others then raise warning 'programmation %: %', c.id, sqlerrm; end;
      end if;
    else update vd.scheds set last = d where id = c.id; end if;
  end loop;
  if (select cleaned <> d from vd.settings) then
    update vd.settings set cleaned = d where id = 1; -- Supabase refuse un update sans where
    -- 5.0 : une copie par nuit, les sept dernières sont gardées. Un souci de copie ne bloque pas le reste.
    begin
      insert into vd.saves (day, at, data) values (d, n, vd.save_all()) on conflict (day) do nothing;
      delete from vd.saves where day not in (select y.day from vd.saves y order by y.day desc limit 7);
    exception when others then raise warning 'sauvegarde : %', sqlerrm; end;
    insert into vd.fan_days (shop_id, day, n) select id, d, vd.fans(id) from vd.shops where status = 'active' on conflict do nothing;
    delete from vd.fan_days where day < to_char(vd.loc() - interval '60 days', 'YYYY-MM-DD');
    z := to_char(vd.loc() - interval '40 days', 'YYYY-MM-DD');
    delete from vd.pushes where at < n - 172800000;
    delete from vd.messages where at < n - 90 * 86400000::bigint;
    delete from vd.log where at < n - 400 * 86400000::bigint;
    delete from vd.demand where day < to_char(vd.loc() - interval '180 days', 'YYYY-MM-DD');
    delete from vd.photos p where at < n - 40 * 86400000::bigint
      and not exists (select 1 from vd.offers o where o.photo = p.id and o.day >= z)
      and not exists (select 1 from vd.scheds pl where pl.tpl ->> 'photo' = p.id)
      and not exists (select 1 from vd.shops sx where sx.x -> 'photos' ? p.id)
      and not exists (select 1 from vd.issues i where i.photo = p.id and i.status = 'open')
      and not (p.kind = 'help' and exists (select 1 from vd.tickets y where y.msgs @> jsonb_build_array(jsonb_build_object('photo', p.id))));
    delete from vd.tickets where status = 'done' and upd < n - 365 * 86400000::bigint;
  end if;
end $$;

-- ---------- Remboursements et litiges ----------
create or replace function vd.give_back(b vd.bookings, who text) returns void language plpgsql as $$
begin
  update vd.bookings set
    pay = case pay when 'captured' then 'refunded' when 'authorized' then 'released' else pay end,
    refunded_at = case when pay = 'captured' then vd.ms() else refunded_at end,
    status = case when status = 'pending' then 'cancelled' else status end,
    cancelled_by = case when status = 'pending' then who else cancelled_by end,
    cancelled_at = case when status = 'pending' then vd.ms() else cancelled_at end
  where id = b.id;
end $$;

create or replace function vd.decide(u vd.users, iid text, ok boolean, who text, answer text) returns void language plpgsql as $$
declare i vd.issues; b vd.bookings;
begin
  select * into i from vd.issues where id = iid;
  if not found then raise exception 'Litige introuvable.'; end if;
  if i.status <> 'open' then return; end if;
  select * into b from vd.bookings where id = i.res_id;
  if ok then perform vd.give_back(b, who);
  elsif b.pay = 'authorized' and b.status = 'noshow' then update vd.bookings set pay = 'captured', captured_at = vd.ms() where id = b.id; end if;
  update vd.issues set status = case when ok then 'refunded' else 'refused' end, closed_by = who, closed_at = vd.ms(), answer = left(btrim(coalesce(decide.answer, '')), 500) where id = iid;
  perform vd.notify(i.user_id, case when ok then 'Ta demande est acceptée : ' || vd.fr(b.amount) || ' rendus.' else 'Ta demande a été refusée : ' || b.title end);
  perform vd.notify((select owner from vd.shops where id = i.shop_id), 'Problème ' || b.code || ' : Hopdurab a ' || case when ok then 'remboursé le client, ' || vd.fr(b.amount) || '.' else 'refusé le remboursement.' end);
  if btrim(coalesce(answer, '')) <> '' then perform vd.notify(i.user_id, 'Hopdurab : ' || left(btrim(answer), 500)); end if;
  perform vd.say(u, 'Problème ' || b.code || ' : ' || case when ok then 'remboursé' else 'refusé' end, b.id);
end $$;

-- ---------- Une action demandée par l'app ou par l'admin ----------
create or replace function vd.act(u vd.users, o jsonb) returns void language plpgsql as $$
declare
  k text := o ->> 'o'; i text := o ->> 'id'; p jsonb := coalesce(o -> 'p', '{}'::jsonb);
  d text := vd.today(); h text := vd.hm(); n bigint := vd.ms();
  s vd.shops; f vd.offers; b vd.bookings; j vd.bookings; g text := case when o ->> 'grp' is not null then vd.ident(o ->> 'grp') end; v vd.reviews; x vd.users; l jsonb; c text; q int; t text; hit int := 0;
  st vd.settings; a vd.abos; dd text; hit_new boolean; np numeric; tk vd.tickets; adm boolean;
begin
  select * into st from vd.settings;

  -- ===== Tout le monde =====
  if k = 'me' then
    update vd.users set
      name = case when p ? 'name' then coalesce(nullif(vd.txt(p, 'name', 40), ''), name) else name end,
      quarter = case when p ? 'quarter' then vd.txt(p, 'quarter', 60) else quarter end,
      diets = case when p ? 'diets' then vd.words(p -> 'diets', 4) else diets end,
      favs = case when p ? 'favs' then vd.words(p -> 'favs', 200) else favs end,
      alerts = case when p ? 'alerts' then vd.words(p -> 'alerts', 100) else alerts end,
      goal = case when p ? 'goal' then greatest(1, least(30, coalesce(vd.num(p, 'goal'), 4)))::int else goal end,
      g = case when p ? 'g' and jsonb_typeof(p -> 'g') = 'object' and length((p -> 'g')::text) < 500 then p -> 'g' else users.g end
    where id = u.id; return;
  elsif k = 'read' then update vd.messages set read = true where user_id = u.id and not read; return;
  -- 0.9.4 : l'assistance. « contact » est l'ancien formulaire : il ouvre aussi une demande.
  elsif k in ('help_new', 'contact') then
    t := vd.txt(p, 'text', 1000); c := coalesce(p ->> 'subj', 'autre');
    if k = 'contact' then
      i := 'c' || lower(vd.newcode(12)); c := case split_part(t, ' : ', 1) when 'Une réservation' then 'resa' when 'Mon compte' then 'compte' when 'Mon commerce' then 'commerce' else 'autre' end;
      t := btrim(regexp_replace(t, '^(Une réservation|Mon compte|Mon commerce|Autre chose) : ', ''));
    end if;
    if exists (select 1 from vd.tickets where id = i) then return; end if;
    if length(t) < 2 and p ->> 'photo' is null then raise exception 'Écris ton message.'; end if;
    if c not in ('resa', 'paie', 'compte', 'commerce', 'autre') then raise exception 'Choisis un sujet.'; end if;
    if (select count(*) from vd.tickets where user_id = u.id and created > n - 86400000) >= 5 then raise exception 'Tu as déjà ouvert 5 demandes aujourd''hui. Réessaie demain.'; end if;
    select * into b from vd.bookings where id = p ->> 'res' and user_id = u.id;
    insert into vd.tickets (id, user_id, subj, res_id, title, msgs, seen, created, upd) values (vd.ident(i), u.id, c, b.id, coalesce(b.title, ''),
      jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('team', false, 'who', vd.first(u.name), 'txt', t, 'photo', vd.photo(u, p ->> 'photo', o ->> 'photo', 'help', null), 'at', n))), n, n, n);
    perform vd.say(u, 'Assistance : nouvelle demande', i);
    perform vd.notify(z.id, 'Assistance : ' || vd.first(u.name) || ' vient d''écrire.') from vd.users z where z.role = 'admin' and z.status = 'active' and z.team in ('owner', 'manager', 'support') and z.id <> u.id; return;
  elsif k in ('help_msg', 'help_done', 'help_seen') then
    select * into tk from vd.tickets where id = i for update;
    adm := tk.user_id is distinct from u.id and vd.can(u, 'help');
    if tk.id is null or not (adm or tk.user_id = u.id) then raise exception 'Demande introuvable.'; end if;
    if k = 'help_seen' then update vd.tickets set seen = case when adm then seen else n end, tseen = case when adm then n else tseen end where id = i; return; end if;
    if k = 'help_done' then
      if not adm then
        if tk.status = 'done' or tk.ask is not null then return; end if;
        update vd.tickets set ask = n, upd = n, seen = n where id = i;
        perform vd.notify(z.id, 'Assistance : ' || vd.first(u.name) || ' demande à clôturer.') from vd.users z where z.role = 'admin' and z.status = 'active' and z.team in ('owner', 'manager', 'support') and z.id <> u.id; return;
      end if;
      update vd.tickets set status = case when (o ->> 'on')::boolean then 'done' else 'open' end, ask = null, upd = n where id = i;
      if (o ->> 'on')::boolean and tk.status = 'open' then perform vd.notify(tk.user_id, 'L''équipe Hopdurab a clôturé ta demande.'); end if;
      if adm then perform vd.say(u, 'Assistance : demande ' || case when (o ->> 'on')::boolean then 'terminée' else 'rouverte' end, i); end if; return;
    end if;
    t := vd.txt(o, 'text', 1000);
    if length(t) < 1 and o ->> 'pid' is null then raise exception 'Écris ton message.'; end if;
    if jsonb_array_length(tk.msgs) >= 200 or (not adm and (select count(*) from jsonb_array_elements(tk.msgs) m where not (m ->> 'team')::boolean and (m ->> 'at')::bigint > n - 3600000) >= 30) then raise exception 'Trop de messages dans cette demande. Ouvre-en une nouvelle plus tard.'; end if;
    -- Une seule notification tant que l'autre n'a pas lu
    hit_new := (tk.msgs -> -1 ->> 'team')::boolean is distinct from adm or (tk.msgs -> -1 ->> 'at')::bigint <= case when adm then tk.seen else tk.tseen end;
    -- Un nouveau message du client annule sa demande de clôture
    update vd.tickets set status = 'open', ask = case when adm then ask end, upd = n, seen = case when adm then seen else n end, tseen = case when adm then n else tseen end,
      msgs = msgs || jsonb_strip_nulls(jsonb_build_object('team', adm, 'who', vd.first(u.name), 'txt', t, 'photo', vd.photo(u, o ->> 'pid', o ->> 'photo', 'help', null), 'at', n)) where id = i;
    if adm then perform vd.say(u, 'Assistance : réponse envoyée', i); if hit_new then perform vd.notify(tk.user_id, 'L''équipe Hopdurab a répondu à ta demande.'); end if;
    elsif hit_new then perform vd.notify(z.id, 'Assistance : ' || vd.first(u.name) || ' vient d''écrire.') from vd.users z where z.role = 'admin' and z.status = 'active' and z.team in ('owner', 'manager', 'support') and z.id <> u.id; end if;
    return;
  elsif k = 'ref' then
    select * into x from vd.users where code = upper(btrim(coalesce(o ->> 'code', '')));
    if not found then raise exception 'Code de parrainage introuvable.'; end if;
    if x.id = u.id then raise exception 'C''est ton propre code.'; end if;
    if u.ref_by is not null then raise exception 'Tu as déjà été parrainé.'; end if;
    if (x.role = 'merchant') <> (u.role = 'merchant') then raise exception 'Ce code est pour un autre type de compte.'; end if;
    if x.ref_by = u.id then raise exception 'Vous êtes déjà parrain et filleul.'; end if;
    update vd.users set ref_by = x.id, credit = credit + case when u.role = 'merchant' then 1 else 0 end where id = u.id;
    if u.role = 'merchant' then update vd.users set credit = credit + 1 where id = x.id; end if;
    perform vd.notify(x.id, u.name || ' a utilisé ton code de parrainage.'); return;
  -- Notifications : seulement vers les services officiels d'Apple, Google, Mozilla et Microsoft
  elsif k = 'push_on' then
    t := coalesce(p ->> 'endpoint', '');
    if length(t) > 900 or t !~ '^https://(fcm[.]googleapis[.]com|updates[.]push[.]services[.]mozilla[.]com|([a-z0-9-]+[.])*push[.]apple[.]com|([a-z0-9-]+[.])*notify[.]windows[.]com)/'
      or coalesce(p ->> 'p256dh', '') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(p ->> 'auth', '') !~ '^[A-Za-z0-9_-]{16,40}$' then raise exception 'Cet appareil ne peut pas recevoir de notifications.'; end if;
    insert into vd.subs (endpoint, user_id, p256dh, auth, page, at) values (t, u.id, p ->> 'p256dh', p ->> 'auth', case when p ->> 'page' = 'site' then 'site' else 'app' end, n)
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, page = excluded.page, at = excluded.at;
    delete from vd.subs y where y.user_id = u.id and y.endpoint not in (select g.endpoint from vd.subs g where g.user_id = u.id order by g.at desc limit 8); return;
  elsif k = 'push_off' then delete from vd.subs y where y.endpoint = p ->> 'endpoint' and y.user_id = u.id; return;
  -- Fiche corrigée après une remarque de l'équipe : elle repart en vérification
  elsif k = 'shop_fix' then
    select * into s from vd.shops where id = i and owner = u.id and status = 'fix';
    if not found then raise exception 'Cette fiche n''attend pas de correction.'; end if;
    if coalesce(p ->> 'siret', '') !~ '^[0-9]{14}$' then raise exception 'Le SIRET doit faire 14 chiffres.'; end if;
    perform vd.shop_patch(i, p);
    update vd.shops set siret = p ->> 'siret', iban_end = coalesce(nullif(vd.txt(p, 'ibanEnd', 4), ''), iban_end), status = 'pending', why = '' where id = i;
    perform vd.say(u, 'Fiche corrigée : ' || s.name, i); return;
  -- Demande d'espace commerçant : ouverte à tout compte, invisible des clients tant que l'équipe n'a pas validé
  elsif k = 'shop_new' then
    if exists (select 1 from vd.shops where id = i and owner = u.id) then return; end if;
    if u.role = 'client' and exists (select 1 from vd.shops where owner = u.id and status <> 'refused') then raise exception 'Ta demande est déjà en cours de vérification.'; end if;
    if (select count(*) from vd.shops where owner = u.id) >= (case when u.role = 'client' then 4 else 10 end) then raise exception 'Nombre de commerces maximum atteint.'; end if;
    if vd.txt(p, 'name', 50) = '' then raise exception 'Indique le nom du commerce.'; end if;
    if vd.txt(p, 'addr', 120) = '' then raise exception 'Indique l''adresse du commerce.'; end if;
    if coalesce(p ->> 'siret', '') !~ '^[0-9]{14}$' then raise exception 'Le SIRET doit faire 14 chiffres.'; end if;
    if p ->> 'cat' not in ('boul', 'patis', 'pizza', 'trait', 'fruit', 'bouch', 'epic', 'fleur', 'autre') then raise exception 'Catégorie inconnue.'; end if;
    insert into vd.shops (id, owner, name, cat, addr, siret, iban_end, created)
    values (vd.ident(i), u.id, vd.txt(p, 'name', 50), p ->> 'cat', vd.txt(p, 'addr', 120), p ->> 'siret', vd.txt(p, 'ibanEnd', 4), n);
    perform vd.say(u, 'Demande d''inscription : ' || vd.txt(p, 'name', 50), i);
    if p ? 'lat' then perform vd.shop_patch(i, p); end if; perform vd.shop_pay(i, p);
    if p ? 'photo' then select * into s from vd.shops where id = i; perform vd.shop_photo(u, s, p ->> 'photo', o ->> 'photo'); end if; return;
  end if;

  -- ===== Tout le monde : acheter, noter, signaler, quel que soit le rôle du compte =====
  if k in ('book', 'cancel', 'uncancel', 'coming', 'review', 'unreview', 'issue', 'abo', 'abo_set', 'abo_end', 'wait') then
    if k = 'book' then
      if exists (select 1 from vd.bookings where id = o -> 'lines' -> 0 ->> 'id' and user_id = u.id) then return; end if;
      if jsonb_typeof(o -> 'lines') <> 'array' or jsonb_array_length(o -> 'lines') not between 1 and 10 then raise exception 'Réservation invalide.'; end if;
      if (select count(*) from vd.bookings where user_id = u.id and status = 'pending') >= 20 then raise exception 'Tu as déjà beaucoup de réservations en cours.'; end if;
      -- 5.0 : un robot qui crée des comptes ne peut pas vider les vitrines
      if u.created > n - 86400000 and (select coalesce(sum(qty), 0) from vd.bookings where user_id = u.id and status = 'pending') + (select coalesce(sum(vd.num(value, 'qty')), 0) from jsonb_array_elements(o -> 'lines')) > 6 then raise exception 'Ton compte est tout neuf : 6 paniers au plus le premier jour.'; end if;
      c := o ->> 'code';
      for l in select value from jsonb_array_elements(o -> 'lines') loop
        select * into f from vd.offers where id = l ->> 'offer' and not gone;
        if not found then raise exception 'Cette offre n''est plus disponible.'; end if;
        if s.id is null then
          select * into s from vd.shops where id = f.shop_id;
          if vd.inshop(u.id, s.id) then raise exception 'Tu ne peux pas acheter dans ton propre commerce.'; end if;
          dd := f.day;
          if s.status <> 'active' or vd.closed(s, dd) then raise exception 'Cette offre n''est plus disponible.'; end if;
          -- Déjà une réservation ce soir dans ce commerce, à la même heure : on la complète. Un seul paiement, un seul code.
          select * into j from vd.bookings y where y.user_id = u.id and y.shop_id = s.id and y.day = dd and y.kind = f.kind and y.abo is null and y.status = 'pending' and y.pay = 'authorized' and (dd > d or y.t_to > h)
            and not exists (select 1 from jsonb_array_elements(o -> 'lines') w join vd.offers z on z.id = w ->> 'offer' where z.t_from > y.t_from or z.t_to < y.t_to) order by y.created, y.id limit 1;
          if j.id is not null then
            c := j.code; g := coalesce(j.grp, j.id); update vd.bookings set grp = g where id = j.id and grp is null;
            o := o || jsonb_build_object('from', j.t_from, 'to', j.t_to, 'method', j.method);
          end if;
          while j.id is null and (c is null or c !~ '^[A-Z2-9]{4}$' or exists (select 1 from vd.bookings where shop_id = s.id and day = dd and code = c)) loop c := vd.newcode(4); end loop;
        elsif s.id <> f.shop_id or f.day <> dd then raise exception 'Réservation invalide.'; end if;
        if f.open_at > n and not exists (select 1 from vd.users where id = u.id and alerts ? s.id) then raise exception 'Ce panier est réservé aux abonnés pour l''instant.'; end if;
        q := vd.num(l, 'qty')::int;
        if not (case when f.kind = 'cmd' then vd.before21(f.day) else f.day = d and f.t_to > h end) or q is null or q < 1 or f.qty < q then raise exception 'Cette offre n''est plus disponible.'; end if;
        t := case when vd.is_hm(o ->> 'from') and o ->> 'from' >= f.t_from and o ->> 'from' < f.t_to then o ->> 'from' else f.t_from end;
        update vd.offers set qty = qty - q where id = f.id;
        insert into vd.bookings (id, user_id, shop_id, offer_id, title, price, old, qty, code, grp, day, t_from, t_to, method, amount, com, created, kind)
        values (vd.ident(l ->> 'id'), u.id, s.id, f.id, f.title, f.price, f.old, q, c, g, dd, t,
          case when vd.is_hm(o ->> 'to') and o ->> 'to' <= f.t_to and o ->> 'to' > t then o ->> 'to' else f.t_to end,
          case when o ->> 'method' = 'applepay' then 'applepay' else 'card' end, round(f.price * q, 2), case when f.kind = 'cmd' then st.com_cmd else st.commission end, n, f.kind);
        delete from vd.waits where offer_id = f.id and user_id = u.id;
      end loop;
      perform vd.notify(s.owner, case when dd > d then 'Nouvelle commande pour le ' || right(dd, 2) || '/' || substr(dd, 6, 2) || ' : code ' else 'Nouvelle réservation : code ' end || c); return;
    elsif k in ('cancel', 'uncancel', 'coming') then
      select * into b from vd.bookings where id = i and user_id = u.id;
      if not found then raise exception 'Réservation introuvable.'; end if;
      if k = 'cancel' then
        if b.status = 'cancelled' then return; end if;
        if b.kind = 'cmd' then if b.status <> 'pending' or not vd.before21(b.day) then raise exception 'Ta commande est déjà en préparation : elle ne peut plus être annulée.'; end if;
        elsif b.status <> 'pending' or b.day <> d or h >= b.t_from then raise exception 'Le créneau a commencé : cette réservation ne peut plus être annulée.'; end if;
        update vd.abos set left_n = left_n + 1 where id = b.abo; -- panier de la semaine : la semaine est reportée
        update vd.bookings set status = 'cancelled', cancelled_by = 'me', cancelled_at = n, pay = 'released' where id = i;
        update vd.offers set qty = least(999, qty + b.qty) where id = b.offer_id;
        perform vd.freed(b.offer_id);
        perform vd.notify((select owner from vd.shops where id = b.shop_id), 'Réservation annulée par le client : ' || b.title);
      elsif k = 'uncancel' then
        if b.status = 'pending' then return; end if;
        if b.status <> 'cancelled' or b.cancelled_by <> 'me' or n - b.cancelled_at > 120000 or (b.day = d and b.t_to <= h) then raise exception 'Cette annulation est définitive.'; end if;
        update vd.offers set qty = qty - b.qty where id = b.offer_id and not gone and qty >= b.qty;
        if not found then raise exception 'L''offre n''est plus disponible.'; end if;
        update vd.abos set left_n = left_n - 1 where id = b.abo and left_n > 0;
        update vd.bookings set status = 'pending', cancelled_by = null, cancelled_at = null, pay = 'authorized' where id = i;
      else update vd.bookings set coming = case when (o ->> 'on')::boolean then n end where id = i and status = 'pending'; end if;
      return;
    elsif k = 'review' then
      select * into b from vd.bookings where id = p ->> 'resId' and user_id = u.id;
      if not found or b.status <> 'done' or n - coalesce(b.done_at, b.created) > 172800000 then raise exception 'Tu peux noter un retrait pendant 48 heures.'; end if;
      if vd.inshop(u.id, b.shop_id) then raise exception 'Tu ne peux pas noter ton propre commerce.'; end if;
      insert into vd.reviews (id, shop_id, user_id, res_id, stars, tags, txt, name, at)
      select vd.ident(i), b.shop_id, u.id, b.id, greatest(1, least(5, vd.num(p, 'stars')))::int,
        (select coalesce(jsonb_agg(y), '[]'::jsonb) from (select left(y, 40) y from jsonb_array_elements_text(coalesce(p -> 'tags', '[]'::jsonb)) y limit 6) z), vd.txt(p, 'text', 300), u.name, n
      on conflict (res_id) do nothing; return;
    elsif k = 'unreview' then delete from vd.reviews where id = i and user_id = u.id and n - at < 600000; return;
    elsif k = 'issue' then
      select * into b from vd.bookings where id = p ->> 'resId' and user_id = u.id;
      if not found or b.pay not in ('authorized', 'captured') or not (
        (b.status = 'pending' and (b.day < d or h >= b.t_from)) or (b.status in ('done', 'noshow') and n - coalesce(b.done_at, b.captured_at, b.created) < 172800000))
        then raise exception 'Cette réservation ne peut plus être signalée.'; end if;
      if p ->> 'reason' not in ('closed', 'wrong', 'bad', 'allerg', 'other') then raise exception 'Choisis le type de problème.'; end if;
      insert into vd.issues (id, res_id, shop_id, user_id, reason, txt, photo, at)
      values (vd.ident(i), b.id, b.shop_id, u.id, p ->> 'reason', vd.txt(p, 'text', 500), vd.photo(u, p ->> 'photo', o ->> 'photo', 'issue', b.shop_id), n)
      on conflict (res_id) do nothing;
      perform vd.notify((select owner from vd.shops where id = b.shop_id), 'Un client signale un problème : ' || b.title || '. Donne ton avis, Hopdurab décide.');
      perform vd.say(u, 'Problème signalé : ' || b.code, b.id); return;
    -- Panier de la semaine : quatre semaines réglées en une fois, puis reconduites tant que le client ne l'arrête pas
    elsif k = 'abo' then
      if exists (select 1 from vd.abos where id = i and user_id = u.id) then return; end if;
      select z.* into s from vd.shops z join vd.scheds y on y.shop_id = z.id where y.id = o ->> 'sched' and y.active and coalesce((y.tpl ->> 'abo')::boolean, false) and z.status = 'active';
      q := vd.num(o, 'dow')::int; select y.tpl into l from vd.scheds y where y.id = o ->> 'sched' and y.days @> to_jsonb(q);
      if s.id is null or l is null then raise exception 'Ce panier de la semaine n''est plus proposé.'; end if;
      if vd.inshop(u.id, s.id) then raise exception 'Tu ne peux pas acheter dans ton propre commerce.'; end if;
      if exists (select 1 from vd.abos where user_id = u.id and sched_id = o ->> 'sched' and dow = q) then raise exception 'Tu as déjà ce panier de la semaine.'; end if;
      if (select count(*) from vd.abos where sched_id = o ->> 'sched' and dow = q) >= vd.num(l, 'qty') then raise exception 'Ce panier de la semaine est complet.'; end if;
      if (select count(*) from vd.abos where user_id = u.id) >= 10 then raise exception 'Tu as déjà beaucoup de paniers de la semaine.'; end if;
      insert into vd.abos (id, user_id, shop_id, sched_id, dow, title, price, created) values (vd.ident(i), u.id, s.id, o ->> 'sched', q, l ->> 'title', round(vd.num(l, 'price'), 2), n);
      perform vd.notify(s.owner, 'Nouveau panier de la semaine : ' || (l ->> 'title')); return;
    elsif k = 'abo_set' then update vd.abos set renew = (o ->> 'on')::boolean where id = i and user_id = u.id; return;
    elsif k = 'abo_end' then select * into a from vd.abos where id = i and user_id = u.id; if a.id is not null then perform vd.abo_end(a, 'Panier de la semaine arrêté.'); end if; return;
    elsif k = 'wait' then
      if (o ->> 'on')::boolean then insert into vd.waits select id, u.id from vd.offers where id = i and not gone and day = d on conflict do nothing;
      else delete from vd.waits where offer_id = i and user_id = u.id; end if; return;
    end if;

  -- ===== Commerçant, ou membre de l'équipe Hopdurab dans son propre commerce =====
  elsif k not like 'adm%' then
    -- Hopdurab Pro : 30 jours offerts une seule fois, puis de mois en mois. Une seule formule pour toutes les boutiques du compte.
    if k = 'pro' then
      if (o ->> 'on')::boolean then
        if not exists (select 1 from vd.shops where owner = u.id and status = 'active') then raise exception 'Ton commerce doit d''abord être validé.'; end if;
        if u.pro_on and u.pro_until > n then return; end if;
        update vd.users set pro_on = true, pro_since = coalesce(pro_since, n), pro_paid = pro_paid + case when pro_since is not null and coalesce(pro_until, 0) < n then 1 else 0 end,
          pro_until = case when coalesce(pro_until, 0) > n then pro_until else n + 30 * 86400000::bigint end where id = u.id;
        perform vd.say(u, 'Hopdurab Pro activé', u.id::text);
      else update vd.users set pro_on = false where id = u.id and pro_on; perform vd.say(u, 'Hopdurab Pro arrêté', u.id::text); end if; return;
    -- Un employé accepte ou refuse l'invitation reçue sur son e-mail
    elsif k = 'join' then raise exception 'Le code d''équipe n''existe plus : demande une invitation par e-mail à ton patron.';
    elsif k in ('inv_yes', 'inv_no') then
      select z.* into s from vd.shops z join vd.invites y on y.shop_id = z.id where y.id = i and y.email = lower(u.email) and y.at > n - 7 * 86400000::bigint;
      if s.id is null then raise exception 'Cette invitation n''est plus valable.'; end if;
      if k = 'inv_yes' then
        if s.owner = u.id then raise exception 'C''est ton propre commerce.'; end if;
        if (select count(*) from vd.staff where shop_id = s.id) >= (case when vd.ispro(s.owner) then 30 else 2 end) then raise exception 'Cette équipe est complète.'; end if;
        insert into vd.staff (user_id, shop_id, at, can) select u.id, s.id, n, y.can from vd.invites y where y.id = i on conflict (user_id, shop_id) do nothing;
      end if;
      delete from vd.invites where id = i; perform vd.notify(s.owner, u.name || case when k = 'inv_yes' then ' a rejoint ton équipe : ' else ' a refusé ton invitation : ' end || s.name); return;
    elsif k = 'leave' then
      for s in select z.* from vd.shops z join vd.staff t on t.shop_id = z.id where t.user_id = u.id and (i is null or z.id = i) loop perform vd.notify(s.owner, u.name || ' a quitté ton équipe : ' || s.name); end loop;
      delete from vd.staff where user_id = u.id and (i is null or shop_id = i); return;
    end if;

    -- À partir d'ici, il faut posséder le commerce concerné
    if k in ('boost', 'boostfree', 'pro_x', 'shop_ph', 'pro_msg', 'pro_out', 'pro_boost', 'kit', 'team_inv', 'team_uninv', 'team_can') then select * into s from vd.shops where id = i and owner = u.id;
    elsif k = 'shop_set' then select * into s from vd.shops where id = i and vd.allow(u, id, 'fiche');
    elsif k = 'prop_no' then select * into s from vd.shops where id = i and vd.allow(u, id, 'publier');
    elsif k = 'gift' then select * into s from vd.shops where id = i and vd.allow(u, id, 'scan');
    elsif k = 'loss_add' then select * into s from vd.shops where id = p ->> 'shopId' and owner = u.id;
    elsif k = 'loss_del' then select z.* into s from vd.shops z join vd.losses y on y.shop_id = z.id where y.id = i and z.owner = u.id;
    elsif k = 'offer_new' then select * into s from vd.shops where id = p ->> 'shopId' and vd.allow(u, id, 'publier');
    elsif k = 'sched_new' then select * into s from vd.shops where id = p ->> 'shopId' and vd.allow(u, id, 'publier');
    elsif k in ('sched_set', 'sched_del') then select z.* into s from vd.shops z join vd.scheds y on y.shop_id = z.id where y.id = i and vd.allow(u, z.id, 'publier');
    elsif k in ('offer_qty', 'offer_del', 'offer_last') then
      select z.* into s from vd.shops z join vd.offers y on y.shop_id = z.id where y.id = i and (vd.allow(u, z.id, 'publier') or k = 'offer_qty' and vd.allow(u, z.id, 'stock')); select * into f from vd.offers where id = i;
    -- Un retrait se valide avec le code du client, jamais sans
    elsif k = 'done' then select z.* into s from vd.shops z where z.id = coalesce(o ->> 'shop', (select y.shop_id from vd.bookings y where y.id = i)) and vd.allow(u, z.id, 'scan');
    elsif k in ('undone', 'mcancel', 'unmcancel') then
      select z.* into s from vd.shops z join vd.bookings y on y.shop_id = z.id where y.id = i and (z.owner = u.id or y.day = d and vd.allow(u, z.id, case when k = 'undone' then 'scan' else 'annuler' end)); select * into b from vd.bookings where id = i;
    elsif k in ('reply', 'report') then
      select z.* into s from vd.shops z join vd.reviews y on y.shop_id = z.id where y.id = i and vd.allow(u, z.id, 'avis');
    elsif k in ('issue_ok', 'issue_say') then select z.* into s from vd.shops z join vd.issues y on y.shop_id = z.id where y.id = i and vd.allow(u, z.id, 'avis');
    else raise exception 'Action non autorisée.'; end if;
    if s.id is null then raise exception 'Ce commerce n''est pas le tien.'; end if;

    if k in ('pro_x', 'pro_msg', 'pro_boost', 'kit', 'loss_add', 'gift') and not vd.ispro(s.owner) then raise exception 'Il faut Hopdurab Pro pour ça.'; end if;

    if k = 'shop_set' then perform vd.shop_patch(i, p); if s.owner = u.id then perform vd.shop_pay(i, p); end if;
    -- Une photo de vitrine, sans Pro
    elsif k = 'shop_ph' then
      if vd.ispro(s.owner) then raise exception 'Avec Pro, tes photos se changent dans « Ma page ».'; end if; perform vd.shop_photo(u, s, p ->> 'photo', o ->> 'photo');
    -- Équipe : inviter, changer les accès, annuler une invitation
    elsif k = 'team_inv' then
      c := lower(btrim(coalesce(o ->> 'email', ''))); if c !~ '^[^@[:space:]<>"]+@[^@[:space:]<>"]+[.][a-z]{2,}$' or length(c) > 200 then raise exception 'Cet e-mail n''est pas bon.'; end if;
      if c = lower(u.email) then raise exception 'C''est ton propre e-mail.'; end if;
      if exists (select 1 from vd.staff t join vd.users y on y.id = t.user_id where t.shop_id = s.id and lower(y.email) = c) then raise exception 'Cette personne est déjà dans ton équipe.'; end if;
      delete from vd.invites where shop_id = s.id and at < n - 7 * 86400000::bigint;
      if (select count(*) from vd.staff where shop_id = s.id) + (select count(*) from vd.invites where shop_id = s.id and email <> c) >= (case when vd.ispro(s.owner) then 30 else 2 end) then
        raise exception '%', case when vd.ispro(s.owner) then 'Cette équipe est complète.' else 'Deux employés sont gratuits. Pour en ajouter, il faut Hopdurab Pro.' end; end if;
      if (select count(*) from vd.mails where user_id = u.id and kind = 'invite' and at > n - 86400000) >= 15 then raise exception 'Trop d''invitations aujourd''hui. Réessaie demain.'; end if;
      insert into vd.invites (id, shop_id, email, can, at) values ('i' || replace(gen_random_uuid()::text, '-', ''), s.id, c, vd.cans(o -> 'can'), n) on conflict (shop_id, email) do update set can = excluded.can, at = excluded.at;
      perform vd.notify(y.id, u.name || ' t''invite dans l''équipe de ' || s.name || '. Touche pour répondre.') from vd.users y where lower(y.email) = c and y.status = 'active';
      insert into vd.mails (user_id, email, kind, shop, why, at) values (u.id, c, 'invite', s.name, u.name, n); perform vd.wake();
    elsif k = 'team_uninv' then delete from vd.invites where shop_id = s.id and email = lower(btrim(coalesce(o ->> 'email', '')));
    elsif k = 'team_can' then update vd.staff set can = vd.cans(o -> 'can') where shop_id = s.id and user_id::text = o ->> 'user';
    -- Page vitrine et carte de fidélité
    elsif k = 'prop_no' then update vd.shops set prop_no = d, prop_key = null where id = s.id;
    elsif k = 'pro_x' then
      l := s.x;
      if p ? 'priv' then if coalesce(vd.num(p, 'priv'), -1) not in (0, 10, 15, 30) then raise exception 'Choisis 10, 15 ou 30 minutes.'; end if; update vd.shops set priv = vd.num(p, 'priv')::int where id = i; end if;
      if p ? 'story' then l := l || jsonb_build_object('story', vd.txt(p, 'story', 500)); end if;
      if p ? 'link' then
        t := vd.txt(p, 'link', 200); if t <> '' and t !~ '^https://[a-zA-Z0-9.-]+[.][a-zA-Z]{2,}(/[^[:space:]<>"]*)?$' then raise exception 'Le lien doit commencer par https://'; end if;
        l := l || jsonb_build_object('link', t);
      end if;
      if p ? 'photos' then
        if jsonb_typeof(p -> 'photos') <> 'array' or jsonb_array_length(p -> 'photos') > 3 then raise exception 'Trois photos au plus.'; end if;
        for c in select jsonb_array_elements_text(p -> 'photos') loop perform vd.photo(u, c, o -> 'photos' ->> c, 'offer', s.id); end loop;
        l := l || jsonb_build_object('photos', (select coalesce(jsonb_agg(ph.id), '[]'::jsonb) from vd.photos ph where ph.shop_id = s.id and ph.kind = 'offer' and p -> 'photos' ? ph.id));
      end if;
      if p ? 'fid' then
        l := l || jsonb_build_object('fid', vd.fid_set(s.x -> 'fid', p -> 'fid', n));
      end if;
      update vd.shops set x = l where id = i;
    -- Message aux abonnés : un par jour
    elsif k = 'pro_msg' then
      t := vd.txt(o, 'text', 140); if length(t) < 5 then raise exception 'Écris ton message.'; end if;
      if s.status <> 'active' then raise exception 'Ton commerce doit d''abord être validé.'; end if;
      if s.msg_at is not null and to_char(to_timestamp(s.msg_at / 1000.0) at time zone st.tz, 'YYYY-MM-DD') = d then raise exception 'Un seul message par jour. Réessaie demain.'; end if;
      for x in select * from vd.users where status = 'active' and id <> u.id and alerts ? s.id loop perform vd.notify(x.id, s.name || ' te dit : ' || t); hit := hit + 1; end loop;
      if hit = 0 then raise exception 'Personne ne te suit encore.'; end if;
      update vd.shops set msg_at = n where id = i; perform vd.say(u, 'Message de ' || s.name || ' à ' || hit || ' abonnés : ' || t, i);
    elsif k = 'pro_out' then perform vd.notify(t.user_id, s.name || ' a retiré ton accès à son équipe.') from vd.staff t where t.shop_id = s.id and t.user_id::text = o ->> 'user'; delete from vd.staff where shop_id = s.id and user_id::text = o ->> 'user';
    -- Quatre soirs de Boost compris par mois
    elsif k = 'pro_boost' then
      if s.status <> 'active' then raise exception 'Ton commerce doit d''abord être validé.'; end if;
      if s.boost then return; end if;
      q := case when split_part(u.pro_b, ':', 1) = left(d, 7) then split_part(u.pro_b, ':', 2)::int else 0 end;
      if q >= 4 then raise exception 'Tes quatre soirs de Boost du mois sont utilisés.'; end if;
      update vd.users set pro_b = left(d, 7) || ':' || (q + 1) where id = u.id;
      update vd.shops set boost = true, boost_until = (extract(epoch from ((d::date + 1)::timestamp at time zone st.tz)) * 1000)::bigint where id = i;
    -- Kit imprimé : une fois par an et par boutique, après le mois offert
    elsif k = 'kit' then
      if u.pro_paid < 1 then raise exception 'Le kit part après ton mois offert.'; end if;
      if s.kit_at > n - 365 * 86400000::bigint then raise exception 'Ton kit de l''année est déjà demandé.'; end if;
      update vd.shops set kit_at = n where id = i; perform vd.say(u, 'Kit imprimé à envoyer : ' || s.name || ', ' || s.addr, i);
      for x in select * from vd.users where role = 'admin' and status = 'active' and team in ('owner', 'manager') loop perform vd.notify(x.id, 'Kit imprimé à envoyer : ' || s.name || ', ' || s.addr); end loop;
    elsif k = 'loss_add' then
      q := vd.num(p, 'qty')::int;
      if vd.txt(p, 'title', 60) = '' or q is null or q not between 1 and 999 or not coalesce(vd.num(p, 'cost') between 0 and 2000, false) or not vd.is_day(p ->> 'day') or p ->> 'day' > d then raise exception 'Remplis le produit, la quantité et le prix.'; end if;
      if (select count(*) from vd.losses where shop_id = s.id and day = p ->> 'day') >= 60 then raise exception 'Trop de lignes pour ce jour.'; end if;
      insert into vd.losses (id, shop_id, day, title, qty, cost, at) values (vd.ident(i), s.id, p ->> 'day', vd.txt(p, 'title', 60), q, round(vd.num(p, 'cost'), 2), n) on conflict (id) do nothing;
    elsif k = 'loss_del' then delete from vd.losses where id = i;
    -- Cadeau de fidélité remis au comptoir
    elsif k = 'gift' then
      select * into x from vd.users where id::text = o ->> 'user'; q := (s.x -> 'fid' ->> 'n')::int;
      if x.id is null or q is null or not (s.x -> 'fid' ->> 'on')::boolean or vd.stamps(s, x.id) < q then raise exception 'Cette carte n''est pas encore complète.'; end if;
      insert into vd.gifts (shop_id, user_id, n, gift, at) values (s.id, x.id, q, s.x -> 'fid' ->> 'gift', n);
      perform vd.notify(x.id, s.name || ' t''a remis ton cadeau de fidélité : ' || (s.x -> 'fid' ->> 'gift') || '.');
    elsif k = 'boost' then update vd.shops set boost = (o ->> 'on')::boolean and status = 'active', boost_until = null where id = i;
      perform vd.say(u, case when (o ->> 'on')::boolean then 'Boost activé : ' else 'Boost arrêté : ' end || s.name, i);
    elsif k = 'boostfree' then
      update vd.users set credit = credit - 1 where id = u.id and credit > 0;
      if not found then raise exception 'Tu n''as plus de mois offert.'; end if;
      update vd.shops set boost = true, boost_until = n + 30 * 86400000::bigint where id = i;
    elsif k = 'offer_new' then
      if s.status not in ('active', 'pending') then raise exception 'Ce commerce est suspendu.'; end if;
      dd := case when coalesce(p ->> 'kind' = 'cmd', false) then case when vd.is_day(p ->> 'day') and p ->> 'day' between vd.next_day() and to_char(vd.loc() + interval '7 days', 'YYYY-MM-DD') then p ->> 'day' else vd.next_day() end else d end;
      if dd > d and not vd.before21(dd) then raise exception 'Trop tard pour demain : les commandes ferment à 21 h.'; end if;
      if vd.closed(s, dd) then raise exception 'Ton commerce est fermé : rouvre-le pour publier.'; end if;
      select * into f from vd.offers where id = p ->> 'id';
      if found then
        if f.shop_id <> s.id then raise exception 'Identifiant invalide.'; end if;
        update vd.offers set gone = false where id = f.id; return;
      end if;
      if dd = d and p ->> 'to' <= h then raise exception 'Ce créneau est déjà passé : choisis une heure de fin plus tard.'; end if;
      if (select count(*) from vd.offers where shop_id = s.id and day = dd and not gone) >= 60 then raise exception 'Trop d''offres publiées aujourd''hui.'; end if;
      perform vd.photo(u, p ->> 'photo', o ->> 'photo', 'offer', s.id);
      perform vd.put_offer(s, p, dd);
    elsif k = 'offer_qty' then
      update vd.offers set qty = greatest(0, least(99, qty + coalesce(vd.num(o, 'dq'), 0)::int)) where id = i;
      if vd.num(o, 'dq') > 0 then perform vd.freed(i); end if;
    elsif k = 'offer_del' then update vd.offers set gone = true where id = i;
    -- 0.9 : la dernière chance. Une seule fois par offre, dans la dernière heure, et toujours vers le bas.
    elsif k = 'offer_last' then
      np := round(vd.num(o, 'price'), 2);
      if s.status <> 'active' or f.gone or f.kind <> 'soir' or f.day <> d or f.t_to <= h or f.qty < 1 then raise exception 'Cette offre n''est plus en vente.'; end if;
      if f.last_at is not null then raise exception 'Le prix a déjà baissé une fois ce soir.'; end if;
      if f.t_to > '01:00' and to_char(f.t_to::time - interval '60 minutes', 'HH24:MI') > h then raise exception 'La dernière chance s''ouvre une heure avant la fin.'; end if;
      if np is null or np <= 0 or np >= f.price then raise exception 'Le nouveau prix doit être plus bas.'; end if;
      update vd.offers set price0 = price, price = np, last_at = vd.ms(), open_at = null where id = i; delete from vd.waits where offer_id = i;
      for x in select * from vd.users y where y.status = 'active' and y.id <> u.id and (y.alerts ? s.id or exists (select 1 from jsonb_array_elements_text(y.alerts) mot where vd.want(mot, s, jsonb_build_object('cat', f.cat, 'price', np, 'to', f.t_to, 'tags', f.tags, 'title', f.title))))
          and not exists (select 1 from vd.bookings q where q.offer_id = i and q.user_id = y.id)
          and not exists (select 1 from vd.messages m where m.user_id = y.id and m.at > vd.ms() - 1800000 and m.txt like '% baisse encore le prix : %' and strpos(m.txt, s.name) = 1) loop
        perform vd.notify(x.id, s.name || ' baisse encore le prix : ' || f.title, f.id);
      end loop;
    elsif k = 'done' then
      c := upper(btrim(coalesce(o ->> 'code', ''))); if c = '' then raise exception 'Il faut le code du client pour remettre le panier.'; end if;
      update vd.bookings set status = 'done', done_at = n, pay = case when pay = 'authorized' then 'captured' else pay end, captured_at = n where shop_id = s.id and code = c and day = d and status = 'pending';
      if not found then
        if exists (select 1 from vd.bookings where shop_id = s.id and code = c and day = d and status = 'done') then raise exception 'Ce panier est déjà remis.'; end if;
        raise exception 'Aucun panier à remettre aujourd''hui avec ce code.';
      end if;
    elsif k = 'undone' then
      if b.status = 'done' and n - b.done_at < 300000 and b.t_to > h and not exists (select 1 from vd.reviews where res_id = i) then
        update vd.bookings set status = 'pending', done_at = null, pay = 'authorized', captured_at = null where id = i;
      elsif b.status <> 'pending' then raise exception 'Trop tard pour annuler cette action.'; end if;
    elsif k = 'mcancel' then
      if b.status = 'cancelled' then return; end if;
      if b.status <> 'pending' then raise exception 'Cette réservation ne peut plus être annulée.'; end if;
      perform vd.give_back(b, 'shop'); update vd.abos set left_n = left_n + 1 where id = b.abo;
      perform vd.notify(b.user_id, s.name || ' a annulé ta réservation : rien n''a été prélevé.');
    elsif k = 'unmcancel' then
      if b.status = 'cancelled' and b.cancelled_by = 'shop' and n - b.cancelled_at < 120000 then
        update vd.bookings set status = 'pending', cancelled_by = null, cancelled_at = null, pay = 'authorized' where id = i;
        update vd.abos set left_n = left_n - 1 where id = b.abo and left_n > 0;
        perform vd.notify(b.user_id, s.name || ' a rétabli ta réservation.');
      elsif b.status <> 'pending' then raise exception 'Trop tard pour annuler cette action.'; end if;
    elsif k = 'reply' then update vd.reviews set reply = nullif(vd.txt(o, 'text', 300), ''), reply_at = n where id = i;
    elsif k = 'report' then
      update vd.reviews set reported = true, kept = false where id = i and not kept;
      perform vd.say(u, 'Avis signalé par ' || s.name, i);
    -- 7.0 : le commerce donne son avis, Hopdurab décide. Rien n'est remboursé ici.
    elsif k in ('issue_ok', 'issue_say') then
      select say is null into hit_new from vd.issues where id = i and status = 'open'; if not found then raise exception 'Hopdurab a déjà décidé.'; end if;
      update vd.issues set say = coalesce((o ->> 'ok')::boolean, k = 'issue_ok'), say_txt = vd.txt(o, 'text', 300), say_at = n, say_by = u.name where id = i;
      if hit_new then for x in select * from vd.users where role = 'admin' and status = 'active' loop if vd.can(x, 'reviews') and not vd.inshop(x.id, s.id) then perform vd.notify(x.id, s.name || ' a répondu à un problème : à toi de décider.'); end if; end loop; end if;
    elsif k = 'sched_new' then
      if (select count(*) from vd.scheds where shop_id = s.id) >= 30 then raise exception 'Trop de paniers programmés.'; end if;
      if not vd.is_hm(p ->> 'at') or jsonb_typeof(p -> 'days') <> 'array' or jsonb_typeof(p -> 'tpl') <> 'object' or length((p -> 'tpl')::text) > 3000 then raise exception 'Programmation invalide.'; end if;
      perform vd.fresh(p -> 'tpl', d);
      if not vd.is_hm(p -> 'tpl' ->> 'from') or not vd.is_hm(p -> 'tpl' ->> 'to') or vd.num(p -> 'tpl', 'price') is null or vd.num(p -> 'tpl', 'old') is null then raise exception 'Programmation invalide.'; end if;
      perform vd.photo(u, p -> 'tpl' ->> 'photo', o ->> 'photo', 'offer', s.id);
      insert into vd.scheds (id, shop_id, tpl, days, at, active, last)
      values (vd.ident(i), s.id, (p -> 'tpl') || jsonb_build_object('tags', vd.words(p -> 'tpl' -> 'tags', 4), 'allerg', vd.words(p -> 'tpl' -> 'allerg', 14)),
        (select coalesce(jsonb_agg(y), '[]'::jsonb) from (select distinct y::int y from jsonb_array_elements_text(p -> 'days') y where y ~ '^[0-6]$') z), p ->> 'at', coalesce((p ->> 'on')::boolean, true), '')
      on conflict (id) do nothing;
    elsif k = 'sched_set' then update vd.scheds set active = coalesce((o ->> 'on')::boolean, active), tpl = case when o ? 'abo' and coalesce(tpl ->> 'kind', '') <> 'cmd' then tpl || jsonb_build_object('abo', (o ->> 'abo')::boolean) else tpl end where id = i;
    elsif k = 'sched_del' then
      for a in select * from vd.abos where sched_id = i loop perform vd.abo_end(a, s.name || ' ne propose plus ton panier de la semaine.'); end loop; delete from vd.scheds where id = i;
    end if;
    return;

  -- ===== Équipe Hopdurab =====
  elsif u.role = 'admin' then
    if k in ('adm_shop', 'adm_shop_edit', 'adm_offer_del', 'adm_boost') then
      if not vd.can(u, 'shops') then raise exception 'Ton rôle ne permet pas cette action.'; end if;
      if k = 'adm_offer_del' then
        select * into f from vd.offers where id = i;
        if not found then raise exception 'Offre introuvable.'; end if;
        perform vd.not_mine(u, f.shop_id); update vd.offers set gone = true where id = i;
        perform vd.say(u, 'Offre retirée : ' || f.title, f.shop_id);
        perform vd.notify((select owner from vd.shops where id = f.shop_id), 'Hopdurab a retiré ton offre : ' || f.title); return;
      end if;
      select * into s from vd.shops where id = i;
      if not found then raise exception 'Commerce introuvable.'; end if;
      perform vd.not_mine(u, i);
      if k = 'adm_shop_edit' then perform vd.shop_patch(i, p); perform vd.say(u, 'Fiche modifiée : ' || s.name, i); return; end if;
      if k = 'adm_boost' then update vd.shops set boost = (o ->> 'on')::boolean, boost_until = null where id = i;
        perform vd.say(u, 'Boost ' || case when (o ->> 'on')::boolean then 'activé' else 'arrêté' end || ' : ' || s.name, i); return; end if;
      t := o ->> 'status';
      if t = s.status then return; end if;
      if t = 'active' and (s.lat is null or s.lng is null) then raise exception 'Place d''abord ce commerce sur la carte.'; end if;
      if t = 'fix' and (s.status not in ('pending', 'refused') or vd.txt(o, 'why', 300) = '') then raise exception 'Explique ce qu''il faut corriger.'; end if;
      update vd.shops set status = t, boost = boost and t = 'active', why = case when t = 'active' then '' else vd.txt(o, 'why', 300) end where id = i;
      if t = 'active' then update vd.users set role = 'merchant' where id = s.owner and role = 'client'; end if; -- la demande d'un client est acceptée
      perform vd.say(u, 'Commerce ' || case t when 'active' then case when s.status in ('pending', 'fix') then 'validé' else 'réactivé' end when 'refused' then 'refusé' when 'fix' then 'à corriger' else 'suspendu' end || ' : ' || s.name
        || case when vd.txt(o, 'why', 300) <> '' then ' (' || vd.txt(o, 'why', 300) || ')' else '' end, i);
      perform vd.notify(s.owner, case t when 'active' then s.name || ' est validé et visible par les clients.' when 'refused' then 'Inscription de ' || s.name || ' refusée.' when 'fix' then s.name || ' : ta fiche est à corriger.' else s.name || ' est suspendu : ses offres sont masquées.' end
        || case when vd.txt(o, 'why', 300) <> '' then ' ' || vd.txt(o, 'why', 300) else '' end); return;
    elsif k = 'adm_user' then
      if not vd.can(u, 'users') then raise exception 'Ton rôle ne permet pas cette action.'; end if;
      select * into x from vd.users where id::text = i;
      if not found then raise exception 'Compte introuvable.'; end if;
      if x.role = 'admin' then raise exception 'Un membre de l''équipe se gère dans Sécurité.'; end if;
      perform vd.not_mine(u, z.id) from vd.shops z where vd.inshop(x.id, z.id); -- ni son patron, ni ses employés
      update vd.users set status = case when o ->> 'status' = 'suspended' then 'suspended' else 'active' end where id = x.id;
      perform vd.say(u, case when o ->> 'status' = 'suspended' then 'Compte suspendu : ' else 'Compte réactivé : ' end || x.email, i); return;
    elsif k in ('adm_refund', 'adm_void') then
      if not vd.can(u, 'refund') then raise exception 'Ton rôle ne permet pas cette action.'; end if;
      select * into b from vd.bookings where id = i;
      if not found then raise exception 'Réservation introuvable.'; end if;
      if b.user_id = u.id then raise exception 'Tu ne peux pas rembourser ta propre commande. Demande à un autre membre de l''équipe.'; end if;
      perform vd.not_mine(u, b.shop_id);
      if b.pay in ('refunded', 'released') then return; end if;
      if exists (select 1 from vd.issues where res_id = i and status = 'open') then
        perform vd.decide(u, (select id from vd.issues where res_id = i), true, 'admin', ''); return; end if;
      if b.status = 'pending' then update vd.offers set qty = least(999, qty + b.qty) where id = b.offer_id; end if;
      perform vd.give_back(b, 'admin');
      if b.status = 'pending' then perform vd.freed(b.offer_id); end if;
      perform vd.say(u, case when b.status = 'pending' then 'Réservation annulée : ' || b.code else 'Remboursement ' || b.code || ' : ' || vd.fr(b.amount) end, i);
      perform vd.notify(b.user_id, 'Hopdurab t''a remboursé ' || vd.fr(b.amount) || ' : ' || b.title); return;
    elsif k in ('adm_review', 'adm_issue') then
      if not vd.can(u, 'reviews') then raise exception 'Ton rôle ne permet pas cette action.'; end if;
      if k = 'adm_issue' and exists (select 1 from vd.issues where id = i and user_id = u.id) then raise exception 'Tu ne peux pas décider de ton propre problème. Demande à un autre membre de l''équipe.'; end if;
      perform vd.not_mine(u, y.shop_id) from vd.issues y where k = 'adm_issue' and y.id = i;
      perform vd.not_mine(u, y.shop_id) from vd.reviews y where k = 'adm_review' and y.id = i;
      if k = 'adm_issue' then perform vd.decide(u, i, (o ->> 'ok')::boolean, 'admin', o ->> 'answer'); return; end if;
      update vd.reviews set hidden = (o ->> 'hidden')::boolean, reported = false, kept = not (o ->> 'hidden')::boolean where id = i returning * into v;
      if not found then raise exception 'Avis introuvable.'; end if;
      perform vd.say(u, case when v.hidden then 'Avis masqué (' else 'Avis conservé (' end || (select name from vd.shops where id = v.shop_id) || ')', v.shop_id); return;
    elsif k = 'adm_settings' then
      if not vd.can(u, 'settings') then raise exception 'Ton rôle ne permet pas cette action.'; end if;
      if not coalesce(vd.num(p, 'commission') between 0 and 0.5 and vd.num(p, 'boostPrice') between 0 and 100 and vd.num(p, 'maxBoost') between 0 and 20, false) then
        raise exception 'Valeurs possibles : commission 0 à 50 %%, Boost 0 à 100 €, 0 à 20 places.'; end if;
      update vd.settings set commission = vd.num(p, 'commission'), boost_price = round(vd.num(p, 'boostPrice'), 2), max_boost = vd.num(p, 'maxBoost')::int, pro_price = case when vd.num(p, 'proPrice') between 0 and 200 then round(vd.num(p, 'proPrice'), 2) else pro_price end where id = 1;
      perform vd.say(u, 'Réglages : commission ' || replace(trim_scale(vd.num(p, 'commission') * 100)::text, '.', ',') || ' %, Boost ' || vd.fr(vd.num(p, 'boostPrice')) || ', ' || vd.num(p, 'maxBoost')::int || ' places', 'settings'); return;
    elsif k = 'adm_message' then
      if not vd.can(u, 'message') then raise exception 'Ton rôle ne permet pas cette action.'; end if;
      t := vd.txt(o, 'text', 500);
      if t = '' then raise exception 'Écris ton message.'; end if;
      for x in select * from vd.users where status = 'active' and role <> 'admin' and (o ->> 'to' = 'all' or role = o ->> 'to' or id::text = o ->> 'to') loop
        perform vd.notify(x.id, 'Hopdurab : ' || t); hit := hit + 1;
      end loop;
      if hit = 0 then raise exception 'Aucun destinataire.'; end if;
      perform vd.say(u, 'Message envoyé à ' || hit || ' compte' || case when hit > 1 then 's' else '' end || ' : ' || left(t, 120), 'message'); return;
    elsif k = 'adm_team' then
      if not vd.can(u, 'team') then raise exception 'Ton rôle ne permet pas cette action.'; end if;
      select * into x from vd.users where lower(email) = lower(btrim(coalesce(o ->> 'email', '')));
      if not found then raise exception 'Cette personne doit d''abord créer un compte client avec cet e-mail.'; end if;
      if x.id = u.id then raise exception 'Tu ne peux pas changer tes propres droits.'; end if;
      if o ->> 'team' = 'none' then
        if x.role <> 'admin' then return; end if;
        update vd.users set team = null, role = case when exists (select 1 from vd.shops z where vd.inshop(x.id, z.id) and z.status in ('active', 'suspended')) then 'merchant' else 'client' end where id = x.id;
      else
        if o ->> 'team' not in ('owner', 'manager', 'support', 'reader') then raise exception 'Rôle inconnu.'; end if;
        update vd.users set role = 'admin', team = o ->> 'team' where id = x.id;
      end if;
      perform vd.say(u, 'Équipe : ' || x.email || ' → ' || case o ->> 'team' when 'owner' then 'propriétaire' when 'manager' then 'gestionnaire' when 'support' then 'support' when 'reader' then 'lecture seule' else 'retiré' end, x.id::text); return;
    end if;
  end if;
  raise exception 'Action non autorisée.';
end $$;

create or replace function vd.shop_patch(i text, p jsonb) returns void language plpgsql as $$
declare y jsonb; a numeric := vd.num(p, 'lat'); g numeric := vd.num(p, 'lng');
begin
  if p ? 'cat' and p ->> 'cat' not in ('boul', 'patis', 'pizza', 'trait', 'fruit', 'bouch', 'epic', 'fleur', 'autre') then raise exception 'Catégorie inconnue.'; end if;
  if p ? 'hours' and jsonb_typeof(p -> 'hours') = 'array' then
    if jsonb_array_length(p -> 'hours') <> 7 then raise exception 'Horaires invalides.'; end if;
    for y in select value from jsonb_array_elements(p -> 'hours') loop
      if jsonb_typeof(y) <> 'null' and not (jsonb_typeof(y) = 'array' and vd.is_hm(y ->> 0) and vd.is_hm(y ->> 1) and y ->> 0 < y ->> 1) then raise exception 'Horaires invalides.'; end if;
    end loop;
  end if;
  if p ? 'vac' and jsonb_typeof(p -> 'vac') <> 'null' and not (vd.is_day(p -> 'vac' ->> 0) and vd.is_day(p -> 'vac' ->> 1)) then raise exception 'Dates invalides.'; end if;
  if p ? 'close1' and p ->> 'close1' is not null and not vd.is_day(p ->> 'close1') then raise exception 'Dates invalides.'; end if;
  if (a is not null or g is not null) and not coalesce(a between -90 and 90 and g between -180 and 180, false) then raise exception 'Position invalide.'; end if;
  update vd.shops set
    name = case when p ? 'name' then coalesce(nullif(vd.txt(p, 'name', 50), ''), name) else name end,
    addr = case when p ? 'addr' then coalesce(nullif(vd.txt(p, 'addr', 120), ''), addr) else addr end,
    cat = coalesce(p ->> 'cat', cat),
    hours = case when jsonb_typeof(p -> 'hours') = 'array' then p -> 'hours' else hours end,
    win = case when p ? 'win' then greatest(0, least(600, coalesce(vd.num(p, 'win'), 60)))::int else win end,
    note = case when p ? 'note' then vd.txt(p, 'note', 200) else note end,
    vac = case when p ? 'vac' then nullif(p -> 'vac', 'null'::jsonb) else vac end,
    close1 = case when p ? 'close1' then p ->> 'close1' else close1 end,
    lat = coalesce(a, lat), lng = coalesce(g, lng)
  where id = i;
end $$;

-- 7.0 : ce que seul le propriétaire change. Jamais l'IBAN entier.
create or replace function vd.shop_pay(i text, p jsonb) returns void language sql as $$
  update vd.shops set phone = case when p ? 'phone' then vd.txt(p, 'phone', 20) else phone end, holder = case when p ? 'holder' then vd.txt(p, 'holder', 80) else holder end,
    bill = case when p ? 'bill' and (p ->> 'bill' = '' or p ->> 'bill' ~* '^[^@[:space:]<>"]+@[^@[:space:]<>"]+[.][a-z]{2,}$') then lower(left(p ->> 'bill', 200)) else bill end,
    iban_end = case when p ->> 'ibanEnd' ~ '^[0-9A-Za-z]{4}$' then upper(p ->> 'ibanEnd') else iban_end end where id = i $$;
create or replace function vd.shop_photo(u vd.users, s vd.shops, pid text, d text) returns void language plpgsql as $$
begin
  perform vd.photo(u, pid, d, 'offer', s.id);
  update vd.shops set x = x || jsonb_build_object('photos', (select coalesce(jsonb_agg(ph.id), '[]'::jsonb) from vd.photos ph where ph.id = pid and ph.shop_id = s.id)) where id = s.id;
end $$;

-- Paniers de la semaine ouverts à tous : seulement les commerces validés
create or replace function vd.weekly() returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'shopId', c.shop_id, 'days', c.days, 'cat', c.tpl ->> 'cat', 'title', c.tpl ->> 'title', 'desc', c.tpl ->> 'desc', 'old', c.tpl -> 'old', 'price', c.tpl -> 'price', 'from', c.tpl ->> 'from', 'to', c.tpl ->> 'to', 'allerg', c.tpl -> 'allerg', 'fresh', c.tpl -> 'fresh', 'tags', c.tpl -> 'tags', 'photo', c.tpl ->> 'photo')), '[]'::jsonb)
  from vd.scheds c join vd.shops s on s.id = c.shop_id where c.active and coalesce((c.tpl ->> 'abo')::boolean, false) and s.status = 'active' $$;

-- ---------- Ce que chaque personne a le droit de voir ----------
create or replace function vd.snap(u vd.users) returns jsonb language plpgsql as $$
declare
  adm boolean := vd.can(u, 'read'); d text := vd.today(); mine text[]; tm text[]; ta text[]; tv text[]; tp text[]; since text := to_char(vd.loc() - interval '60 days', 'YYYY-MM-DD'); r jsonb; st vd.settings;
begin
  select * into st from vd.settings;
  select coalesce(array_agg(id), '{}') into mine from vd.shops where owner = u.id;
  -- Employé : le commerce de l'équipe, seulement les retraits du jour, jamais les comptes
  select coalesce(array_agg(t.shop_id), '{}') into tm from vd.staff t where t.user_id = u.id and vd.works(u, t.shop_id);
  -- 7.0 : selon ses accès, l'argent, les avis ou les offres en plus
  select coalesce(array_agg(y) filter (where vd.allow(u, y, 'argent')), '{}'), coalesce(array_agg(y) filter (where vd.allow(u, y, 'avis')), '{}'), coalesce(array_agg(y) filter (where vd.allow(u, y, 'publier')), '{}') into ta, tv, tp from unnest(mine || tm) y;
  r := jsonb_build_object('rev', (select n from vd.rev), 'now', vd.ms(), 'me', u.id, 'team', u.team, 'sure', u.role <> 'admin' or vd.sure(),
    'settings', jsonb_build_object('commission', st.commission, 'boostPrice', st.boost_price, 'maxBoost', st.max_boost, 'proPrice', st.pro_price, 'comCmd', st.com_cmd) || case when vd.can(u, 'team') then jsonb_build_object('savedAt', st.saved_at, 'saves', (select count(*) from vd.saves)) else '{}'::jsonb end);
  r := r || jsonb_build_object('users', (select coalesce(jsonb_agg(
      case when x.id = u.id then jsonb_build_object('id', x.id, 'role', x.role, 'team', x.team, 'name', x.name, 'email', x.email, 'providers', '["email"]'::jsonb, 'verified', true, 'status', x.status,
        'quarter', x.quarter, 'diets', x.diets, 'favs', x.favs, 'alerts', x.alerts, 'goal', x.goal, 'g', x.g, 'credit', x.credit, 'code', x.code, 'refBy', x.ref_by,
        'refs', (select count(*) from vd.users where ref_by = x.id), 'shopIds', to_jsonb(mine || tm), 'staffOf', case when mine = '{}' then tm[1] end,
        'works', (select coalesce(jsonb_object_agg(t.shop_id, t.can), '{}'::jsonb) from vd.staff t where t.user_id = x.id and t.shop_id = any (tm)), 'off', (select coalesce(jsonb_agg(z.name), '[]'::jsonb) from vd.staff t join vd.shops z on z.id = t.shop_id where t.user_id = x.id and not t.shop_id = any (tm)),
        'invites', (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'shop', z.name, 'by', (select name from vd.users where id = z.owner), 'can', v.can, 'at', v.at) order by v.at), '[]'::jsonb) from vd.invites v join vd.shops z on z.id = v.shop_id where v.email = lower(x.email) and v.at > vd.ms() - 7 * 86400000::bigint), 'created', x.created,
        'pro', case when x.pro_since is not null then jsonb_build_object('on', x.pro_on, 'until', x.pro_until, 'since', x.pro_since, 'paid', x.pro_paid, 'boosts', case when split_part(x.pro_b, ':', 1) = left(d, 7) then split_part(x.pro_b, ':', 2)::int else 0 end) end,
        'inbox', (select coalesce(jsonb_agg(jsonb_build_object('id', 'm' || m.id, 'at', m.at, 'txt', m.txt, 'offerId', m.offer_id, 'read', m.read) order by m.id desc), '[]'::jsonb) from vd.messages m where m.user_id = x.id))
      when adm then jsonb_build_object('id', x.id, 'role', x.role, 'team', x.team, 'name', x.name, 'email', case when u.team = 'reader' then '' else x.email end, 'providers', '["email"]'::jsonb, 'verified', true, 'status', x.status,
        'quarter', x.quarter, 'credit', x.credit, 'created', x.created, 'seen', x.seen, 'pro', case when x.pro_since is not null then jsonb_build_object('on', x.pro_on, 'until', x.pro_until, 'paid', x.pro_paid) end, 'shopIds', (select coalesce(jsonb_agg(id), '[]'::jsonb) from vd.shops where owner = x.id))
      else jsonb_build_object('id', x.id, 'role', x.role, 'name', x.name, 'email', '', 'providers', '["email"]'::jsonb) end), '[]'::jsonb)
    from vd.users x where x.id = u.id or adm or exists (select 1 from vd.bookings b where b.user_id = x.id and (b.shop_id = any (mine || ta) and b.day >= since or b.shop_id = any (tm) and b.day = d))));
  r := r || jsonb_build_object('shops', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'cat', s.cat, 'addr', s.addr, 'lat', s.lat, 'lng', s.lng, 'fixed', s.lat is not null,
        'hours', s.hours, 'win', s.win, 'note', s.note, 'vac', s.vac, 'close1', s.close1, 'boost', s.boost, 'boostUntil', s.boost_until, 'status', s.status, 'created', s.created, 'x', vd.xpub(s.owner, s.x)) || vd.face(s) || case when s.id = any (mine || tp) then jsonb_build_object('prop', vd.propose(s)) else '{}'::jsonb end || case when s.owner = u.id then vd.fan_view(s) || vd.fid_view(s) else '{}'::jsonb end
      || case when adm or s.owner = u.id then jsonb_build_object('owner', s.owner, 'siret', s.siret, 'ibanEnd', s.iban_end, 'why', s.why, 'phone', s.phone, 'bill', s.bill, 'holder', s.holder) else '{}'::jsonb end
      || case when s.owner = u.id then jsonb_build_object('msgAt', s.msg_at, 'kitAt', s.kit_at, 'ispro', vd.ispro(s.owner),
        'staff', (select coalesce(jsonb_agg(jsonb_build_object('id', y.id, 'name', y.name, 'email', y.email, 'at', t.at, 'can', t.can, 'seen', y.seen, 'on', vd.works(y, s.id)) order by t.at), '[]'::jsonb) from vd.staff t join vd.users y on y.id = t.user_id where t.shop_id = s.id),
        'invites', (select coalesce(jsonb_agg(jsonb_build_object('email', v.email, 'can', v.can, 'at', v.at) order by v.at), '[]'::jsonb) from vd.invites v where v.shop_id = s.id and v.at > vd.ms() - 7 * 86400000::bigint)) else '{}'::jsonb end order by s.created), '[]'::jsonb)
    from vd.shops s where adm or s.owner = u.id or s.id = any (tm) or s.status = 'active' or exists (select 1 from vd.bookings b where b.user_id = u.id and b.shop_id = s.id)));
  r := r || jsonb_build_object('offers', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'shopId', o.shop_id, 'cat', o.cat, 'title', o.title, 'desc', o.descr, 'old', o.old, 'price', o.price, 'qty', o.qty, 'qty0', o.qty0,
        'date', o.day, 'from', o.t_from, 'to', o.t_to, 'tags', o.tags, 'allerg', o.allerg, 'fresh', o.fresh, 'photo', o.photo, 'created', o.created, 'kind', o.kind, 'openAt', o.open_at, 'lastAt', o.last_at, 'price0', o.price0, 'pk', vd.pk(o.shop_id, o.title), 'seed', false,
        'wait', (select coalesce(jsonb_agg(case when w.user_id = u.id then w.user_id::text else 'x' end), '[]'::jsonb) from vd.waits w where w.offer_id = o.id and (w.user_id = u.id or adm or o.shop_id = any (mine)))) order by o.created), '[]'::jsonb)
    from vd.offers o join vd.shops s on s.id = o.shop_id where not o.gone and ((o.day >= d and (s.status = 'active' or o.shop_id = any (tm))) or ((adm or o.shop_id = any (mine || ta || tp)) and o.day >= since))));
  r := r || jsonb_build_object('res', (select coalesce(jsonb_agg(j), '[]'::jsonb) from (select jsonb_build_object('id', b.id, 'userId', b.user_id, 'shopId', b.shop_id, 'offerId', b.offer_id, 'title', b.title, 'price', b.price, 'old', b.old, 'qty', b.qty,
        'code', case when b.status = 'pending' and b.user_id is distinct from u.id and b.shop_id = any (mine || tm) then '' else b.code end, 'grp', b.grp, 'date', b.day, 'from', b.t_from, 'to', b.t_to, 'status', b.status, 'cancelledBy', b.cancelled_by, 'coming', b.coming, 'created', b.created, 'doneAt', b.done_at,
        'mine', b.user_id = u.id, 'com', b.com, 'kind', b.kind, 'abo', b.abo, 'pay', jsonb_build_object('status', b.pay, 'method', b.method, 'amount', b.amount, 'at', b.created, 'capturedAt', b.captured_at, 'refundedAt', b.refunded_at)) j
    from vd.bookings b where b.user_id = u.id or adm or b.shop_id = any (mine || ta) or (b.shop_id = any (tm) and b.day = d) order by b.created desc limit 8000) q));
  r := r || jsonb_build_object('reviews', (select coalesce(jsonb_agg(j), '[]'::jsonb) from (select jsonb_build_object('id', v.id, 'shopId', v.shop_id, 'resId', case when v.user_id = u.id or adm then v.res_id end, 'stars', v.stars, 'tags', v.tags, 'text', v.txt,
        'name', v.name, 'reply', v.reply, 'replyAt', v.reply_at, 'reported', v.reported, 'kept', v.kept, 'hidden', v.hidden, 'at', v.at, 'userId', case when v.user_id = u.id or adm then v.user_id end) j
    from vd.reviews v join vd.shops s on s.id = v.shop_id where adm or v.user_id = u.id or s.id = any (mine || tv) or (s.status = 'active' and not v.hidden) order by v.at desc limit 3000) q));
  r := r || jsonb_build_object('issues', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'resId', i.res_id, 'shopId', i.shop_id, 'userId', i.user_id, 'reason', i.reason, 'text', i.txt, 'photo', i.photo, 'at', i.at,
        'status', i.status, 'answer', i.answer, 'closedBy', i.closed_by, 'closedAt', i.closed_at) || case when adm or i.shop_id = any (mine || tv) then jsonb_build_object('say', i.say, 'sayText', i.say_txt, 'sayAt', i.say_at, 'sayBy', i.say_by) else '{}'::jsonb end order by i.at), '[]'::jsonb) from vd.issues i where adm or i.user_id = u.id or i.shop_id = any (mine || tv)));
  r := r || jsonb_build_object('tickets', (select coalesce(jsonb_agg(j order by j -> 'upd' desc), '[]'::jsonb) from (select jsonb_build_object('id', y.id, 'userId', y.user_id, 'subj', y.subj, 'resId', y.res_id, 'title', y.title, 'status', y.status, 'msgs', y.msgs,
        'seen', y.seen, 'tseen', y.tseen, 'created', y.created, 'upd', y.upd, 'ask', y.ask) j from vd.tickets y where y.user_id = u.id or vd.can(u, 'help') order by y.upd desc limit 300) q));
  r := r || jsonb_build_object('scheds', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'shopId', c.shop_id, 'tpl', c.tpl, 'days', c.days, 'at', c.at, 'on', c.active, 'last', c.last)), '[]'::jsonb) from vd.scheds c where c.shop_id = any (mine || tp)));
  r := r || jsonb_build_object('weekly', vd.weekly(),
    'abos', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'shopId', a.shop_id, 'sched', a.sched_id, 'dow', a.dow, 'title', a.title, 'price', a.price, 'left', a.left_n, 'paid', a.paid_n, 'renew', a.renew, 'userId', a.user_id, 'created', a.created) order by a.created), '[]'::jsonb) from vd.abos a where a.user_id = u.id or a.shop_id = any (mine)),
    'losses', (select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'shopId', z.shop_id, 'day', z.day, 'title', z.title, 'qty', z.qty, 'cost', z.cost) order by z.at), '[]'::jsonb) from vd.losses z where z.shop_id = any (mine) and z.day >= since),
    'fid', (select coalesce(jsonb_agg(jsonb_build_object('shopId', s.id, 'userId', u.id, 'n', vd.stamps(s, u.id))), '[]'::jsonb) from vd.shops s where s.status = 'active' and vd.ispro(s.owner) and (s.x -> 'fid' ->> 'on')::boolean and exists (select 1 from vd.bookings b where b.user_id = u.id and b.shop_id = s.id and b.status = 'done'))
      || (select coalesce(jsonb_agg(jsonb_build_object('shopId', q.shop_id, 'userId', q.user_id, 'n', vd.stamps(s, q.user_id))), '[]'::jsonb) from (select distinct b.shop_id, b.user_id from vd.bookings b where b.day = d and b.user_id is not null and (b.shop_id = any (mine) or b.shop_id = any (tm))) q join vd.shops s on s.id = q.shop_id where vd.ispro(s.owner) and (s.x -> 'fid' ->> 'on')::boolean));
  r := r || jsonb_build_object('log', case when adm then (select coalesce(jsonb_agg(j), '[]'::jsonb) from (select jsonb_build_object('at', l.at, 'who', case when u.team = 'reader' then '' else l.who end, 'what', case when u.team = 'reader' then regexp_replace(l.what, '[^ ]+@[^ ]+', '(e-mail masqué)', 'g') else l.what end, 'ref', l.ref) j from vd.log l order by l.id desc limit 500) q) else '[]'::jsonb end);
  return r;
end $$;

-- ---------- Les seules portes ouvertes sur internet ----------
create or replace function public.vd_rev() returns bigint language sql stable security definer set search_path = vd, pg_temp as $$ select n from vd.rev $$;

create or replace function public.vd_pull() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me();
begin
  if u.status = 'suspended' then return jsonb_build_object('suspended', true); end if;
  perform vd.tick();
  update vd.users set seen = vd.ms() where id = u.id and coalesce(seen, 0) < vd.ms() - 3600000;
  return vd.snap(u);
end $$;

create or replace function public.vd_push(push text, ops jsonb) returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); o jsonb; e jsonb := '[]'; old jsonb;
begin
  if u.status = 'suspended' then return jsonb_build_object('suspended', true); end if;
  if push is null or push !~ '^[a-z0-9-]{8,60}$' or jsonb_typeof(ops) <> 'array' or jsonb_array_length(ops) > 200 then raise exception 'Demande invalide.'; end if;
  perform vd.bump();
  perform vd.tick();
  -- Réponse perdue en route puis renvoyée : on ne refait pas les actions
  select errors into old from vd.pushes where id = push and user_id = u.id;
  if old is null then
    for o in select value from jsonb_array_elements(ops) loop
      begin
        select * into u from vd.users where id = u.id;
        perform vd.act(u, o);
      exception when others then
        e := e || jsonb_build_object('o', o ->> 'o', 'id', o ->> 'id', 'msg', case when sqlstate = 'P0001' then sqlerrm else 'Action impossible. Réessaie. (' || sqlstate || ')' end);
        if sqlstate <> 'P0001' then raise warning 'vd_push %: %', o ->> 'o', sqlerrm; end if;
      end;
    end loop;
    insert into vd.pushes (id, user_id, at, errors) values (push, u.id, vd.ms(), e) on conflict (id) do nothing;
  else e := old; end if;
  select * into u from vd.users where id = u.id;
  return vd.snap(u) || jsonb_build_object('errors', e);
end $$;

create or replace function public.vd_photos(ids jsonb) returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me();
begin
  if u.status = 'suspended' then return '{}'::jsonb; end if;
  return (select coalesce(jsonb_object_agg(q.id, q.data), '{}'::jsonb) from (select p.id, p.data from vd.photos p
    where p.id in (select jsonb_array_elements_text(vd.words(ids, 20)))
      and (p.kind = 'offer' or p.user_id = u.id or vd.can(u, case when p.kind = 'help' then 'help' else 'read' end) or exists (select 1 from vd.shops s where s.id = p.shop_id and vd.allow(u, s.id, 'avis')))) q);
end $$;

-- Droit à l'effacement : supprime le compte, rend l'argent bloqué, garde les ventes sans nom
create or replace function public.vd_delete_me() returns void language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); b vd.bookings; a vd.abos;
begin
  if u.role = 'admin' then raise exception 'Un compte de l''équipe se retire dans Sécurité.'; end if;
  perform vd.bump();
  for b in select * from vd.bookings where status = 'pending' and (user_id = u.id or shop_id in (select id from vd.shops where owner = u.id)) loop
    if b.user_id = u.id then update vd.offers set qty = least(999, qty + b.qty) where id = b.offer_id; perform vd.freed(b.offer_id);
    else perform vd.notify(b.user_id, 'Réservation annulée, rien n''a été prélevé : ' || b.title); end if;
    perform vd.give_back(b, case when b.user_id = u.id then 'me' else 'shop' end);
  end loop;
  for a in select * from vd.abos where shop_id in (select id from vd.shops where owner = u.id) loop perform vd.abo_end(a, 'Ton panier de la semaine s''arrête.'); end loop;
  update vd.reviews set name = 'Ancien client' where user_id = u.id;
  update vd.shops set status = 'suspended', boost = false, iban_end = '' where owner = u.id;
  delete from vd.photos where user_id = u.id and kind in ('issue', 'help');
  update vd.log set who = 'compte supprimé' where who = u.email;
  update vd.log set what = replace(what, u.email, 'compte supprimé') where u.email <> '' and what like '%' || u.email || '%';
  insert into vd.log (at, who, what) values (vd.ms(), 'compte supprimé', 'Compte supprimé par son titulaire');
  delete from auth.users where id = u.id;
end $$;

-- Premier administrateur : à lancer UNE fois dans SQL Editor, après avoir créé ton compte dans l'app :
--   select vd.make_owner('ton-adresse@exemple.fr');
create or replace function vd.make_owner(mail text) returns text language plpgsql security definer set search_path = vd, pg_temp as $$
declare a record;
begin
  select id, email, raw_user_meta_data ->> 'name' nom into a from auth.users where lower(email) = lower(btrim(mail));
  if not found then return 'Aucun compte avec cet e-mail : crée-le d''abord dans l''app.'; end if;
  insert into vd.users (id, role, team, name, email, created, code) values (a.id, 'admin', 'owner', coalesce(nullif(a.nom, ''), 'Admin'), a.email, vd.ms(), vd.newcode(7))
  on conflict (id) do update set role = 'admin', team = 'owner', status = 'active';
  insert into vd.log (at, who, what, ref) values (vd.ms(), 'système', 'Équipe : ' || a.email || ' → propriétaire', a.id::text);
  perform vd.bump();
  return 'C''est fait : ' || a.email || ' est propriétaire de l''administration.';
end $$;

-- ---------- Le site web : ce que voit un visiteur sans compte ----------
-- Seulement les commerces validés, leurs offres du moment et les avis publiés. Aucun client, aucune vente, aucun e-mail, ni SIRET ni IBAN.
create or replace function public.vd_public() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare jour text := vd.today(); heure text := vd.hm();
begin
  perform vd.tick();
  return jsonb_build_object('now', vd.ms(),
    'settings', (select jsonb_build_object('commission', cfg.commission, 'boostPrice', cfg.boost_price, 'maxBoost', cfg.max_boost, 'proPrice', cfg.pro_price, 'comCmd', cfg.com_cmd) from vd.settings cfg),
    'weekly', vd.weekly(),
    'shops', (select coalesce(jsonb_agg(jsonb_build_object('id', sh.id, 'name', sh.name, 'cat', sh.cat, 'addr', sh.addr, 'lat', sh.lat, 'lng', sh.lng, 'fixed', true, 'hours', sh.hours, 'win', sh.win,
      'note', sh.note, 'vac', sh.vac, 'close1', sh.close1, 'boost', sh.boost, 'status', sh.status, 'created', sh.created, 'x', vd.xpub(sh.owner, sh.x)) || vd.face(sh) order by sh.created), '[]'::jsonb)
      from vd.shops sh where sh.status = 'active' and sh.lat is not null),
    'offers', (select coalesce(jsonb_agg(jsonb_build_object('id', ofr.id, 'shopId', ofr.shop_id, 'cat', ofr.cat, 'title', ofr.title, 'desc', ofr.descr, 'old', ofr.old, 'price', ofr.price, 'qty', ofr.qty, 'qty0', ofr.qty0,
      'date', ofr.day, 'from', ofr.t_from, 'to', ofr.t_to, 'tags', ofr.tags, 'allerg', ofr.allerg, 'fresh', ofr.fresh, 'photo', ofr.photo, 'created', ofr.created, 'kind', ofr.kind, 'openAt', ofr.open_at, 'lastAt', ofr.last_at, 'pk', vd.pk(ofr.shop_id, ofr.title)) order by ofr.created), '[]'::jsonb)
      from vd.offers ofr join vd.shops sh on sh.id = ofr.shop_id where not ofr.gone and ((ofr.day = jour and ofr.t_to > heure) or (ofr.kind = 'cmd' and ofr.day > jour)) and sh.status = 'active'),
    'reviews', (select coalesce(jsonb_agg(rw.j), '[]'::jsonb) from (select jsonb_build_object('id', rv.id, 'shopId', rv.shop_id, 'stars', rv.stars, 'tags', rv.tags, 'text', rv.txt, 'name', rv.name, 'reply', rv.reply, 'at', rv.at) j
      from vd.reviews rv join vd.shops sh on sh.id = rv.shop_id where sh.status = 'active' and not rv.hidden order by rv.at desc limit 1000) rw));
end $$;

-- Photos des offres visibles en ce moment, et rien d'autre
create or replace function public.vd_public_photos(ids jsonb) returns jsonb language sql stable security definer set search_path = vd, pg_temp as $$
  select coalesce(jsonb_object_agg(ph.id, ph.data), '{}'::jsonb) from vd.photos ph
  where ph.kind = 'offer' and ph.id in (select jsonb_array_elements_text(vd.words(ids, 20)))
    and (exists (select 1 from vd.offers ofr join vd.shops sh on sh.id = ofr.shop_id where ofr.photo = ph.id and not ofr.gone and ofr.day >= vd.today() and sh.status = 'active')
      or exists (select 1 from vd.shops sh, jsonb_array_elements(coalesce(vd.often(sh), '[]'::jsonb)) z where sh.id = ph.shop_id and sh.status = 'active' and z ->> 'photo' = ph.id)
      or exists (select 1 from vd.shops sh where sh.id = ph.shop_id and sh.status = 'active' and vd.xpub(sh.owner, sh.x) -> 'photos' ? ph.id)
      or exists (select 1 from vd.scheds c join vd.shops sh on sh.id = c.shop_id where c.active and coalesce((c.tpl ->> 'abo')::boolean, false) and c.tpl ->> 'photo' = ph.id and sh.status = 'active')) $$;

-- ---------- Notifications quand l'app est fermée ----------
-- Réservé à la fonction « notif » (clé de service) : personne d'autre ne peut lire ces listes.
-- 4.4 : choix de chaque personne, rangés dans users.g. « no » : sortes de notifications coupées. « q » : heures calmes, comme 22:00-08:00.
-- v question du soir au commerçant, r rappel de retrait, a nouveaux paniers, c changements sur une réservation, j le jardin, h messages de l'équipe. Le message reste toujours lisible sur le site.
create or replace function vd.may_push(u vd.users, t text) returns boolean language plpgsql stable as $$
declare k text; a text := split_part(coalesce(u.g ->> 'q', ''), '-', 1); b text := split_part(coalesce(u.g ->> 'q', ''), '-', 2); h text := vd.hm();
begin
  k := case when t like 'À retirer avant %' then 'r' when t like '% vient de publier : %' or t like '% te dit : %' or t like '% baisse encore le prix : %' or t like 'C''est ouvert à tous : %' then 'a' when t like 'Hopdurab : %' then 'h' when t like 'Il te reste quelque chose%' then 'v'
    when t like '% a annulé ta réservation%' or t like '% a rétabli ta réservation%' or t like '%remboursé%' then 'c'
    when t like '% t''a offert une graine.' or t like '% veut visiter ton jardin.' or t like '% a accepté : vos jardins sont ouverts.' then 'j' else '' end;
  if k <> '' and jsonb_typeof(u.g -> 'no') = 'array' and (u.g -> 'no') ? k then return false; end if;
  if k = 'r' or not vd.is_hm(a) or not vd.is_hm(b) or a = b then return true; end if;
  return not case when a < b then h >= a and h < b else h >= a or h < b end;
end $$;
create or replace function public.vd_push_take() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare r jsonb;
begin
  with m as (
    update vd.messages x set pushed = true where x.id in (select y.id from vd.messages y where not y.pushed and y.at > vd.ms() - 900000 order by y.id limit 300 for update skip locked)
    returning x.id, x.user_id, x.txt, x.read, x.offer_id)
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'txt', m.txt, 'endpoint', q.endpoint, 'p256dh', q.p256dh, 'auth', q.auth, 'page', q.page, 'k', case when m.offer_id like 'prop:_%' then substr(m.offer_id, 6) end)), '[]'::jsonb) into r
  from m join vd.subs q on q.user_id = m.user_id join vd.users w on w.id = m.user_id and w.status = 'active' where not m.read and vd.may_push(w, m.txt);
  return r;
end $$;
-- 0.8 : « Oui, publie » ou « Pas ce soir » touché dans la notification, sans ouvrir l'app. La clé ne sert qu'une fois, le jour même, et ne permet rien d'autre.
create or replace function public.vd_prop_say(cle text, oui boolean) returns int language plpgsql security definer set search_path = vd, pg_temp as $$
declare s vd.shops; n int := 0;
begin
  if coalesce(length(cle), 0) < 30 then return 0; end if;
  perform vd.bump();
  update vd.shops set prop_key = null, prop_no = case when oui then prop_no else vd.today() end where prop_key = cle and proposed = vd.today() returning * into s;
  if s.id is null then return 0; end if;
  if oui then n := vd.prop_pub(s); end if;
  return n;
end $$;
create or replace function public.vd_push_drop(eps jsonb) returns void language sql security definer set search_path = vd, pg_temp as $$
  delete from vd.subs where endpoint in (select jsonb_array_elements_text(eps)) $$;
create or replace function public.vd_push_keys(pub text default null, priv jsonb default null) returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
begin
  if vd_push_keys.pub is not null and vd_push_keys.priv is not null then
    insert into vd.vapid (id, pub, priv) values (1, vd_push_keys.pub, vd_push_keys.priv) on conflict (id) do nothing;
  end if;
  return (select jsonb_build_object('pub', k.pub, 'priv', k.priv) from vd.vapid k where k.id = 1);
end $$;
-- Nouveau message pour quelqu'un qui a activé les notifications : on réveille « notif » (une fois par action)
create or replace function vd.ring() returns trigger language plpgsql security definer set search_path = vd, pg_temp as $$
declare tx text := pg_current_xact_id()::text;
begin
  if coalesce(current_setting('vd.rung', true), '') = tx then return null; end if;
  if exists (select 1 from nouveaux m join vd.subs q on q.user_id = m.user_id) then
    perform set_config('vd.rung', tx, true);
    perform net.http_post(url := 'https://ihtflfmzudcapspaaisy.supabase.co/functions/v1/notif', body := '{}'::jsonb,
      headers := '{"Content-Type": "application/json", "apikey": "sb_publishable_Sn-_89F__ZVZhwvH-tn-wA_rddFdu7n"}'::jsonb, timeout_milliseconds := 8000);
  end if;
  return null;
exception when others then raise warning 'notifications : %', sqlerrm; return null;
end $$;
drop trigger if exists ring on vd.messages;
create trigger ring after insert on vd.messages referencing new table as nouveaux for each statement execute function vd.ring();
-- Chaque minute : paniers programmés et rappels, même si personne n'a l'app ouverte
do $$ begin create extension if not exists pg_net; exception when others then raise notice 'pg_net : %', sqlerrm; end $$;
do $$ begin create extension if not exists pg_cron; perform cron.schedule('voisidrop', '* * * * *', 'select vd.tick()'); exception when others then raise notice 'pg_cron : %', sqlerrm; end $$;

-- ---------- E-mails de suivi d'une inscription de commerce ----------
-- Envoyée, à corriger, acceptée, refusée. La fonction « notif » les envoie si la clé BREVO_KEY est remplie dans Supabase.
create table if not exists vd.mails (
  id bigint generated always as identity primary key,
  user_id uuid not null references vd.users (id) on delete cascade,
  kind text not null, shop text not null, why text not null default '',
  at bigint not null, taken bigint, tries int not null default 0
);
alter table vd.mails enable row level security;
create or replace function vd.wake() returns void language plpgsql security definer set search_path = vd, pg_temp as $$
begin
  perform net.http_post(url := 'https://ihtflfmzudcapspaaisy.supabase.co/functions/v1/notif', body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json", "apikey": "sb_publishable_Sn-_89F__ZVZhwvH-tn-wA_rddFdu7n"}'::jsonb, timeout_milliseconds := 8000);
exception when others then raise warning 'réveil des e-mails : %', sqlerrm; end $$;
create or replace function vd.shop_mail() returns trigger language plpgsql security definer set search_path = vd, pg_temp as $$
begin
  if new.owner is null or new.status = 'suspended' then return null; end if;
  if tg_op = 'UPDATE' then
    if new.status = old.status or old.status = 'suspended' then return null; end if;
  elsif new.status <> 'pending' then return null; end if;
  insert into vd.mails (user_id, kind, shop, why, at) values (new.owner, new.status, new.name, new.why, vd.ms());
  delete from vd.mails where at < vd.ms() - 604800000;
  begin
    perform net.http_post(url := 'https://ihtflfmzudcapspaaisy.supabase.co/functions/v1/notif', body := '{}'::jsonb,
      headers := '{"Content-Type": "application/json", "apikey": "sb_publishable_Sn-_89F__ZVZhwvH-tn-wA_rddFdu7n"}'::jsonb, timeout_milliseconds := 8000);
  exception when others then raise warning 'réveil des e-mails : %', sqlerrm; end;
  return null;
exception when others then raise warning 'e-mails : %', sqlerrm; return null; -- un e-mail raté ne bloque jamais une validation
end $$;
drop trigger if exists shop_mail on vd.shops;
create trigger shop_mail after insert or update of status on vd.shops for each row execute function vd.shop_mail();
-- 7.0 : invitation d'un employé, envoyée à son adresse même s'il n'a pas encore de compte
alter table vd.mails add column if not exists email text;
-- 4.6 : e-mails des clients. « ref » désigne une réservation (commerce|jour|code) : un seul e-mail pour plusieurs paniers pris ensemble.
alter table vd.mails add column if not exists ref text not null default '';
create index if not exists mails_ref on vd.mails (ref) where ref <> '';
create or replace function vd.booking_mail() returns trigger language plpgsql security definer set search_path = vd, pg_temp as $$
declare k text; r text := new.shop_id || '|' || new.day || '|' || new.code; tx text := pg_current_xact_id()::text;
begin
  if new.user_id is null then return null; end if;
  if tg_op = 'INSERT' then k := 'booked';
  elsif new.status = 'cancelled' and old.status = 'pending' then k := case when new.cancelled_by = 'me' then 'undone' else 'shopoff' end;
  elsif new.pay = 'refunded' and old.pay <> 'refunded' then k := 'refund';
  elsif new.nudged and not old.nudged and new.status = 'pending' and not exists (select 1 from vd.users u where u.id = new.user_id and u.g ->> 'nm' = '1') then k := 'remind';
  else return null; end if;
  if exists (select 1 from vd.mails m where m.ref = r and m.kind = k and m.user_id = new.user_id and m.tries = 0) then return null; end if;
  insert into vd.mails (user_id, kind, shop, ref, at) select new.user_id, k, s.name, r, vd.ms() from vd.shops s where s.id = new.shop_id;
  delete from vd.mails where at < vd.ms() - 604800000;
  if coalesce(current_setting('vd.mailed', true), '') <> tx then
    perform set_config('vd.mailed', tx, true);
    begin
      perform net.http_post(url := 'https://ihtflfmzudcapspaaisy.supabase.co/functions/v1/notif', body := '{}'::jsonb,
        headers := '{"Content-Type": "application/json", "apikey": "sb_publishable_Sn-_89F__ZVZhwvH-tn-wA_rddFdu7n"}'::jsonb, timeout_milliseconds := 8000);
    exception when others then raise warning 'réveil des e-mails : %', sqlerrm; end;
  end if;
  return null;
exception when others then raise warning 'e-mails : %', sqlerrm; return null; -- un e-mail raté ne bloque jamais une réservation
end $$;
drop trigger if exists booking_mail on vd.bookings;
create trigger booking_mail after insert or update of status, pay, nudged on vd.bookings for each row execute function vd.booking_mail();
-- Réservé à « notif » : les e-mails des dernières 24 heures, trois essais au plus. Le détail est lu au moment de l'envoi.
create or replace function public.vd_mail_take() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare r jsonb;
begin
  with m as (
    update vd.mails x set taken = vd.ms(), tries = x.tries + 1 where x.id in (select y.id from vd.mails y
      where y.tries < 3 and y.at > vd.ms() - case when y.kind = 'remind' then 1800000 else 86400000 end and coalesce(y.taken, 0) < vd.ms() - 600000 order by y.id limit 50 for update skip locked)
    returning x.id, x.user_id, x.kind, x.shop, x.why, x.ref, x.email),
  d as (select m.*, case when m.kind = 'payout' then (select jsonb_build_object('num', p.num, 'month', p.month, 'vol', p.vol, 'com', p.com, 'net', p.net, 'iban', p.shop ->> 'ibanEnd', 'pdf', p.pdf) from vd.payouts p where 'payout|' || p.id = m.ref and p.pdf is not null)
    when m.ref <> '' then (select jsonb_build_object('code', min(b.code), 'day', min(b.day), 'from', min(b.t_from), 'to', min(b.t_to), 'total', sum(b.amount), 'addr', min(s.addr), 'note', min(s.note),
        'lines', jsonb_agg(jsonb_build_object('n', b.qty, 't', b.title, 'a', b.amount) order by b.created, b.id))
      from vd.bookings b join vd.shops s on s.id = b.shop_id
      where b.user_id = m.user_id and b.shop_id || '|' || b.day || '|' || b.code = m.ref and case when m.kind in ('booked', 'remind') then b.status = 'pending' when m.kind = 'refund' then b.pay = 'refunded' else b.status = 'cancelled' end
      having count(*) > 0) end as det from m)
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'to', coalesce(d.email, case when d.kind = 'payout' then (select nullif(z.bill, '') from vd.payouts p join vd.shops z on z.id = p.shop_id where 'payout|' || p.id = d.ref) end, w.email), 'name', case when d.email is null then w.name else '' end, 'kind', d.kind, 'shop', d.shop, 'why', d.why, 'd', d.det) order by d.id), '[]'::jsonb) into r
  from d join vd.users w on w.id = d.user_id and w.status = 'active' where w.email <> '' and (d.ref = '' or d.det is not null);
  return r;
end $$;
create or replace function public.vd_mail_done(ids jsonb) returns void language sql security definer set search_path = vd, pg_temp as $$
  delete from vd.mails where id in (select jsonb_array_elements_text(ids)::bigint) $$;

-- ---------- Quartiers recherchés : arrondi à 1 km environ, sans savoir qui cherche ----------
create or replace function public.vd_seek(lat double precision, lng double precision) returns void language plpgsql security definer set search_path = vd, pg_temp as $$
declare y numeric := round(vd_seek.lat::numeric, 2); x numeric := round(vd_seek.lng::numeric, 2); jour text := vd.today();
begin
  if y is null or x is null or abs(y) > 90 or abs(x) > 180 then return; end if;
  if (select count(*) from vd.demand dm where dm.day = jour) >= 3000 then return; end if;
  insert into vd.demand as dm (lat, lng, day, n) values (y, x, jour, 1) on conflict on constraint demand_pkey do update set n = least(500, dm.n + 1);
end $$;
create or replace function public.vd_demand() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
begin
  if not vd.can(vd.me(), 'read') then raise exception 'Réservé à l''équipe Hopdurab.'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('lat', z.lat, 'lng', z.lng, 'n', z.tot) order by z.tot desc), '[]'::jsonb) from (
    select dm.lat, dm.lng, sum(dm.n) tot from vd.demand dm where dm.day >= to_char(vd.loc() - interval '60 days', 'YYYY-MM-DD') group by dm.lat, dm.lng order by 3 desc limit 800) z);
end $$;

-- 5.0 : la sauvegarde à télécharger, réservée au propriétaire
create or replace function public.vd_backup() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me();
begin
  if not vd.can(u, 'team') then raise exception 'Réservé au propriétaire.'; end if;
  update vd.settings set saved_at = vd.ms() where id = 1;
  perform vd.say(u, 'Sauvegarde téléchargée', 'settings'); perform vd.bump();
  return vd.save_all();
end $$;

-- ---------- Droits ----------
revoke all on all tables in schema vd from public, anon, authenticated;
revoke all on all functions in schema vd from public, anon, authenticated;
revoke all on schema vd from anon, authenticated;
revoke all on function public.vd_rev(), public.vd_pull(), public.vd_push(text, jsonb), public.vd_photos(jsonb), public.vd_delete_me() from public, anon, authenticated;
grant execute on function public.vd_rev(), public.vd_pull(), public.vd_push(text, jsonb), public.vd_photos(jsonb), public.vd_delete_me() to authenticated;
revoke all on function public.vd_public(), public.vd_public_photos(jsonb) from public;
grant execute on function public.vd_public(), public.vd_public_photos(jsonb) to anon, authenticated;
revoke all on function public.vd_prop_say(text, boolean) from public;
grant execute on function public.vd_prop_say(text, boolean) to anon, authenticated;
revoke all on function public.vd_push_take(), public.vd_push_drop(jsonb), public.vd_push_keys(text, jsonb), public.vd_seek(double precision, double precision), public.vd_demand() from public, anon, authenticated;
grant execute on function public.vd_push_take(), public.vd_push_drop(jsonb), public.vd_push_keys(text, jsonb) to service_role;
revoke all on function public.vd_mail_take(), public.vd_mail_done(jsonb) from public, anon, authenticated;
grant execute on function public.vd_mail_take(), public.vd_mail_done(jsonb) to service_role;
grant execute on function public.vd_seek(double precision, double precision) to anon, authenticated;
grant execute on function public.vd_demand() to authenticated;
revoke all on function public.vd_backup() from public, anon, authenticated;
grant execute on function public.vd_backup() to authenticated;
-- 4.4 : les appareils connectés de la personne elle-même, sans adresse IP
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
  if u.pal_code is null then u.pal_code := vd.new_pal(u.id); end if;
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
  if u.status <> 'active' then raise exception 'Action impossible.'; end if;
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
  if act = 'add' then select * into x from vd.users where pal_code = upper(btrim(coalesce(v, ''))) and status = 'active';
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
revoke all on function vd.sure(), vd.inshop(uuid, text) from public, anon, authenticated;
revoke all on function vd.town(text), vd.first(text), vd.new_pal(uuid), vd.jardin_dit(uuid, text) from public, anon, authenticated;
revoke all on function public.vd_garden(), public.vd_pal(text, text) from public, anon, authenticated;
grant execute on function public.vd_garden(), public.vd_pal(text, text) to authenticated;
notify pgrst, 'reload schema';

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

-- 6.2 : les virements. Rien ne part tout seul : c'est le propriétaire qui appuie sur « Verser ».
-- Chaque virement garde une copie figée des ventes et sa facture. Numéros à la suite, sans trou. TEST tant que le paiement est simulé (live = false).
alter table vd.settings add column if not exists live boolean not null default false;
create table if not exists vd.payouts (
  id text primary key, shop_id text not null, owner uuid references vd.users (id) on delete set null, shop jsonb not null, month text not null check (month ~ '^\d{4}-\d\d$'),
  num text not null unique, vol numeric not null, com numeric not null, net numeric not null, back numeric not null default 0, rows jsonb not null, paid_at bigint not null, by_id uuid, pdf text, unique (shop_id, month)
);
create index if not exists payouts_owner on vd.payouts (owner);
alter table vd.payouts enable row level security;
revoke all on vd.payouts from public, anon, authenticated;
create or replace function vd.payout_json(v vd.payouts, tout boolean) returns jsonb language sql stable as $$
  select jsonb_build_object('id', v.id, 'shopId', v.shop_id, 'month', v.month, 'num', v.num, 'vol', v.vol, 'com', v.com, 'net', v.net, 'back', v.back, 'at', v.paid_at, 'sent', v.pdf is not null)
    || case when tout then jsonb_build_object('shop', v.shop, 'rows', v.rows, 'pdf', v.pdf) else '{}'::jsonb end $$;
-- Verser un mois à un commerce : la base recalcule tout. Rappelée pour le même mois, elle rend le même virement.
create or replace function public.vd_pay(shop text, month text) returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); s vd.shops; v vd.payouts; r jsonb; t numeric; c numeric; bk numeric; pre text; n int;
begin
  if not vd.can(u, 'team') then raise exception 'Réservé au propriétaire.'; end if;
  if coalesce(vd_pay.month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Mois inconnu.'; end if;
  perform pg_advisory_xact_lock(620);
  select * into v from vd.payouts p where p.shop_id = vd_pay.shop and p.month = vd_pay.month; if found then return vd.payout_json(v, true); end if;
  if vd_pay.month >= left(vd.today(), 7) then raise exception 'Ce mois n''est pas fini : tu pourras verser à partir du 1er.'; end if;
  select * into s from vd.shops where id = vd_pay.shop; if not found then raise exception 'Commerce introuvable.'; end if; perform vd.not_mine(u, s.id);
  if s.iban_end = '' then raise exception '% n''a pas encore donné son IBAN.', s.name; end if;
  if exists (select 1 from vd.issues i join vd.bookings b on b.id = i.res_id where b.shop_id = s.id and left(b.day, 7) = vd_pay.month and i.status = 'open') then raise exception 'Un problème client de ce mois est encore ouvert chez %. Règle-le avant de verser.', s.name; end if;
  select coalesce(jsonb_agg(jsonb_build_object('date', b.day, 'code', b.code, 'title', b.title, 'qty', b.qty, 'amount', b.amount, 'rate', b.com) order by b.day, b.created, b.id), '[]'::jsonb), coalesce(sum(b.amount), 0), coalesce(sum(round(b.amount * b.com, 2)), 0)
    into r, t, c from vd.bookings b where b.shop_id = s.id and left(b.day, 7) = vd_pay.month and b.pay = 'captured' and b.amount > 0;
  if t <= 0 then raise exception 'Aucune vente à verser ce mois-là.'; end if;
  select coalesce(sum(b.amount), 0) into bk from vd.bookings b where b.shop_id = s.id and left(b.day, 7) = vd_pay.month and b.pay = 'refunded';
  pre := case when (select live from vd.settings) then 'F' else 'TEST' end || left(vd.today(), 4) || '-';
  select coalesce(max(substr(p.num, length(pre) + 1)::int), 0) + 1 into n from vd.payouts p where p.num like pre || '%';
  insert into vd.payouts (id, shop_id, owner, shop, month, num, vol, com, net, back, rows, paid_at, by_id)
  values ('v' || lower(vd.newcode(12)), s.id, s.owner, jsonb_build_object('name', s.name, 'addr', s.addr, 'siret', s.siret, 'ibanEnd', s.iban_end), vd_pay.month, pre || lpad(n::text, 4, '0'), t, c, t - c, bk, r, vd.ms(), u.id) returning * into v;
  perform vd.say(u, 'Virement ' || v.num || ' : ' || vd.fr(v.net) || ' à ' || s.name, s.id); perform vd.bump();
  return vd.payout_json(v, true);
end $$;
-- La facture en PDF, enregistrée une seule fois : ensuite elle ne change plus. C'est là que partent l'e-mail et le message.
create or replace function public.vd_pay_pdf(id text, pdf text) returns void language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); v vd.payouts;
begin
  if not vd.can(u, 'team') then raise exception 'Réservé au propriétaire.'; end if;
  if coalesce(vd_pay_pdf.pdf, '') !~ '^JVBERi0' or length(vd_pay_pdf.pdf) > 1500000 then raise exception 'Facture illisible.'; end if;
  update vd.payouts p set pdf = vd_pay_pdf.pdf where p.id = vd_pay_pdf.id and p.pdf is null returning * into v; if not found or v.owner is null then return; end if;
  insert into vd.mails (user_id, kind, shop, ref, at) values (v.owner, 'payout', v.shop ->> 'name', 'payout|' || v.id, vd.ms());
  perform vd.notify(v.owner, 'Ton virement est parti : ' || vd.fr(v.net) || '. Ta facture est dans ton espace commerçant.'); perform vd.bump();
  begin
    perform net.http_post(url := 'https://ihtflfmzudcapspaaisy.supabase.co/functions/v1/notif', body := '{}'::jsonb,
      headers := '{"Content-Type": "application/json", "apikey": "sb_publishable_Sn-_89F__ZVZhwvH-tn-wA_rddFdu7n"}'::jsonb, timeout_milliseconds := 8000);
  exception when others then raise warning 'réveil des e-mails : %', sqlerrm; end;
end $$;
-- L'équipe voit tous les virements, un commerçant seulement les siens
create or replace function public.vd_payouts() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); a boolean := vd.can(u, 'read');
begin
  return jsonb_build_object('live', (select live from vd.settings), 'l', (select coalesce(jsonb_agg(vd.payout_json(p, false) order by p.paid_at desc), '[]'::jsonb) from vd.payouts p where a or p.owner = u.id or vd.allow(u, p.shop_id, 'argent')));
end $$;
create or replace function public.vd_payout(id text) returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); v vd.payouts;
begin
  select * into v from vd.payouts p where p.id = vd_payout.id and (p.owner = u.id or vd.can(u, 'read') or vd.allow(u, p.shop_id, 'argent')); if not found then raise exception 'Virement introuvable.'; end if;
  return vd.payout_json(v, true);
end $$;
revoke all on function vd.payout_json(vd.payouts, boolean), public.vd_pay(text, text), public.vd_pay_pdf(text, text), public.vd_payouts(), public.vd_payout(text) from public, anon, authenticated;
grant execute on function public.vd_pay(text, text), public.vd_pay_pdf(text, text), public.vd_payouts(), public.vd_payout(text) to authenticated;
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
-- 7.0
revoke all on function vd.works(vd.users, text), vd.allow(vd.users, text, text), vd.cans(jsonb), vd.xpub(uuid, jsonb), vd.shop_pay(text, jsonb), vd.shop_photo(vd.users, vd.shops, text, text), vd.wake() from public, anon, authenticated;
