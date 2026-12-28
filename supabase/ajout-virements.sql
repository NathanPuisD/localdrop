-- Hopdurab 6.2 : le bouton « Verser », les factures figées et leur envoi par e-mail.
-- À coller en entier dans Supabase > SQL Editor > New query, puis Run. Après la mise à jour 6.0. Peut être relancé sans rien perdre.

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
  select * into s from vd.shops where id = vd_pay.shop; if not found then raise exception 'Commerce introuvable.'; end if;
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
  return jsonb_build_object('live', (select live from vd.settings), 'l', (select coalesce(jsonb_agg(vd.payout_json(p, false) order by p.paid_at desc), '[]'::jsonb) from vd.payouts p where a or p.owner = u.id));
end $$;
create or replace function public.vd_payout(id text) returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare u vd.users := vd.me(); v vd.payouts;
begin
  select * into v from vd.payouts p where p.id = vd_payout.id and (p.owner = u.id or vd.can(u, 'read')); if not found then raise exception 'Virement introuvable.'; end if;
  return vd.payout_json(v, true);
end $$;
revoke all on function vd.payout_json(vd.payouts, boolean), public.vd_pay(text, text), public.vd_pay_pdf(text, text), public.vd_payouts(), public.vd_payout(text) from public, anon, authenticated;
grant execute on function public.vd_pay(text, text), public.vd_pay_pdf(text, text), public.vd_payouts(), public.vd_payout(text) to authenticated;

-- L'e-mail du virement, avec la facture
create or replace function public.vd_mail_take() returns jsonb language plpgsql security definer set search_path = vd, pg_temp as $$
declare r jsonb;
begin
  with m as (
    update vd.mails x set taken = vd.ms(), tries = x.tries + 1 where x.id in (select y.id from vd.mails y
      where y.tries < 3 and y.at > vd.ms() - case when y.kind = 'remind' then 1800000 else 86400000 end and coalesce(y.taken, 0) < vd.ms() - 600000 order by y.id limit 50 for update skip locked)
    returning x.id, x.user_id, x.kind, x.shop, x.why, x.ref),
  d as (select m.*, case when m.kind = 'payout' then (select jsonb_build_object('num', p.num, 'month', p.month, 'vol', p.vol, 'com', p.com, 'net', p.net, 'iban', p.shop ->> 'ibanEnd', 'pdf', p.pdf) from vd.payouts p where 'payout|' || p.id = m.ref and p.pdf is not null)
    when m.ref <> '' then (select jsonb_build_object('code', min(b.code), 'day', min(b.day), 'from', min(b.t_from), 'to', min(b.t_to), 'total', sum(b.amount), 'addr', min(s.addr), 'note', min(s.note),
        'lines', jsonb_agg(jsonb_build_object('n', b.qty, 't', b.title, 'a', b.amount) order by b.created, b.id))
      from vd.bookings b join vd.shops s on s.id = b.shop_id
      where b.user_id = m.user_id and b.shop_id || '|' || b.day || '|' || b.code = m.ref and case when m.kind in ('booked', 'remind') then b.status = 'pending' when m.kind = 'refund' then b.pay = 'refunded' else b.status = 'cancelled' end
      having count(*) > 0) end as det from m)
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'to', w.email, 'name', w.name, 'kind', d.kind, 'shop', d.shop, 'why', d.why, 'd', d.det) order by d.id), '[]'::jsonb) into r
  from d join vd.users w on w.id = d.user_id and w.status = 'active' where w.email <> '' and (d.ref = '' or d.det is not null);
  return r;
end $$;

-- La sauvegarde garde aussi les virements (sans les PDF, qui se refont)
create or replace function vd.save_all() returns jsonb language plpgsql as $$
declare r jsonb := '{}'; t text; l jsonb;
begin
  foreach t in array array['settings', 'users', 'accords', 'shops', 'offers', 'bookings', 'reviews', 'issues', 'scheds', 'staff', 'losses', 'gifts', 'abos', 'waits', 'payouts', 'messages', 'log'] loop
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
  foreach t in array array['users', 'accords', 'shops', 'offers', 'bookings', 'reviews', 'issues', 'scheds', 'staff', 'losses', 'gifts', 'abos', 'waits', 'payouts', 'messages', 'log'] loop
    select coalesce(jsonb_agg(case
        when t = 'users' and not coalesce(v ->> 'ref_by' = any (ids), false) then v || '{"ref_by":null}'
        when t in ('shops', 'payouts') and not coalesce(v ->> 'owner' = any (ids), false) then v || '{"owner":null}'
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


revoke all on function vd.save_all(), vd.restore(jsonb), public.vd_mail_take() from public, anon, authenticated;
grant execute on function public.vd_mail_take() to service_role;
notify pgrst, 'reload schema';
select 'Base à jour, version 6.2' as resultat;
