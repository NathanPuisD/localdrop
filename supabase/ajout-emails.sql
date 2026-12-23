-- Hopdurab 4.7 : à coller une fois dans Supabase (SQL Editor, puis Run), si la base est déjà installée.
-- Commission à 15 %, un seul paiement pour plusieurs paniers du même commerce.
-- E-mails des clients : réservation confirmée, rappel de retrait, annulation, remboursement.
-- Rien ne part tant que BREVO_KEY et MAIL_FROM ne sont pas remplis. Ne supprime aucune donnée. Peut être relancé.

-- 4.7 : commission à 15 % pour les prochaines réservations. Les anciennes gardent leur taux.
alter table vd.settings alter column commission set default 0.15;
update vd.settings set commission = 0.15 where id = 1 and commission = 0.10;
-- 4.7 : un panier ajouté plus tard rejoint la réservation du soir
create or replace function vd.act(u vd.users, o jsonb) returns void language plpgsql as $$
declare
  k text := o ->> 'o'; i text := o ->> 'id'; p jsonb := coalesce(o -> 'p', '{}'::jsonb);
  d text := vd.today(); h text := vd.hm(); n bigint := vd.ms();
  s vd.shops; f vd.offers; b vd.bookings; j vd.bookings; g text := case when o ->> 'grp' is not null then vd.ident(o ->> 'grp') end; v vd.reviews; x vd.users; l jsonb; c text; q int; t text; hit int := 0;
  st vd.settings;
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
      g = case when p ? 'g' and jsonb_typeof(p -> 'g') = 'object' and length((p -> 'g')::text) < 500 then p -> 'g' else g end
    where id = u.id; return;
  elsif k = 'read' then update vd.messages set read = true where user_id = u.id and not read; return;
  -- Formulaire de contact du site : l'équipe le lit dans le journal et dans ses messages, puis répond avec « Écrire »
  elsif k = 'contact' then
    t := vd.txt(p, 'text', 900);
    if length(t) < 5 then raise exception 'Écris ton message.'; end if;
    if (select count(*) from vd.log where who = u.email and what like 'Contact : %' and at > n - 86400000) >= 5 then raise exception 'Tu as déjà envoyé 5 messages aujourd''hui. Réessaie demain.'; end if;
    perform vd.say(u, 'Contact : ' || t, u.id::text);
    for x in select * from vd.users where role = 'admin' and status = 'active' and team in ('owner', 'manager', 'support') loop perform vd.notify(x.id, 'Message de ' || u.name || ' (' || u.email || ') : ' || left(t, 300)); end loop; return;
  elsif k = 'ref' then
    select * into x from vd.users where code = upper(btrim(coalesce(o ->> 'code', '')));
    if not found then raise exception 'Code de parrainage introuvable.'; end if;
    if x.id = u.id then raise exception 'C''est ton propre code.'; end if;
    if u.ref_by is not null then raise exception 'Tu as déjà été parrainé.'; end if;
    if x.role <> u.role then raise exception 'Ce code est pour un autre type de compte.'; end if;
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
  elsif k = 'shop_fix' and u.role in ('client', 'merchant') then
    select * into s from vd.shops where id = i and owner = u.id and status = 'fix';
    if not found then raise exception 'Cette fiche n''attend pas de correction.'; end if;
    if coalesce(p ->> 'siret', '') !~ '^[0-9]{14}$' then raise exception 'Le SIRET doit faire 14 chiffres.'; end if;
    perform vd.shop_patch(i, p);
    update vd.shops set siret = p ->> 'siret', iban_end = coalesce(nullif(vd.txt(p, 'ibanEnd', 4), ''), iban_end), status = 'pending', why = '' where id = i;
    perform vd.say(u, 'Fiche corrigée : ' || s.name, i); return;
  -- Demande d'espace commerçant : ouverte à tout compte, invisible des clients tant que l'équipe n'a pas validé
  elsif k = 'shop_new' and u.role in ('client', 'merchant') then
    if exists (select 1 from vd.shops where id = i and owner = u.id) then return; end if;
    if u.role = 'client' and exists (select 1 from vd.shops where owner = u.id and status <> 'refused') then raise exception 'Ta demande est déjà en cours de vérification.'; end if;
    if (select count(*) from vd.shops where owner = u.id) >= (case when u.role = 'client' then 4 else 10 end) then raise exception 'Nombre de commerces maximum atteint.'; end if;
    if vd.txt(p, 'name', 50) = '' then raise exception 'Indique le nom du commerce.'; end if;
    if vd.txt(p, 'addr', 120) = '' then raise exception 'Indique l''adresse du commerce.'; end if;
    if coalesce(p ->> 'siret', '') !~ '^[0-9]{14}$' then raise exception 'Le SIRET doit faire 14 chiffres.'; end if;
    if p ->> 'cat' not in ('boul', 'patis', 'pizza', 'trait', 'fruit') then raise exception 'Catégorie inconnue.'; end if;
    insert into vd.shops (id, owner, name, cat, addr, siret, iban_end, created)
    values (vd.ident(i), u.id, vd.txt(p, 'name', 50), p ->> 'cat', vd.txt(p, 'addr', 120), p ->> 'siret', vd.txt(p, 'ibanEnd', 4), n);
    perform vd.say(u, 'Demande d''inscription : ' || vd.txt(p, 'name', 50), i);
    if p ? 'lat' then perform vd.shop_patch(i, p); end if; return;
  end if;

  -- ===== Client =====
  if u.role = 'client' then
    if k = 'book' then
      if exists (select 1 from vd.bookings where id = o -> 'lines' -> 0 ->> 'id' and user_id = u.id) then return; end if;
      if jsonb_typeof(o -> 'lines') <> 'array' or jsonb_array_length(o -> 'lines') not between 1 and 10 then raise exception 'Réservation invalide.'; end if;
      if (select count(*) from vd.bookings where user_id = u.id and status = 'pending') >= 20 then raise exception 'Tu as déjà beaucoup de réservations en cours.'; end if;
      c := o ->> 'code';
      for l in select value from jsonb_array_elements(o -> 'lines') loop
        select * into f from vd.offers where id = l ->> 'offer' and not gone;
        if not found then raise exception 'Cette offre n''est plus disponible.'; end if;
        if s.id is null then
          select * into s from vd.shops where id = f.shop_id;
          if s.status <> 'active' or vd.closed(s, d) then raise exception 'Cette offre n''est plus disponible.'; end if;
          -- Déjà une réservation ce soir dans ce commerce, à la même heure : on la complète. Un seul paiement, un seul code.
          select * into j from vd.bookings y where y.user_id = u.id and y.shop_id = s.id and y.day = d and y.status = 'pending' and y.pay = 'authorized' and y.t_to > h
            and not exists (select 1 from jsonb_array_elements(o -> 'lines') w join vd.offers z on z.id = w ->> 'offer' where z.t_from > y.t_from or z.t_to < y.t_to) order by y.created, y.id limit 1;
          if j.id is not null then
            c := j.code; g := coalesce(j.grp, j.id); update vd.bookings set grp = g where id = j.id and grp is null;
            o := o || jsonb_build_object('from', j.t_from, 'to', j.t_to, 'method', j.method);
          end if;
          while j.id is null and (c is null or c !~ '^[A-Z2-9]{4}$' or exists (select 1 from vd.bookings where shop_id = s.id and day = d and code = c)) loop c := vd.newcode(4); end loop;
        elsif s.id <> f.shop_id then raise exception 'Réservation invalide.'; end if;
        q := vd.num(l, 'qty')::int;
        if f.day <> d or f.t_to <= h or q is null or q < 1 or f.qty < q then raise exception 'Cette offre n''est plus disponible.'; end if;
        t := case when vd.is_hm(o ->> 'from') and o ->> 'from' >= f.t_from and o ->> 'from' < f.t_to then o ->> 'from' else f.t_from end;
        update vd.offers set qty = qty - q where id = f.id;
        insert into vd.bookings (id, user_id, shop_id, offer_id, title, price, old, qty, code, grp, day, t_from, t_to, method, amount, com, created)
        values (vd.ident(l ->> 'id'), u.id, s.id, f.id, f.title, f.price, f.old, q, c, g, d, t,
          case when vd.is_hm(o ->> 'to') and o ->> 'to' <= f.t_to and o ->> 'to' > t then o ->> 'to' else f.t_to end,
          case when o ->> 'method' = 'applepay' then 'applepay' else 'card' end, round(f.price * q, 2), st.commission, n);
        delete from vd.waits where offer_id = f.id and user_id = u.id;
      end loop;
      perform vd.notify(s.owner, 'Nouvelle réservation : code ' || c); return;
    elsif k in ('cancel', 'uncancel', 'coming') then
      select * into b from vd.bookings where id = i and user_id = u.id;
      if not found then raise exception 'Réservation introuvable.'; end if;
      if k = 'cancel' then
        if b.status = 'cancelled' then return; end if;
        if b.status <> 'pending' or b.day <> d or h >= b.t_from then raise exception 'Le créneau a commencé : cette réservation ne peut plus être annulée.'; end if;
        update vd.bookings set status = 'cancelled', cancelled_by = 'me', cancelled_at = n, pay = 'released' where id = i;
        update vd.offers set qty = least(999, qty + b.qty) where id = b.offer_id;
        perform vd.freed(b.offer_id);
        perform vd.notify((select owner from vd.shops where id = b.shop_id), 'Réservation annulée par le client : code ' || b.code);
      elsif k = 'uncancel' then
        if b.status = 'pending' then return; end if;
        if b.status <> 'cancelled' or b.cancelled_by <> 'me' or n - b.cancelled_at > 120000 or b.t_to <= h then raise exception 'Cette annulation est définitive.'; end if;
        update vd.offers set qty = qty - b.qty where id = b.offer_id and not gone and qty >= b.qty;
        if not found then raise exception 'L''offre n''est plus disponible.'; end if;
        update vd.bookings set status = 'pending', cancelled_by = null, cancelled_at = null, pay = 'authorized' where id = i;
      else update vd.bookings set coming = case when (o ->> 'on')::boolean then n end where id = i and status = 'pending'; end if;
      return;
    elsif k = 'review' then
      select * into b from vd.bookings where id = p ->> 'resId' and user_id = u.id;
      if not found or b.status <> 'done' or n - coalesce(b.done_at, b.created) > 172800000 then raise exception 'Tu peux noter un retrait pendant 48 heures.'; end if;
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
      perform vd.notify((select owner from vd.shops where id = b.shop_id), 'Un client signale un problème : code ' || b.code);
      perform vd.say(u, 'Problème signalé : ' || b.code, b.id); return;
    elsif k = 'wait' then
      if (o ->> 'on')::boolean then insert into vd.waits select id, u.id from vd.offers where id = i and not gone and day = d on conflict do nothing;
      else delete from vd.waits where offer_id = i and user_id = u.id; end if; return;
    end if;

  -- ===== Commerçant =====
  elsif u.role = 'merchant' then

    -- À partir d'ici, il faut posséder le commerce concerné
    if k in ('shop_set', 'boost', 'boostfree') then select * into s from vd.shops where id = i and owner = u.id;
    elsif k = 'offer_new' then select * into s from vd.shops where id = p ->> 'shopId' and owner = u.id;
    elsif k = 'sched_new' then select * into s from vd.shops where id = p ->> 'shopId' and owner = u.id;
    elsif k in ('sched_set', 'sched_del') then select z.* into s from vd.shops z join vd.scheds y on y.shop_id = z.id where y.id = i and z.owner = u.id;
    elsif k in ('offer_qty', 'offer_del') then
      select z.* into s from vd.shops z join vd.offers y on y.shop_id = z.id where y.id = i and z.owner = u.id; select * into f from vd.offers where id = i;
    elsif k in ('done', 'undone', 'mcancel', 'unmcancel') then
      select z.* into s from vd.shops z join vd.bookings y on y.shop_id = z.id where y.id = i and z.owner = u.id; select * into b from vd.bookings where id = i;
    elsif k in ('reply', 'report') then
      select z.* into s from vd.shops z join vd.reviews y on y.shop_id = z.id where y.id = i and z.owner = u.id;
    elsif k = 'issue_ok' then select z.* into s from vd.shops z join vd.issues y on y.shop_id = z.id where y.id = i and z.owner = u.id;
    else raise exception 'Action non autorisée.'; end if;
    if s.id is null then raise exception 'Ce commerce n''est pas le tien.'; end if;

    if k = 'shop_set' then perform vd.shop_patch(i, p);
    elsif k = 'boost' then update vd.shops set boost = (o ->> 'on')::boolean and status = 'active', boost_until = null where id = i;
      perform vd.say(u, case when (o ->> 'on')::boolean then 'Boost activé : ' else 'Boost arrêté : ' end || s.name, i);
    elsif k = 'boostfree' then
      update vd.users set credit = credit - 1 where id = u.id and credit > 0;
      if not found then raise exception 'Tu n''as plus de mois offert.'; end if;
      update vd.shops set boost = true, boost_until = n + 30 * 86400000::bigint where id = i;
    elsif k = 'offer_new' then
      if s.status not in ('active', 'pending') then raise exception 'Ce commerce est suspendu.'; end if;
      if vd.closed(s, d) then raise exception 'Ton commerce est fermé : rouvre-le pour publier.'; end if;
      select * into f from vd.offers where id = p ->> 'id';
      if found then
        if f.shop_id <> s.id then raise exception 'Identifiant invalide.'; end if;
        update vd.offers set gone = false where id = f.id; return;
      end if;
      if p ->> 'to' <= h then raise exception 'Ce créneau est déjà passé : choisis une heure de fin plus tard.'; end if;
      if (select count(*) from vd.offers where shop_id = s.id and day = d and not gone) >= 60 then raise exception 'Trop d''offres publiées aujourd''hui.'; end if;
      perform vd.photo(u, p ->> 'photo', o ->> 'photo', 'offer', s.id);
      perform vd.put_offer(s, p, d);
    elsif k = 'offer_qty' then
      update vd.offers set qty = greatest(0, least(99, qty + coalesce(vd.num(o, 'dq'), 0)::int)) where id = i;
      if vd.num(o, 'dq') > 0 then perform vd.freed(i); end if;
    elsif k = 'offer_del' then update vd.offers set gone = true where id = i;
    elsif k = 'done' then
      if b.status = 'done' then return; end if;
      if b.status <> 'pending' then raise exception 'Cette réservation ne peut plus être validée.'; end if;
      update vd.bookings set status = 'done', done_at = n, pay = case when pay = 'authorized' then 'captured' else pay end, captured_at = n where id = i;
    elsif k = 'undone' then
      if b.status = 'done' and n - b.done_at < 300000 and b.t_to > h and not exists (select 1 from vd.reviews where res_id = i) then
        update vd.bookings set status = 'pending', done_at = null, pay = 'authorized', captured_at = null where id = i;
      elsif b.status <> 'pending' then raise exception 'Trop tard pour annuler cette action.'; end if;
    elsif k = 'mcancel' then
      if b.status = 'cancelled' then return; end if;
      if b.status <> 'pending' then raise exception 'Cette réservation ne peut plus être annulée.'; end if;
      perform vd.give_back(b, 'shop');
      perform vd.notify(b.user_id, s.name || ' a annulé ta réservation : rien n''a été prélevé.');
    elsif k = 'unmcancel' then
      if b.status = 'cancelled' and b.cancelled_by = 'shop' and n - b.cancelled_at < 120000 then
        update vd.bookings set status = 'pending', cancelled_by = null, cancelled_at = null, pay = 'authorized' where id = i;
        perform vd.notify(b.user_id, s.name || ' a rétabli ta réservation.');
      elsif b.status <> 'pending' then raise exception 'Trop tard pour annuler cette action.'; end if;
    elsif k = 'reply' then update vd.reviews set reply = nullif(vd.txt(o, 'text', 300), ''), reply_at = n where id = i;
    elsif k = 'report' then
      update vd.reviews set reported = true, kept = false where id = i and not kept;
      perform vd.say(u, 'Avis signalé par ' || s.name, i);
    elsif k = 'issue_ok' then perform vd.decide(u, i, true, 'shop', '');
    elsif k = 'sched_new' then
      if (select count(*) from vd.scheds where shop_id = s.id) >= 30 then raise exception 'Trop de paniers programmés.'; end if;
      if not vd.is_hm(p ->> 'at') or jsonb_typeof(p -> 'days') <> 'array' or jsonb_typeof(p -> 'tpl') <> 'object' or length((p -> 'tpl')::text) > 3000 then raise exception 'Programmation invalide.'; end if;
      if not vd.is_hm(p -> 'tpl' ->> 'from') or not vd.is_hm(p -> 'tpl' ->> 'to') or vd.num(p -> 'tpl', 'price') is null or vd.num(p -> 'tpl', 'old') is null then raise exception 'Programmation invalide.'; end if;
      perform vd.photo(u, p -> 'tpl' ->> 'photo', o ->> 'photo', 'offer', s.id);
      insert into vd.scheds (id, shop_id, tpl, days, at, active, last)
      values (vd.ident(i), s.id, (p -> 'tpl') || jsonb_build_object('tags', vd.words(p -> 'tpl' -> 'tags', 4), 'allerg', vd.words(p -> 'tpl' -> 'allerg', 14)),
        (select coalesce(jsonb_agg(y), '[]'::jsonb) from (select distinct y::int y from jsonb_array_elements_text(p -> 'days') y where y ~ '^[0-6]$') z), p ->> 'at', coalesce((p ->> 'on')::boolean, true), '')
      on conflict (id) do nothing;
    elsif k = 'sched_set' then update vd.scheds set active = (o ->> 'on')::boolean where id = i;
    elsif k = 'sched_del' then delete from vd.scheds where id = i;
    end if;
    return;

  -- ===== Équipe Hopdurab =====
  elsif u.role = 'admin' then
    if k in ('adm_shop', 'adm_shop_edit', 'adm_offer_del', 'adm_boost') then
      if not vd.can(u, 'shops') then raise exception 'Ton rôle ne permet pas cette action.'; end if;
      if k = 'adm_offer_del' then
        update vd.offers set gone = true where id = i returning * into f;
        if not found then raise exception 'Offre introuvable.'; end if;
        perform vd.say(u, 'Offre retirée : ' || f.title, f.shop_id);
        perform vd.notify((select owner from vd.shops where id = f.shop_id), 'Hopdurab a retiré ton offre : ' || f.title); return;
      end if;
      select * into s from vd.shops where id = i;
      if not found then raise exception 'Commerce introuvable.'; end if;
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
      update vd.users set status = case when o ->> 'status' = 'suspended' then 'suspended' else 'active' end where id = x.id;
      perform vd.say(u, case when o ->> 'status' = 'suspended' then 'Compte suspendu : ' else 'Compte réactivé : ' end || x.email, i); return;
    elsif k in ('adm_refund', 'adm_void') then
      if not vd.can(u, 'refund') then raise exception 'Ton rôle ne permet pas cette action.'; end if;
      select * into b from vd.bookings where id = i;
      if not found then raise exception 'Réservation introuvable.'; end if;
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
      if k = 'adm_issue' then perform vd.decide(u, i, (o ->> 'ok')::boolean, 'admin', o ->> 'answer'); return; end if;
      update vd.reviews set hidden = (o ->> 'hidden')::boolean, reported = false, kept = not (o ->> 'hidden')::boolean where id = i returning * into v;
      if not found then raise exception 'Avis introuvable.'; end if;
      perform vd.say(u, case when v.hidden then 'Avis masqué (' else 'Avis conservé (' end || (select name from vd.shops where id = v.shop_id) || ')', v.shop_id); return;
    elsif k = 'adm_settings' then
      if not vd.can(u, 'settings') then raise exception 'Ton rôle ne permet pas cette action.'; end if;
      if not coalesce(vd.num(p, 'commission') between 0 and 0.5 and vd.num(p, 'boostPrice') between 0 and 100 and vd.num(p, 'maxBoost') between 0 and 20, false) then
        raise exception 'Valeurs possibles : commission 0 à 50 %%, Boost 0 à 100 €, 0 à 20 places.'; end if;
      update vd.settings set commission = vd.num(p, 'commission'), boost_price = round(vd.num(p, 'boostPrice'), 2), max_boost = vd.num(p, 'maxBoost')::int where id = 1;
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
        update vd.users set role = 'client', team = null where id = x.id;
      else
        if o ->> 'team' not in ('owner', 'manager', 'support', 'reader') then raise exception 'Rôle inconnu.'; end if;
        if exists (select 1 from vd.shops where owner = x.id) then raise exception 'Ce compte possède un commerce : utilise un autre e-mail.'; end if;
        update vd.users set role = 'admin', team = o ->> 'team' where id = x.id;
      end if;
      perform vd.say(u, 'Équipe : ' || x.email || ' → ' || case o ->> 'team' when 'owner' then 'propriétaire' when 'manager' then 'gestionnaire' when 'support' then 'support' when 'reader' then 'lecture seule' else 'retiré' end, x.id::text); return;
    end if;
  end if;
  raise exception 'Action non autorisée.';
