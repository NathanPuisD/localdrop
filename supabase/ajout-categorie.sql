-- Hopdurab 7.2 : catégories « Fleuriste » et « Autre ». À coller après la 7.0. Ne supprime aucune donnée. Peut être relancé.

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
declare p numeric := round(vd.num(o, 'price'), 2); cmd boolean := coalesce(o ->> 'kind' = 'cmd', false); x numeric := case when cmd then p else round(vd.num(o, 'old'), 2) end; q int := vd.num(o, 'qty')::int; c record;
begin
  if vd.txt(o, 'title', 60) = '' then raise exception 'Donne un nom au produit.'; end if;
  if p is null or x is null or p <= 0 or x > 2000 then raise exception 'Indique les deux prix.'; end if;
  if p >= x and not cmd then raise exception 'Le prix Hopdurab doit être plus bas que le prix normal.'; end if;
  if q is null or q < 1 or q > 99 then raise exception 'La quantité doit être entre 1 et 99.'; end if;
  if not vd.is_hm(o ->> 'from') or not vd.is_hm(o ->> 'to') or o ->> 'from' >= o ->> 'to' then raise exception 'L''heure de fin doit être après l''heure de début.'; end if;
  if o ->> 'cat' not in ('boul', 'patis', 'pizza', 'trait', 'fruit', 'bouch', 'epic', 'fleur', 'autre') then raise exception 'Catégorie inconnue.'; end if;
  insert into vd.offers (id, shop_id, cat, title, descr, old, price, qty, qty0, day, t_from, t_to, tags, allerg, photo, created, kind, fresh)
  values (vd.ident(o ->> 'id'), s.id, o ->> 'cat', vd.txt(o, 'title', 60), vd.txt(o, 'desc', 160), x, p, q, q, d, o ->> 'from', o ->> 'to',
    vd.words(o -> 'tags', 4), vd.words(o -> 'allerg', 14), case when exists (select 1 from vd.photos where id = o ->> 'photo' and kind = 'offer') then o ->> 'photo' end, vd.ms(), case when cmd then 'cmd' else 'soir' end, vd.fresh(o, d));
  if s.status = 'active' and not cmd and not vd.closed(s, d) then
    for c in select id from vd.users where status = 'active' and exists (select 1 from jsonb_array_elements_text(alerts) w where vd.want(w, s, o)) loop
      perform vd.notify(c.id, s.name || ' vient de publier : ' || vd.txt(o, 'title', 60), o ->> 'id');
    end loop;
  end if;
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

create or replace function vd.act(u vd.users, o jsonb) returns void language plpgsql as $$
declare
  k text := o ->> 'o'; i text := o ->> 'id'; p jsonb := coalesce(o -> 'p', '{}'::jsonb);
  d text := vd.today(); h text := vd.hm(); n bigint := vd.ms();
  s vd.shops; f vd.offers; b vd.bookings; j vd.bookings; g text := case when o ->> 'grp' is not null then vd.ident(o ->> 'grp') end; v vd.reviews; x vd.users; l jsonb; c text; q int; t text; hit int := 0;
  st vd.settings; a vd.abos; dd text; hit_new boolean;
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
    elsif k = 'gift' then select * into s from vd.shops where id = i and vd.allow(u, id, 'scan');
    elsif k = 'loss_add' then select * into s from vd.shops where id = p ->> 'shopId' and owner = u.id;
    elsif k = 'loss_del' then select z.* into s from vd.shops z join vd.losses y on y.shop_id = z.id where y.id = i and z.owner = u.id;
    elsif k = 'offer_new' then select * into s from vd.shops where id = p ->> 'shopId' and vd.allow(u, id, 'publier');
    elsif k = 'sched_new' then select * into s from vd.shops where id = p ->> 'shopId' and vd.allow(u, id, 'publier');
    elsif k in ('sched_set', 'sched_del') then select z.* into s from vd.shops z join vd.scheds y on y.shop_id = z.id where y.id = i and vd.allow(u, z.id, 'publier');
    elsif k in ('offer_qty', 'offer_del') then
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
    elsif k = 'pro_x' then
      l := s.x;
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
        q := vd.num(p -> 'fid', 'n')::int; t := vd.txt(p -> 'fid', 'gift', 60);
        if (p -> 'fid' ->> 'on')::boolean and (q is null or q not between 3 and 30 or t = '') then raise exception 'Choisis un cadeau et un nombre de paniers entre 3 et 30.'; end if;
        l := l || jsonb_build_object('fid', jsonb_build_object('on', coalesce((p -> 'fid' ->> 'on')::boolean, false), 'n', coalesce(q, 10), 'gift', t, 'at', coalesce((s.x -> 'fid' ->> 'at')::bigint, n)));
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

notify pgrst, 'reload schema';
select 'Base à jour, version 7.2' as resultat;