end $$;
select vd.bump();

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
    returning x.id, x.user_id, x.kind, x.shop, x.why, x.ref),
  d as (select m.*, case when m.ref <> '' then (select jsonb_build_object('code', min(b.code), 'day', min(b.day), 'from', min(b.t_from), 'to', min(b.t_to), 'total', sum(b.amount), 'addr', min(s.addr), 'note', min(s.note),
        'lines', jsonb_agg(jsonb_build_object('n', b.qty, 't', b.title, 'a', b.amount) order by b.created, b.id))
      from vd.bookings b join vd.shops s on s.id = b.shop_id
      where b.user_id = m.user_id and b.shop_id || '|' || b.day || '|' || b.code = m.ref and case when m.kind in ('booked', 'remind') then b.status = 'pending' when m.kind = 'refund' then b.pay = 'refunded' else b.status = 'cancelled' end
      having count(*) > 0) end as det from m)
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'to', w.email, 'name', w.name, 'kind', d.kind, 'shop', d.shop, 'why', d.why, 'd', d.det) order by d.id), '[]'::jsonb) into r
  from d join vd.users w on w.id = d.user_id and w.status = 'active' where w.email <> '' and (d.ref = '' or d.det is not null);
  return r;
end $$;

-- ---------- Droits ----------
revoke all on function vd.booking_mail() from public, anon, authenticated;
revoke all on function public.vd_mail_take() from public, anon, authenticated;
grant execute on function public.vd_mail_take() to service_role;
notify pgrst, 'reload schema';

select case when (select commission from vd.settings) <> 0.10 and exists (select 1 from pg_trigger where tgname = 'booking_mail') and not has_function_privilege('anon', 'public.vd_mail_take()', 'execute')
  then 'Base à jour, version 4.7' else 'Il manque quelque chose' end as resultat;
