\set ON_ERROR_STOP on
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000001', 'client@x.fr', '{"name":"Nathan"}'), ('00000000-0000-0000-0000-000000000002', 'pro@x.fr', '{"name":"Karim","role":"merchant"}'), ('00000000-0000-0000-0000-000000000003', 'autre@x.fr', '{"name":"Lea"}');
insert into auth.sessions (id, user_id, user_agent) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Chrome'), ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'iPhone'), ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003', 'Autre');
create function pg_temp.moi(n int) returns void language plpgsql as $$ begin perform set_config('t.uid', '00000000-0000-0000-0000-00000000000' || n, false); perform set_config('t.sid', '10000000-0000-0000-0000-00000000000' || n, false); end $$;
create function pg_temp.fait(o jsonb) returns jsonb language plpgsql as $$ declare r jsonb; begin r := public.vd_push('t' || replace(gen_random_uuid()::text, '-', ''), jsonb_build_array(o)); return r -> 'errors'; end $$;

do $$ declare r jsonb; j text := vd.today(); begin
  perform pg_temp.moi(2); perform public.vd_pull(); perform pg_temp.moi(3); perform public.vd_pull(); perform pg_temp.moi(1); perform public.vd_pull();
  insert into vd.shops (id, owner, name, cat, addr, lat, lng, status, created, win) values ('s1', '00000000-0000-0000-0000-000000000002', 'Chez Karim', 'boul', '1 rue du Four', 48.85, 2.35, 'active', 1, 60);
  insert into vd.offers (id, shop_id, cat, title, descr, old, price, qty, qty0, day, t_from, t_to, tags, allerg, created) values ('o1', 's1', 'boul', 'Croissants', '', 7, 3.5, 3, 3, j, '00:00', '23:59', '[]', '["gluten"]', 1), ('o2', 's1', 'boul', 'Baguettes', '', 3, 1.2, 1, 1, j, '00:00', '23:59', '[]', '[]', 1);
  delete from vd.mails; delete from net.appels;

  -- Réserver deux paniers : un seul code, un seul e-mail
  r := pg_temp.fait('{"o":"book","id":"resa0001","grp":"resa0001","code":"ABCD","method":"card","lines":[{"id":"resa0001","offer":"o1","qty":2},{"id":"resa0002","offer":"o2","qty":1}]}');
  assert r = '[]', 'réservation refusée : ' || r::text;
  assert (select qty from vd.offers where id = 'o1') = 1, 'le stock ne baisse pas';
  assert (select count(*) from vd.mails where kind = 'booked') = 1, 'il faut un seul e-mail de confirmation';
  assert (select count(*) from net.appels) >= 1, 'la fonction d''envoi n''est pas réveillée';
  r := public.vd_mail_take();
  assert jsonb_array_length(r) = 1 and r #>> '{0,to}' = 'client@x.fr' and jsonb_array_length(r #> '{0,d,lines}') = 2 and (r #>> '{0,d,total}')::numeric = 8.2 and r #>> '{0,d,code}' = 'ABCD', 'détail de l''e-mail faux : ' || r::text;
  assert jsonb_array_length(public.vd_mail_take()) = 0, 'un e-mail part deux fois';

  -- Un panier ajouté plus tard rejoint la réservation : même code, un seul paiement, un nouvel e-mail complet
  assert (select commission = 0.20 and com_cmd = 0.20 from vd.settings) and (select min(com) from vd.bookings) = 0.20, 'la commission n''est pas à 20 %';
  insert into vd.offers (id, shop_id, cat, title, descr, old, price, qty, qty0, day, t_from, t_to, tags, allerg, created) values ('o3', 's1', 'boul', 'Tarte', '', 9, 0.5, 2, 2, j, '00:00', '23:59', '[]', '[]', 1), ('o4', 's1', 'boul', 'Pain', '', 2, 1, 2, 2, j, '00:00', '23:58', '[]', '[]', 1);
  r := pg_temp.fait('{"o":"book","id":"resa0003","code":"WXYZ","method":"card","lines":[{"id":"resa0003","offer":"o3","qty":1}]}');
  assert r = '[]' and (select code || grp from vd.bookings where id = 'resa0003') = 'ABCDresa0001', 'le panier ajouté ne rejoint pas la réservation : ' || r::text;
  r := public.vd_mail_take(); assert (r #>> '{0,d,total}')::numeric = 8.7 and jsonb_array_length(r #> '{0,d,lines}') = 3, 'confirmation après ajout fausse : ' || r::text;
  -- Une autre heure de retrait : réservation à part
  r := pg_temp.fait('{"o":"book","id":"resa0004","code":"WXYZ","method":"card","lines":[{"id":"resa0004","offer":"o4","qty":1}]}');
  assert r = '[]' and (select code from vd.bookings where id = 'resa0004') = 'WXYZ', 'deux heures de retrait réunies';
  delete from vd.bookings where id in ('resa0003', 'resa0004'); delete from vd.mails;

  -- Plus de stock : refus
  perform pg_temp.moi(3);
  r := pg_temp.fait('{"o":"book","id":"autre001","code":"EFGH","method":"card","lines":[{"id":"autre001","offer":"o2","qty":1}]}');
  assert jsonb_array_length(r) = 1, 'on a vendu un panier qui n''existe plus';
  -- Personne ne voit ni n'annule la réservation d'un autre
  assert jsonb_array_length(public.vd_pull() -> 'res') = 0, 'réservations d''un autre visibles';
  r := pg_temp.fait('{"o":"cancel","id":"resa0001"}'); assert jsonb_array_length(r) = 1, 'annulation de la réservation d''un autre';
  r := pg_temp.fait('{"o":"adm_user","id":"00000000-0000-0000-0000-000000000001","status":"suspended"}'); assert jsonb_array_length(r) = 1, 'un client agit comme un admin';

  -- Rappel : coupé par le réglage, puis envoyé
  update vd.users set g = '{"nm":"1"}' where email = 'client@x.fr'; update vd.bookings set nudged = true where id = 'resa0001';
  assert (select count(*) from vd.mails where kind = 'remind') = 0, 'rappel envoyé malgré le réglage';
  update vd.users set g = '{}' where email = 'client@x.fr'; update vd.bookings set nudged = false; update vd.bookings set nudged = true;
  assert (select count(*) from vd.mails where kind = 'remind') = 1, 'il faut un seul rappel';
  delete from vd.mails;

  -- Le commerce annule, puis un remboursement
  update vd.bookings set status = 'cancelled', cancelled_by = 'shop', pay = 'released' where id = 'resa0001';
  assert public.vd_mail_take() #>> '{0,kind}' = 'shopoff', 'annulation par le commerce sans e-mail';
  update vd.bookings set status = 'done', pay = 'captured', done_at = 1 where id = 'resa0002'; update vd.bookings set pay = 'refunded' where id = 'resa0002';
  r := public.vd_mail_take(); assert r #>> '{0,kind}' = 'refund' and (r #>> '{0,d,total}')::numeric = 1.2, 'remboursement faux : ' || r::text;

  -- Notifications : sortes coupées et heures calmes
  perform pg_temp.moi(1);
  assert (select vd.may_push(jsonb_populate_record(u, '{"g":{"q":"00:00-23:59"}}'), 'À retirer avant 19:00 : x') and not vd.may_push(jsonb_populate_record(u, '{"g":{"q":"00:00-23:59"}}'), 'Boul vient de publier : pain') and not vd.may_push(jsonb_populate_record(u, '{"g":{"no":["h"]}}'), 'Hopdurab : info') from vd.users u where email = 'client@x.fr'), 'choix des notifications non respecté';
  -- Appareils : seulement les siens
  assert jsonb_array_length(public.vd_sessions()) = 2, 'appareils faux';
  -- Adresse changée et confirmée : recopiée
  update auth.users set email = 'neuf@x.fr' where email = 'client@x.fr'; perform public.vd_pull();
  assert exists (select 1 from vd.users where email = 'neuf@x.fr'), 'nouvelle adresse non recopiée';
  -- Suppression du compte
  perform public.vd_delete_me(); assert not exists (select 1 from vd.users where email = 'neuf@x.fr'), 'compte non supprimé';
end $$;

-- 4.8 : Hopdurab Pro, commandes pour un autre jour, panier de la semaine
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000004', 'employe@x.fr', '{"name":"Sofia","role":"merchant"}'), ('00000000-0000-0000-0000-000000000005', 'pirate@x.fr', '{"name":"Max","role":"merchant"}');
insert into auth.sessions (id, user_id) values ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002'), ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000004'), ('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000005');
do $$ declare r jsonb; v jsonb; j text := vd.today(); j2 text := to_char(vd.loc() + interval '2 days', 'YYYY-MM-DD'); w int := extract(dow from vd.loc())::int; c text; k text; begin
  perform pg_temp.moi(4); perform public.vd_pull(); perform pg_temp.moi(5); perform public.vd_pull(); perform pg_temp.moi(2);
  -- Sans Pro : aucun outil Pro, mais la vente marche
  foreach k in array array['{"o":"pro_msg","id":"s1","text":"Coucou les voisins"}', '{"o":"pro_x","id":"s1","p":{"story":"x"}}', '{"o":"pro_boost","id":"s1"}', '{"o":"pro_boost","id":"s1"}', '{"o":"kit","id":"s1"}', '{"o":"loss_add","id":"perte001","p":{"shopId":"s1","title":"Pain","qty":1,"cost":1,"day":"' || j || '"}}'] loop
    r := pg_temp.fait(k::jsonb); assert r #>> '{0,msg}' = 'Il faut Hopdurab Pro pour ça.', 'outil Pro ouvert sans Pro : ' || k || r::text; end loop;
  r := pg_temp.fait(jsonb_build_object('o', 'offer_new', 'id', 'gratuit1', 'p', jsonb_build_object('id', 'gratuit1', 'shopId', 's1', 'cat', 'boul', 'title', 'Pain', 'old', 3, 'price', 1, 'qty', 5, 'from', '00:00', 'to', '23:59'))); assert r = '[]', 'publier demande le Pro : ' || r::text;
  -- Mois offert, une seule fois
  r := pg_temp.fait('{"o":"pro","on":true}'); assert r = '[]' and (select pro_on and pro_paid = 0 and pro_until > vd.ms() + 29 * 86400000::bigint from vd.users where email = 'pro@x.fr'), 'mois offert faux : ' || r::text;
  r := pg_temp.fait('{"o":"pro","on":false}'); assert vd.ispro('00000000-0000-0000-0000-000000000002'), 'arrêter le Pro le coupe avant la fin';
  update vd.users set pro_until = 1 where email = 'pro@x.fr'; assert not vd.ispro('00000000-0000-0000-0000-000000000002');
  perform pg_temp.fait('{"o":"pro","on":true}'); assert (select pro_paid from vd.users where email = 'pro@x.fr') = 1, 'deuxième mois offert';
  update vd.users set pro_until = 1 where email = 'pro@x.fr'; perform public.vd_pull(); assert (select pro_paid = 2 and pro_until > vd.ms() from vd.users where email = 'pro@x.fr'), 'le Pro n''est pas reconduit';
  -- Page, fidélité, lien dangereux
  r := pg_temp.fait('{"o":"pro_x","id":"s1","p":{"story":"Depuis 1998","link":"https://karim.example/pain","fid":{"on":true,"n":3,"gift":"un café"}}}'); assert r = '[]', 'page Pro refusée : ' || r::text;
  r := pg_temp.fait('{"o":"pro_x","id":"s1","p":{"link":"javascript:alert(1)"}}'); assert jsonb_array_length(r) = 1, 'lien dangereux accepté';
  assert public.vd_public() #>> '{shops,0,x,story}' = 'Depuis 1998', 'la page Pro ne se voit pas';
  -- Message : seulement aux abonnés, un par jour
  r := pg_temp.fait('{"o":"pro_msg","id":"s1","text":"Il reste 6 croissants"}'); assert r #>> '{0,msg}' like 'Personne%', 'message sans abonné : ' || r::text;
  update vd.users set alerts = '["s1"]' where email = 'autre@x.fr';
  r := pg_temp.fait('{"o":"pro_msg","id":"s1","text":"Il reste 6 croissants"}'); assert r = '[]' and exists (select 1 from vd.messages m join vd.users u on u.id = m.user_id where u.email = 'autre@x.fr' and m.txt = 'Chez Karim te dit : Il reste 6 croissants'), 'message non reçu : ' || r::text;
  r := pg_temp.fait('{"o":"pro_msg","id":"s1","text":"Encore un message"}'); assert jsonb_array_length(r) = 1, 'deux messages le même jour';
  -- Boost compris : quatre soirs par mois
  for i in 1..4 loop perform pg_temp.fait('{"o":"pro_boost","id":"s1"}'); assert (select boost and boost_until > vd.ms() from vd.shops where id = 's1'); update vd.shops set boost = false, boost_until = null where id = 's1'; end loop;
  r := pg_temp.fait('{"o":"pro_boost","id":"s1"}'); assert jsonb_array_length(r) = 1, 'un cinquième Boost compris';
  -- Équipe : l'employé remet un panier, mais ne voit pas les comptes et ne touche pas à la fiche
  select email into c from vd.users where id = '00000000-0000-0000-0000-000000000004'; if c is null then perform pg_temp.moi(4); perform vd.me(); select email into c from vd.users where id = '00000000-0000-0000-0000-000000000004'; perform pg_temp.moi(2); end if;
  r := pg_temp.fait(jsonb_build_object('o', 'team_inv', 'id', 's1', 'email', c, 'can', '["ventes","publier","patron"]'::jsonb)); assert r = '[]' and (select can from vd.invites where email = c) @> '["scan","ventes","publier"]' and not (select can ? 'patron' from vd.invites where email = c), 'invitation refusée : ' || r::text;
  perform pg_temp.moi(3); r := pg_temp.fait('{"o":"book","id":"resb0001","code":"FIDE","method":"card","lines":[{"id":"resb0001","offer":"gratuit1","qty":3}]}'); assert r = '[]', r::text;
  insert into vd.bookings (id, user_id, shop_id, offer_id, title, price, old, qty, code, day, t_from, t_to, status, pay, amount, com, created) values ('resvieux', null, 's1', 'x', 'Vieux', 1, 2, 1, 'OLDD', '2026-12-01', '10:00', '11:00', 'done', 'captured', 1, 0.15, 1);
  perform pg_temp.moi(5); r := pg_temp.fait('{"o":"done","shop":"s1","code":"FIDE"}'); assert jsonb_array_length(r) = 1, 'un inconnu valide un retrait';
  perform pg_temp.moi(4); v := public.vd_pull(); assert v #>> '{users,0,invites,0,shop}' = 'Chez Karim', 'invitation invisible'; r := pg_temp.fait(jsonb_build_object('o', 'inv_yes', 'id', v #>> '{users,0,invites,0,id}')); assert r = '[]', 'invitation non acceptée : ' || r::text;
  v := public.vd_pull(); assert v -> 'res' @> '[{"id":"resb0001"}]' and not v -> 'res' @> '[{"id":"resvieux"}]', 'l''employé voit les anciennes ventes';
  assert not exists (select 1 from jsonb_array_elements(v -> 'shops') q where q ? 'ibanEnd' or q ? 'staffCode'), 'l''employé voit l''IBAN ou le code';
  foreach k in array array['{"o":"shop_set","id":"s1","p":{"name":"Volé"}}', '{"o":"mcancel","id":"resb0001"}', '{"o":"team_inv","id":"s1","email":"x@y.fr"}', '{"o":"pro_x","id":"s1","p":{"story":"x"}}'] loop r := pg_temp.fait(k::jsonb); assert jsonb_array_length(r) = 1, 'l''employé peut : ' || k; end loop;
  -- Les règles de la carte : bienvenue, prix minimum, jours doublés, et rien de perdu quand elles changent
  assert vd.fid_set(null, '{"on":true,"n":5,"gift":"café","w":2,"min":3,"d":["1","9"],"color":"rose","icon":"coeur"}', 50) @> '{"n":5,"at":50,"color":"vert","icon":"coeur","rules":[{"at":0,"w":2,"min":3,"d":["1"]}]}', 'réglages de la carte';
  assert jsonb_array_length(vd.fid_set('{"on":true,"n":5,"gift":"a","at":5}', '{"on":true,"n":5,"gift":"b"}', 50) -> 'rules') = 1 and jsonb_array_length(vd.fid_set('{"on":true,"n":5,"gift":"a","at":5}', '{"on":true,"n":5,"gift":"b","w":1}', 50) -> 'rules') = 2, 'histoire des règles';
  assert vd.fid_rule('{"rules":[{"at":0,"w":1,"min":0,"d":[]},{"at":100,"w":0,"min":4,"d":["2"]}]}', 99) ->> 'w' = '1' and vd.fid_rule('{"rules":[{"at":0,"w":1,"min":0,"d":[]},{"at":100,"w":0,"min":4,"d":["2"]}]}', 100) ->> 'min' = '4', 'règle du jour';
  -- Carte de fidélité : pas avant d'être complète, et une seule fois
  r := pg_temp.fait('{"o":"gift","id":"s1","user":"00000000-0000-0000-0000-000000000003"}'); assert jsonb_array_length(r) = 1, 'cadeau remis trop tôt';
  update vd.shops set x = jsonb_set(x, '{fid,at}', '1') where id = 's1'; r := pg_temp.fait('{"o":"done","id":"resb0001"}'); assert r #>> '{0,msg}' like 'Il faut le code%', 'panier remis sans code : ' || r::text; r := pg_temp.fait('{"o":"done","shop":"s1","code":"ZZZZ"}'); assert r #>> '{0,msg}' like 'Aucun panier%', 'mauvais code accepté : ' || r::text;
  assert (select q ->> 'code' from jsonb_array_elements(public.vd_pull() -> 'res') q where q ->> 'id' = 'resb0001') = '', 'le commerce voit le code avant le retrait';
  r := pg_temp.fait('{"o":"done","shop":"s1","code":"fide "}'); assert r = '[]' and (select status from vd.bookings where id = 'resb0001') = 'done', 'l''employé ne peut pas remettre : ' || r::text;
  declare sh vd.shops; k int; k2 int; dw text; begin select * into sh from vd.shops where id = 's1';
    select user_id into sh.owner from vd.bookings where shop_id = 's1' and status = 'done' and user_id is not null limit 1;
    assert sh.owner is not null, 'fidélité : aucun client à essayer';
      sh.x := '{"fid":{"on":true,"n":5,"at":0,"rules":[{"at":0,"w":0,"min":0,"d":[]}]}}'; k := vd.stamps(sh, sh.owner);
      sh.x := '{"fid":{"on":true,"n":5,"at":0,"rules":[{"at":0,"w":3,"min":0,"d":["0","1","2","3","4","5","6"]}]}}'; k2 := vd.stamps(sh, sh.owner); assert k2 = k * 2 + 3, 'points doublés : ' || k || ' ' || k2;
      sh.x := '{"fid":{"on":true,"n":5,"at":0,"rules":[{"at":0,"w":0,"min":0,"d":[]},{"at":99999999999999,"w":0,"min":50,"d":[]}]}}'; assert vd.stamps(sh, sh.owner) = k, 'points perdus au changement de règle';
      assert k > 0, 'aucun point à essayer';
    end;
  r := pg_temp.fait('{"o":"gift","id":"s1","user":"00000000-0000-0000-0000-000000000003"}'); assert r = '[]', 'cadeau refusé : ' || r::text;
  r := pg_temp.fait('{"o":"gift","id":"s1","user":"00000000-0000-0000-0000-000000000003"}'); assert jsonb_array_length(r) = 1, 'cadeau remis deux fois';
  -- Commande pour un autre jour : prix normal, même commission, annulable avant la veille au soir
  r := pg_temp.fait(jsonb_build_object('o', 'offer_new', 'id', 'cmd00001', 'p', jsonb_build_object('id', 'cmd00001', 'shopId', 's1', 'kind', 'cmd', 'day', j2, 'cat', 'boul', 'title', 'Pain de campagne', 'old', 4, 'price', 4, 'qty', 5, 'from', '08:00', 'to', '12:00'))); assert r = '[]', 'commande refusée : ' || r::text;
  assert (select day = j2 and old = 4 from vd.offers where id = 'cmd00001'), 'commande au mauvais jour';
  assert exists (select 1 from jsonb_array_elements(public.vd_public() -> 'offers') q where q ->> 'id' = 'cmd00001'), 'commande invisible';
  perform pg_temp.moi(3); r := pg_temp.fait('{"o":"book","id":"rescmd01","code":"CMDA","method":"card","lines":[{"id":"rescmd01","offer":"cmd00001","qty":2}]}');
  assert r = '[]' and (select com = 0.20 and day = j2 and kind = 'cmd' from vd.bookings where id = 'rescmd01'), 'commande mal enregistrée : ' || r::text;
  r := pg_temp.fait('{"o":"cancel","id":"rescmd01"}'); assert r = '[]' and (select qty from vd.offers where id = 'cmd00001') = 5, 'commande non annulable : ' || r::text;
  -- Panier de la semaine : un paiement, quatre livraisons, semaine reportée si annulée
  perform pg_temp.moi(2); perform pg_temp.fait(jsonb_build_object('o', 'sched_new', 'id', 'prog0001', 'p', jsonb_build_object('shopId', 's1', 'at', '00:00', 'on', true, 'days', '[0,1,2,3,4,5,6]'::jsonb, 'tpl', '{"cat":"boul","title":"Panier du soir","old":9,"price":4,"qty":2,"from":"23:58","to":"23:59","tags":[],"allerg":[]}'::jsonb)));
  delete from vd.offers where title = 'Panier du soir'; update vd.scheds set last = '' where id = 'prog0001';
  perform pg_temp.moi(3); r := pg_temp.fait(jsonb_build_object('o', 'abo', 'id', 'abo00001', 'sched', 'prog0001', 'dow', w)); assert jsonb_array_length(r) = 1, 'panier de la semaine sans accord du commerce';
  update vd.scheds set last = vd.today(); perform pg_temp.moi(2); perform pg_temp.fait('{"o":"sched_set","id":"prog0001","abo":true}');
  perform pg_temp.moi(3); r := pg_temp.fait(jsonb_build_object('o', 'abo', 'id', 'abo00001', 'sched', 'prog0001', 'dow', w)); assert r = '[]', 'panier de la semaine refusé : ' || r::text;
  if vd.hm() < '23:57' then
    update vd.scheds set last = '' where id = 'prog0001'; perform public.vd_pull();
    assert (select count(*) from vd.bookings where abo = 'abo00001') = 1 and (select left_n from vd.abos where id = 'abo00001') = 3, 'panier de la semaine non livré';
    select id into c from vd.bookings where abo = 'abo00001'; r := pg_temp.fait(jsonb_build_object('o', 'cancel', 'id', c)); assert r = '[]' and (select left_n from vd.abos where id = 'abo00001') = 4, 'semaine non reportée : ' || r::text;
  end if;
  r := pg_temp.fait('{"o":"abo_end","id":"abo00001"}'); assert not exists (select 1 from vd.abos), 'panier de la semaine non arrêté';
  -- Fin du Pro : les deux premiers employés restent, la page redevient simple
  update vd.users set pro_on = false, pro_until = 1 where email = 'pro@x.fr'; perform pg_temp.moi(4); v := public.vd_pull();
  assert v #>> '{users,0,shopIds}' = '["s1"]' and public.vd_public() #>> '{shops,0,x}' is null, 'le Pro reste actif après la fin';
end $$;

-- 5.0 : dates limites, boucheries et épiceries, question avant la fermeture, comptes tout neufs, sauvegardes
do $$ declare r jsonb; j text := vd.today(); dem text := vd.next_day(); hier text := to_char(vd.loc() - interval '1 day', 'YYYY-MM-DD'); o jsonb; f jsonb; k text; w int := extract(dow from vd.loc())::int; n int; b jsonb; s text; begin
  perform pg_temp.moi(2); update vd.shops set hours = null, vac = null, close1 = null where id = 's1';
  o := jsonb_build_object('shopId', 's1', 'title', 'Essai', 'old', 9, 'price', 4, 'qty', 9, 'from', '00:00', 'to', '23:59');
  -- Refusés : viande sans date, viande « sans date », date dépassée, date illisible, sorte inconnue
  foreach k in array array['{"cat":"bouch"}', '{"cat":"epic"}', '{"cat":"bouch","fresh":{"k":"sans"}}', '{"cat":"bouch","fresh":{"k":"ddm","d":"2030-01-01"}}', '{"cat":"boul","fresh":{"k":"dlc"}}', '{"cat":"boul","fresh":{"k":"dlc","d":"2026-02-31"}}', '{"cat":"boul","fresh":{"k":"xx"}}', '{"cat":"zoo"}'] loop
    r := pg_temp.fait(jsonb_build_object('o', 'offer_new', 'id', 'frais000', 'p', o || k::jsonb || '{"id":"frais000"}')); assert jsonb_array_length(r) = 1 and not exists (select 1 from vd.offers where id = 'frais000'), 'accepté à tort : ' || k; end loop;
  r := pg_temp.fait(jsonb_build_object('o', 'offer_new', 'id', 'frais000', 'p', o || jsonb_build_object('id', 'frais000', 'cat', 'trait', 'fresh', jsonb_build_object('k', 'dlc', 'd', hier)))); assert r #>> '{0,msg}' like 'La date limite est dépassée%', 'produit périmé en vente : ' || r::text;
  -- Acceptés : viande du jour, date de demain, épicerie, ancienne version de l'app
  r := pg_temp.fait(jsonb_build_object('o', 'offer_new', 'id', 'frais001', 'p', o || '{"id":"frais001","cat":"bouch","fresh":{"k":"jour"}}')); assert r = '[]' and (select fresh from vd.offers where id = 'frais001') = '{"k":"jour","cold":true}', 'viande du jour : ' || r::text;
  r := pg_temp.fait(jsonb_build_object('o', 'offer_new', 'id', 'frais002', 'p', o || jsonb_build_object('id', 'frais002', 'cat', 'epic', 'fresh', jsonb_build_object('k', 'dlc', 'd', dem, 'cold', true)))); assert r = '[]' and (select fresh ->> 'd' from vd.offers where id = 'frais002') = dem, 'épicerie : ' || r::text;
  r := pg_temp.fait(jsonb_build_object('o', 'offer_new', 'id', 'frais003', 'p', o || '{"id":"frais003","cat":"boul"}')); assert r = '[]' and (select fresh from vd.offers where id = 'frais003') = '{}', 'ancienne app refusée : ' || r::text;
  assert exists (select 1 from jsonb_array_elements(public.vd_public() -> 'offers') q where q ->> 'id' = 'frais002' and q #>> '{fresh,k}' = 'dlc'), 'la date ne se voit pas sur le site';
  -- Panier qui revient : la date suit le jour
  r := pg_temp.fait(jsonb_build_object('o', 'sched_new', 'id', 'frprog1', 'p', jsonb_build_object('shopId', 's1', 'at', '00:00', 'on', true, 'days', '[0,1,2,3,4,5,6]'::jsonb, 'tpl', '{"cat":"bouch","title":"Colis du soir","old":9,"price":4,"qty":2,"from":"00:00","to":"23:59","fresh":{"k":"sans"}}'::jsonb))); assert jsonb_array_length(r) = 1, 'programmation sans date';
  r := pg_temp.fait(jsonb_build_object('o', 'sched_new', 'id', 'frprog1', 'p', jsonb_build_object('shopId', 's1', 'at', '00:00', 'on', true, 'days', '[0,1,2,3,4,5,6]'::jsonb, 'tpl', '{"cat":"bouch","title":"Colis du soir","old":9,"price":4,"qty":2,"from":"00:00","to":"23:59","fresh":{"k":"dlc","n":1}}'::jsonb))); assert r = '[]', 'programmation refusée : ' || r::text;
  perform public.vd_pull(); assert (select fresh ->> 'd' from vd.offers where title = 'Colis du soir') = dem, 'la date du panier programmé est fausse';
  -- Compte tout neuf : 6 paniers au plus le premier jour, plus aucune limite ensuite
  update vd.users set created = vd.ms() where email = 'autre@x.fr'; delete from vd.bookings where user_id = '00000000-0000-0000-0000-000000000003'; perform pg_temp.moi(3);
  r := pg_temp.fait('{"o":"book","id":"robot001","code":"RBTA","method":"card","lines":[{"id":"robot001","offer":"frais001","qty":7}]}'); assert r #>> '{0,msg}' like 'Ton compte est tout neuf%', 'un robot vide la vitrine : ' || r::text;
  r := pg_temp.fait('{"o":"book","id":"robot002","code":"RBTB","method":"card","lines":[{"id":"robot002","offer":"frais001","qty":4}]}'); assert r = '[]', r::text;
  r := pg_temp.fait('{"o":"book","id":"robot003","code":"RBTC","method":"card","lines":[{"id":"robot003","offer":"frais002","qty":3}]}'); assert jsonb_array_length(r) = 1, 'limite contournée en deux fois';
  update vd.users set created = 1 where email = 'autre@x.fr'; r := pg_temp.fait('{"o":"book","id":"robot003","code":"RBTC","method":"card","lines":[{"id":"robot003","offer":"frais002","qty":3}]}'); assert r = '[]', 'ancien compte limité : ' || r::text;
  -- Question avant la fermeture : une seule fois, pas si un panier est en ligne, pas si elle est coupée
  if vd.hm() between '01:00' and '22:30' then
    perform pg_temp.moi(2); perform public.vd_pull(); update vd.scheds set active = false;
    update vd.shops set asked = '', hours = (select jsonb_agg(case when i = w then jsonb_build_array('00:00', to_char(vd.loc() + interval '45 minutes', 'HH24:MI')) else 'null'::jsonb end order by i) from generate_series(0, 6) i) where id = 's1';
    delete from vd.messages where txt like 'Il te reste%'; perform vd.tick(); assert not exists (select 1 from vd.messages where txt like 'Il te reste%'), 'question posée alors qu''un panier est en ligne';
    update vd.offers set day = '2026-01-01' where shop_id = 's1' and kind = 'soir'; update vd.users set g = '{"no":["v"]}' where email = 'pro@x.fr'; perform vd.tick(); assert not exists (select 1 from vd.messages where txt like 'Il te reste%'), 'question posée alors qu''elle est coupée';
    update vd.users set g = '{}' where email = 'pro@x.fr'; perform vd.tick(); perform vd.tick(); assert (select count(*) from vd.messages where txt like 'Il te reste%') = 2 and (select count(distinct user_id) from vd.messages where txt like 'Il te reste%') = 2, 'il faut une seule question';
  end if;
  -- Sauvegarde : au propriétaire seulement ; une copie par nuit, sept au plus ; et on sait la remettre
  begin perform public.vd_backup(); raise 'ouverte'; exception when others then assert sqlerrm = 'Réservé au propriétaire.', 'sauvegarde ouverte à un commerçant : ' || sqlerrm; end;
  assert (select count(*) from vd.saves where day = j) = 1, 'pas de copie de la nuit';
  for i in 1..9 loop insert into vd.saves values ('2026-01-0' || i, 1, '{}'); end loop; update vd.settings set cleaned = '' where id = 1; perform vd.tick(); assert (select count(*) from vd.saves) = 7, 'les vieilles copies restent';
  b := vd.save_all(); assert b -> 'tables' ? 'bookings' and not b -> 'tables' ? 'photos' and not b -> 'tables' ? 'vapid', 'contenu de la sauvegarde';
  select count(*) into n from vd.bookings; delete from vd.shops; assert (select count(*) from vd.bookings) = 0; delete from vd.mails; delete from net.appels;
  s := vd.restore(b); assert (select count(*) from vd.bookings) = n and exists (select 1 from vd.shops where id = 's1' and owner is not null) and (select count(*) from vd.scheds) > 0, 'restauration incomplète : ' || s;
  assert (select count(*) from vd.mails) = 0, 'la restauration envoie des e-mails'; assert vd.restore(b) = '0 lignes remises en place.', 'restaurer deux fois ajoute des lignes : ' || vd.restore(b);
  -- Compte perdu puis recréé avec le même e-mail : il retrouve ses réservations
  delete from auth.users where email = 'autre@x.fr'; perform set_config('t.sid', '', false); insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000aa', 'Autre@x.fr'); delete from vd.bookings where id = 'robot002'; perform vd.restore(b);
  assert (select user_id from vd.bookings where id = 'robot002') = '00000000-0000-0000-0000-0000000000aa', 'réservations non rattachées au compte recréé';
  perform vd.say((select u from vd.users u limit 1), 'après restauration');
end $$;

-- 5.2 : le jardin entre amis
do $$ declare r jsonb; a uuid; b uuid := '00000000-0000-0000-0000-0000000000b1'; c uuid := '00000000-0000-0000-0000-0000000000c1'; ca text; cb text; n int; e text; begin
  insert into auth.users (id, email) values (b, 'lea@x.fr'), (c, 'zoe@x.fr') on conflict do nothing;
  select id into a from vd.users where role = 'client' and id not in (b, c) order by id limit 1;
  update vd.shops set addr = '1 rue Haute, 83390 Cuers'; assert vd.town('1 rue Haute, 83390 Cuers') = 'Cuers' and vd.town('12 place du Marché') is null, 'ville mal lue';
  perform set_config('t.uid', c::text, false); perform vd.me(); update vd.users set name = 'Zoé' where id = c;
  perform set_config('t.uid', b::text, false); perform vd.me(); update vd.users set name = 'Léa Martin' where id = b; update vd.users set name = 'Karim Secret', code = 'PARRAIN' where id = a;
  r := public.vd_garden(); cb := r ->> 'code'; assert cb ~ '^[A-Z2-9]{7}$' and r #>> '{city,name}' = 'Cuers' and r ->> 'bench' = 'false', r::text; assert public.vd_garden() ->> 'code' = cb, 'le code change tout seul';
  begin perform public.vd_pal('add', cb); raise 'oui'; exception when others then assert sqlerrm like 'C''est ton propre%', sqlerrm; end;
  begin perform public.vd_pal('add', 'PARRAIN'); raise 'oui'; exception when others then assert sqlerrm = 'Code introuvable.', 'le code de parrainage ouvre le jardin'; end;
  begin perform public.vd_pal('seed', a::text); raise 'oui'; exception when others then assert sqlerrm = 'Vous n''êtes plus amis.', sqlerrm; end;
  perform set_config('t.uid', a::text, false); ca := public.vd_garden() ->> 'code';
  -- Demande : rien ne s'ouvre avant le oui
  perform set_config('t.uid', b::text, false); r := public.vd_pal('add', lower(ca)); assert jsonb_array_length(r -> 'friends') = 0 and (r ->> 'sent')::int = 1 and r::text not like '%Karim%', 'on voit l''autre avant son accord : ' || r::text;
  begin perform public.vd_pal('yes', a::text); raise 'oui'; exception when others then assert sqlerrm like 'Cette demande%', 'on accepte sa propre demande'; end;
  assert (select count(*) from vd.messages where user_id = a and txt = 'Léa veut visiter ton jardin.') = 1, 'pas de message';
  perform set_config('t.uid', a::text, false); r := public.vd_garden(); assert r #>> '{asks,0,name}' = 'Léa' and jsonb_array_length(r -> 'friends') = 0, r::text;
  r := public.vd_pal('yes', b::text); assert r #>> '{friends,0,name}' = 'Léa' and (r ->> 'bench')::boolean and r::text not like '%Martin%' and r::text not like '%@%', r::text;
  -- Graine et petit mot, une fois par jour
  r := public.vd_pal('seed', b || ':2'); r := public.vd_pal('seed', b || ':3'); assert (r #>> '{friends,0,w}')::int = 1 and (r #>> '{friends,0,gave}')::boolean, r::text;
  perform set_config('t.uid', b::text, false); r := public.vd_garden(); assert r #>> '{words,0,name}' = 'Karim' and (r #>> '{words,0,msg}')::int = 2 and (r ->> 'seeds')::int = 1, r::text;
  assert (select count(*) from vd.messages where user_id = b and txt like 'Karim %') = 1, 'plus d''un message du jardin par jour';
  assert not vd.may_push(jsonb_populate_record(null::vd.users, '{"g":{"no":["j"]}}'), 'Karim t''a offert une graine.') and vd.may_push(jsonb_populate_record(null::vd.users, '{"g":{}}'), 'Karim t''a offert une graine.'), 'alerte du jardin mal réglée';
  -- Défi : 5 par personne, un seul par mois, seulement entre amis
  begin perform public.vd_pal('quest', c::text); raise 'oui'; exception when others then assert sqlerrm like 'Choisis entre%', 'défi avec un inconnu'; end;
  r := public.vd_pal('quest', a::text); assert (r #>> '{quest,goal}')::int = 10 and r #>> '{quest,won}' = 'false', r::text;
  begin perform public.vd_pal('quest', a::text); raise 'oui'; exception when others then assert sqlerrm like 'Tu as déjà un défi%', sqlerrm; end;
  insert into vd.bookings (id, offer_id, shop_id, user_id, title, qty, price, old, code, day, t_from, t_to, status, created, com, amount, pay, method) select 'defi' || i, 'x', (select id from vd.shops limit 1), case when i % 2 = 0 then a else b end, 'x', 1, 3, 6, 'DEF' || i, vd.today(), '00:00', '23:59', 'done', vd.ms(), .15, 3, 'captured', 'card' from generate_series(1, 10) i;
  r := public.vd_garden(); assert r #>> '{quest,won}' = 'true' and (r ->> 'mill')::boolean and (r #>> '{city,n}')::int >= 10, r::text; perform public.vd_pal('leave', ''); assert (public.vd_garden() ->> 'mill')::boolean, 'moulin repris';
  -- Retirer : l'autre peut redemander, mais n'apprend rien et n'entre pas
  r := public.vd_pal('off', a::text); assert jsonb_array_length(r -> 'friends') = 0 and (r ->> 'bench')::boolean, r::text; cb := public.vd_garden() ->> 'code';
  perform set_config('t.uid', a::text, false); r := public.vd_pal('add', cb); assert jsonb_array_length(r -> 'friends') = 0 and (r ->> 'sent')::int = 1, r::text;
  perform set_config('t.uid', b::text, false); assert jsonb_array_length(public.vd_garden() -> 'asks') = 0, 'une personne retirée revient sonner';
  -- Nouveau code : l'ancien ne marche plus
  r := public.vd_pal('code', ''); assert r ->> 'code' <> cb, 'même code'; perform set_config('t.uid', c::text, false); begin perform public.vd_pal('add', cb); raise 'oui'; exception when others then assert sqlerrm = 'Code introuvable.', 'ancien code actif'; end;
end $$;

-- 5.3 : un seul compte pour tout
do $$ declare r jsonb; a uuid := '00000000-0000-0000-0000-0000000000d1'; m uuid := '00000000-0000-0000-0000-0000000000d2'; c uuid := '00000000-0000-0000-0000-0000000000d3'; j text := vd.today(); begin
  insert into auth.users (id, email, raw_user_meta_data) values (a, 'chef@x.fr', '{"name":"Chef"}'), (m, 'marchand@x.fr', '{"name":"Momo","role":"merchant"}'), (c, 'zoe53@x.fr', '{"name":"Zoé"}');
  insert into auth.sessions (id, user_id, created_at) values ('20000000-0000-0000-0000-0000000000d1', a, now()), ('20000000-0000-0000-0000-0000000000d9', a, now() - interval '3 hours');
  perform set_config('t.sid', '', false); perform set_config('t.uid', a::text, false); perform vd.me(); perform set_config('t.uid', c::text, false); perform vd.me(); perform set_config('t.uid', m::text, false); perform vd.me();
  update vd.users set role = 'admin', team = 'owner', created = 1 where id = a; update vd.users set created = 1 where id in (m, c); assert (select role from vd.users where id = m) = 'merchant', 'rôle du commerçant perdu';
  insert into vd.shops (id, owner, name, cat, addr, lat, lng, status, created, win) values ('u1', m, 'Chez Momo', 'boul', '2 rue Haute, 83390 Cuers', 43.2, 6.0, 'active', 1, 60), ('u2', c, 'Chez Zoé', 'boul', '3 rue Haute, 83390 Cuers', 43.2, 6.0, 'active', 1, 60);
  insert into vd.offers (id, shop_id, cat, title, descr, old, price, qty, qty0, day, t_from, t_to, tags, allerg, created) values ('uo1', 'u1', 'boul', 'Pain', '', 6, 3, 9, 9, j, '00:00', '23:59', '[]', '[]', 1), ('uo2', 'u2', 'boul', 'Pain', '', 6, 3, 9, 9, j, '00:00', '23:59', '[]', '[]', 1);
  -- Un commerçant achète ailleurs, jamais chez lui
  r := pg_temp.fait('{"o":"book","id":"unique01","code":"UNAA","method":"card","lines":[{"id":"unique01","offer":"uo1","qty":1}]}'); assert r #>> '{0,msg}' = 'Tu ne peux pas acheter dans ton propre commerce.', 'fausse vente possible : ' || r::text;
  r := pg_temp.fait('{"o":"book","id":"unique02","code":"UNAB","method":"card","lines":[{"id":"unique02","offer":"uo2","qty":1}]}'); assert r = '[]', 'un commerçant ne peut pas acheter : ' || r::text;
  r := pg_temp.fait('{"o":"offer_qty","id":"uo1","dq":-1}'); assert r = '[]', 'le commerçant perd ses outils : ' || r::text; assert public.vd_garden() ->> 'code' is not null, 'pas de jardin pour un commerçant';
  insert into vd.bookings (id, offer_id, shop_id, user_id, title, qty, price, old, code, day, t_from, t_to, status, created, done_at, com, amount, pay, method) values ('unique03', 'uo1', 'u1', m, 'Pain', 1, 3, 6, 'UNAC', j, '00:00', '23:59', 'done', vd.ms(), vd.ms(), .15, 3, 'captured', 'card');
  r := pg_temp.fait('{"o":"review","id":"unavis01","p":{"resId":"unique03","stars":5}}'); assert r #>> '{0,msg}' = 'Tu ne peux pas noter ton propre commerce.', 'faux avis possible : ' || r::text;
  -- L'équipe achète aussi, mais ne se rembourse pas elle-même
  perform set_config('t.uid', a::text, false); perform set_config('t.sid', '20000000-0000-0000-0000-0000000000d1', false);
  r := pg_temp.fait('{"o":"book","id":"unique04","code":"UNAD","method":"card","lines":[{"id":"unique04","offer":"uo1","qty":1}]}'); assert r = '[]', 'l''équipe ne peut pas acheter : ' || r::text;
  r := pg_temp.fait('{"o":"adm_void","id":"unique04"}'); assert r #>> '{0,msg}' like 'Tu ne peux pas rembourser ta propre commande%', 'remboursement à soi-même : ' || r::text;
  r := pg_temp.fait('{"o":"issue","id":"unpb0001","p":{"resId":"unique04","reason":"bad","text":"x"}}'); if r = '[]' then r := pg_temp.fait('{"o":"adm_issue","id":"unpb0001","ok":true}'); assert r #>> '{0,msg}' like 'Tu ne peux pas décider%', r::text; end if;
  r := pg_temp.fait('{"o":"adm_void","id":"unique02"}'); assert r = '[]', 'l''équipe ne peut plus rembourser : ' || r::text;
  -- Connexion Google toute neuve : l'administration reste fermée, avec le mot de passe elle s'ouvre
  perform set_config('t.amr', 'oauth', false); assert not (public.vd_pull() ->> 'sure')::boolean, 'Google ouvre l''administration';
  perform set_config('t.amr', 'password', false); assert (public.vd_pull() ->> 'sure')::boolean, 'le mot de passe n''ouvre plus l''administration'; perform set_config('t.amr', '', false);
  -- Vieille connexion : l'administration reste fermée tant que le mot de passe n'est pas redonné, le reste marche
  r := public.vd_pull(); assert (r ->> 'sure')::boolean and jsonb_array_length(r -> 'users') > 2, 'administration fermée : ' || (r ->> 'sure') || ' ' || jsonb_array_length(r -> 'users');
  perform set_config('t.sid', '20000000-0000-0000-0000-0000000000d9', false); r := public.vd_pull(); assert not (r ->> 'sure')::boolean and jsonb_array_length(r -> 'users') = 1 and jsonb_array_length(r -> 'log') = 0 and jsonb_array_length(r -> 'res') = 1, 'une vieille connexion voit l''administration';
  r := pg_temp.fait('{"o":"adm_void","id":"unique03"}'); assert jsonb_array_length(r) = 1, 'une vieille connexion agit en admin'; r := pg_temp.fait('{"o":"cancel","id":"unique04"}'); assert r = '[]' or r #>> '{0,msg}' like 'Le créneau%', r::text;
  perform set_config('t.sid', '', false);
end $$;

-- Un visiteur ne peut appeler que ce qui est public, et ne voit aucune table
do $$ declare f text; begin
  foreach f in array array['vd_pull()', 'vd_push(text, jsonb)', 'vd_sessions()', 'vd_session_out(uuid)', 'vd_mail_take()', 'vd_push_take()', 'vd_delete_me()', 'vd_backup()', 'vd_garden()', 'vd_pal(text, text)'] loop assert not has_function_privilege('anon', 'public.' || f, 'execute'), 'ouvert à tous : ' || f; end loop;
  foreach f in array array['vd_mail_take()', 'vd_push_take()'] loop assert not has_function_privilege('authenticated', 'public.' || f, 'execute'), 'ouvert aux comptes : ' || f; end loop;
  assert has_function_privilege('anon', 'public.vd_public()', 'execute'), 'le site ne peut pas lire les offres';
  assert not has_schema_privilege('anon', 'vd', 'usage') and not has_schema_privilege('authenticated', 'vd', 'usage'), 'schéma privé ouvert';
end $$;
-- 6.0 : la charte est acceptée une fois, à la création du compte. La base garde la preuve.
do $$ declare r jsonb; z uuid := '00000000-0000-0000-0000-0000000000e1'; y uuid := '00000000-0000-0000-0000-0000000000e2'; begin
  insert into auth.users (id, email, raw_user_meta_data) values (z, 'lou@x.fr', '{"name":"Lou","charte":"2026-12-28"}'), (y, 'max@x.fr', '{"name":"Max","charte":"n''importe quoi"}');
  perform set_config('t.uid', z::text, false); perform vd.me(); r := public.vd_accord();
  assert r ->> 'version' = '2026-12-28' and (r ->> 'at')::timestamptz > now() - interval '1 minute' and r ->> 'role' = 'client', 'preuve absente : ' || coalesce(r::text, 'rien');
  perform vd.me(); assert (select count(*) from vd.accords where user_id = z) = 1, 'preuve en double';
  perform set_config('t.uid', y::text, false); perform vd.me(); assert public.vd_accord() is null, 'fausse version gardée';
  begin perform public.vd_accord(z); assert false, 'un client lit la preuve d''un autre'; exception when raise_exception then null; end;
  assert vd.save_all() -> 'tables' -> 'accords' @> '[{"version":"2026-12-28"}]', 'preuve absente de la sauvegarde';
  delete from vd.users where id = z; assert not exists (select 1 from vd.accords where user_id = z), 'preuve gardée après suppression';
end $$;
-- 6.2 : le propriétaire verse, la facture est figée, numérotée à la suite et part par e-mail
do $$ declare r jsonb; q jsonb; a uuid := '00000000-0000-0000-0000-0000000000d1'; m uuid := '00000000-0000-0000-0000-0000000000d2'; c uuid := '00000000-0000-0000-0000-0000000000d3'; mo text := to_char(vd.loc() - interval '1 month', 'YYYY-MM'); k text; begin
  delete from vd.mails; update vd.shops set iban_end = '' where id = 'u1';
  insert into vd.bookings (id, offer_id, shop_id, user_id, title, qty, price, old, code, day, t_from, t_to, status, created, done_at, com, amount, pay, method) values
    ('vire0001', 'uo1', 'u1', c, 'Pain', 1, 10, 20, 'VIRA', mo || '-10', '10:00', '11:00', 'done', 1, 2, 0.2, 10, 'captured', 'card'), ('vire0002', 'uo1', 'u1', c, 'Pain', 1, 3.33, 6, 'VIRB', mo || '-11', '10:00', '11:00', 'done', 3, 4, 0.15, 3.33, 'captured', 'card'),
    ('vire0003', 'uo1', 'u1', c, 'Pain', 1, 5, 9, 'VIRC', mo || '-12', '10:00', '11:00', 'done', 5, 6, 0.2, 5, 'refunded', 'card'), ('vire0004', 'uo2', 'u2', a, 'Pain', 1, 7, 9, 'VIRD', mo || '-12', '10:00', '11:00', 'done', 7, 8, 0.2, 7, 'captured', 'card');
  perform set_config('t.uid', m::text, false); perform set_config('t.sid', '', false);
  begin perform public.vd_pay('u1', mo); assert false, 'un commerçant se paie tout seul'; exception when raise_exception then assert sqlerrm like 'Réservé%', sqlerrm; end;
  perform set_config('t.uid', a::text, false);
  begin perform public.vd_pay('u1', mo); assert false, 'payé sans IBAN'; exception when raise_exception then assert sqlerrm like '%IBAN%', sqlerrm; end;
  update vd.shops set iban_end = '4821' where id in ('u1', 'u2');
  begin perform public.vd_pay('u1', left(vd.today(), 7)); assert false, 'payé avant la fin du mois'; exception when raise_exception then assert sqlerrm like 'Ce mois%', sqlerrm; end;
  r := public.vd_pay('u1', mo); k := r ->> 'id'; assert (r ->> 'vol')::numeric = 13.33 and (r ->> 'com')::numeric = 2.50 and (r ->> 'net')::numeric = 10.83 and (r ->> 'back')::numeric = 5 and jsonb_array_length(r -> 'rows') = 2 and r ->> 'num' like 'TEST%-0001', 'mauvais virement : ' || r::text;
  q := public.vd_pay('u1', mo); assert q ->> 'id' = k and (select count(*) from vd.payouts) = 1, 'versé deux fois';
  assert not exists (select 1 from vd.mails where kind = 'payout'), 'e-mail parti sans la facture'; update vd.bookings set amount = 99 where id = 'vire0001'; assert (public.vd_payout(k) ->> 'net')::numeric = 10.83, 'facture modifiée après coup';
  begin perform public.vd_pay_pdf(k, '<html>'); assert false, 'faux PDF accepté'; exception when raise_exception then null; end;
  perform public.vd_pay_pdf(k, 'JVBERi0xLjUK'); perform public.vd_pay_pdf(k, 'JVBERi0xLjUKZZZZ'); assert (public.vd_payout(k) ->> 'pdf') = 'JVBERi0xLjUK', 'facture remplacée'; assert (select count(*) from vd.mails where kind = 'payout') = 1, 'e-mail en double ou absent';
  assert exists (select 1 from vd.messages where user_id = m and txt like 'Ton virement est parti : 10,83%'), 'message absent';
  delete from vd.mails where kind <> 'payout'; q := public.vd_mail_take(); assert jsonb_array_length(q) = 1 and q #>> '{0,to}' = 'marchand@x.fr' and q #>> '{0,d,pdf}' = 'JVBERi0xLjUK' and q #>> '{0,d,net}' = '10.83', 'e-mail mal préparé : ' || q::text;
  q := public.vd_pay('u2', mo); assert q ->> 'num' like 'TEST%-0002', 'numéro sauté : ' || (q ->> 'num');
  perform set_config('t.uid', m::text, false); q := public.vd_payouts(); assert jsonb_array_length(q -> 'l') = 1 and q #>> '{l,0,id}' = k and not (q -> 'live')::boolean and q #> '{l,0,pdf}' is null, 'le commerçant voit : ' || q::text; assert public.vd_payout(k) ->> 'pdf' is not null, 'facture introuvable';
  perform set_config('t.uid', c::text, false); begin perform public.vd_payout(k); assert false, 'une facture lue par un autre'; exception when raise_exception then null; end;
  assert vd.save_all() -> 'tables' -> 'payouts' -> 0 ? 'rows' and not vd.save_all() -> 'tables' -> 'payouts' -> 0 ? 'pdf', 'sauvegarde des virements';
  -- 6.6 : le nombre de téléphones qui vont sonner, réservé à l'équipe
  begin perform public.vd_reach(); assert false, 'un client compte les abonnés'; exception when raise_exception then null; end;
  delete from vd.subs; insert into vd.subs (endpoint, user_id, p256dh, auth, page, at) values ('https://fcm.googleapis.com/z1', c, 'x', 'x', 'app', 1), ('https://fcm.googleapis.com/z2', c, 'x', 'x', 'site', 1), ('https://fcm.googleapis.com/z3', m, 'x', 'x', 'app', 1);
  update vd.users set role = 'client', status = 'active', g = '{}' where id = c; update vd.users set role = 'merchant', status = 'active', g = '{}' where id = m;
  perform set_config('t.uid', a::text, false); q := public.vd_reach(); assert (q ->> 'client')::int = 1 and (q ->> 'merchant')::int = 1, 'téléphones comptés : ' || q::text;
  update vd.users set g = '{"no":["h"]}' where id = c; q := public.vd_reach(); assert (q ->> 'client')::int = 0, 'notifications coupées mais comptées';
end $$;
-- 6.9 : un administrateur a son commerce, mais n'y fait aucune action d'administration
do $$ declare r jsonb; q jsonb; a uuid := '00000000-0000-0000-0000-0000000000d1'; m uuid := '00000000-0000-0000-0000-0000000000d2'; c uuid := '00000000-0000-0000-0000-0000000000d3'; e uuid := '00000000-0000-0000-0000-0000000000f1'; b uuid := '00000000-0000-0000-0000-0000000000f2'; j text := vd.today(); mo text := to_char(vd.loc() - interval '2 months', 'YYYY-MM'); refus text := 'Tu fais partie de ce commerce%'; o jsonb; begin
  insert into auth.users (id, email, raw_user_meta_data) values (b, 'second@x.fr', '{"name":"Second"}'); perform set_config('t.sid', '', false);
  perform set_config('t.uid', b::text, false); perform vd.me(); perform set_config('t.uid', a::text, false);
  r := pg_temp.fait('{"o":"adm_team","email":"second@x.fr","team":"owner"}'); assert r = '[]', r::text;
  -- Il demande son commerce, mais ne peut pas le valider lui-même
  r := pg_temp.fait('{"o":"shop_new","id":"chef0001","p":{"name":"Chez Chef","addr":"9 rue Haute, 83390 Cuers","cat":"boul","siret":"12345678901234","ibanEnd":"4821","lat":43.2,"lng":6.0}}'); assert r = '[]', 'un admin ne peut pas créer de commerce : ' || r::text;
  r := pg_temp.fait('{"o":"adm_shop","id":"chef0001","status":"active"}'); assert r #>> '{0,msg}' like refus, 'il valide son propre commerce : ' || r::text;
  perform set_config('t.uid', b::text, false); r := pg_temp.fait('{"o":"adm_shop","id":"chef0001","status":"active"}'); assert r = '[]', 'un autre admin ne peut pas valider : ' || r::text;
  assert (select role from vd.users where id = a) = 'admin', 'il perd ses droits en devenant commerçant';
  -- Il s'en sert comme un commerçant
  perform set_config('t.uid', a::text, false);
  r := pg_temp.fait('{"o":"shop_set","id":"chef0001","p":{"note":"Sonner"}}'); assert r = '[]', r::text; r := pg_temp.fait('{"o":"pro","on":true}'); assert r = '[]', r::text;
  r := pg_temp.fait('{"o":"shop_set","id":"u1","p":{"note":"x"}}'); assert r #>> '{0,msg}' like 'Ce commerce n%', 'il agit en patron chez un autre : ' || r::text;
  insert into vd.offers (id, shop_id, cat, title, descr, old, price, qty, qty0, day, t_from, t_to, tags, allerg, created) values ('cho1', 'chef0001', 'boul', 'Pain', '', 6, 3, 9, 9, j, '00:00', '23:59', '[]', '[]', 1);
  insert into vd.bookings (id, offer_id, shop_id, user_id, title, qty, price, old, code, day, t_from, t_to, status, created, done_at, com, amount, pay, method) values
    ('chres001', 'cho1', 'chef0001', c, 'Pain', 1, 3, 6, 'CHFA', j, '00:00', '23:59', 'pending', vd.ms(), null, .2, 3, 'authorized', 'card'), ('chres002', 'cho1', 'chef0001', c, 'Pain', 1, 3, 6, 'CHFB', j, '00:00', '23:59', 'done', vd.ms(), vd.ms(), .2, 3, 'captured', 'card'), ('chres003', 'cho1', 'chef0001', c, 'Pain', 1, 10, 20, 'CHFC', mo || '-10', '10:00', '11:00', 'done', 1, 2, .2, 10, 'captured', 'card');
  insert into vd.reviews (id, shop_id, user_id, res_id, stars, tags, txt, name, at) values ('chavis01', 'chef0001', c, 'chres002', 1, '[]', 'Bof', 'Zoé', vd.ms()); insert into vd.issues (id, res_id, shop_id, user_id, reason, txt, at) values ('chpb0001', 'chres002', 'chef0001', c, 'bad', 'x', vd.ms());
  -- Aucune action d'administration, quelle qu'elle soit
  for o in select value from jsonb_array_elements('[{"o":"adm_shop","id":"chef0001","status":"suspended"},{"o":"adm_shop_edit","id":"chef0001","p":{"name":"X"}},{"o":"adm_boost","id":"chef0001","on":true},{"o":"adm_offer_del","id":"cho1"},{"o":"adm_void","id":"chres001"},{"o":"adm_refund","id":"chres002"},{"o":"adm_issue","id":"chpb0001","ok":false},{"o":"adm_review","id":"chavis01","hidden":true}]') loop
    r := pg_temp.fait(o); assert r #>> '{0,msg}' like refus, 'action admin sur son commerce : ' || o::text || ' ' || r::text; end loop;
  begin perform public.vd_pay('chef0001', mo); assert false, 'il se verse son argent'; exception when raise_exception then assert sqlerrm like refus, sqlerrm; end;
  assert not (select gone from vd.offers where id = 'cho1') and not (select hidden from vd.reviews where id = 'chavis01') and (select pay from vd.bookings where id = 'chres002') = 'captured', 'refusé mais fait quand même';
  -- Employé : même règle, et ni son patron ni ses collègues
  insert into auth.users (id, email, raw_user_meta_data) values (e, 'employe@x.fr', '{"name":"Emp"}'); perform set_config('t.uid', e::text, false); perform vd.me(); update vd.users set role = 'admin', team = 'owner' where id = e; insert into vd.staff (user_id, shop_id, at) values (e, 'u1', 1);
  r := pg_temp.fait('{"o":"adm_shop","id":"u1","status":"suspended"}'); assert r #>> '{0,msg}' like refus, 'un employé suspend son commerce : ' || r::text;
  r := pg_temp.fait(jsonb_build_object('o', 'adm_user', 'id', m, 'status', 'suspended')); assert r #>> '{0,msg}' like refus, 'un employé suspend son patron : ' || r::text;
  r := pg_temp.fait(jsonb_build_object('o', 'adm_user', 'id', c, 'status', 'active')); assert r = '[]', 'il ne gère plus les autres : ' || r::text;
  -- Un autre membre de l'équipe s'en occupe, et une connexion ancienne garde le commerce sans l'administration
  perform set_config('t.uid', b::text, false); r := pg_temp.fait('{"o":"adm_issue","id":"chpb0001","ok":true}'); assert r = '[]', r::text; q := public.vd_pay('chef0001', mo); assert (q ->> 'net')::numeric = 8, q::text;
  perform set_config('t.uid', a::text, false); perform set_config('t.sid', '20000000-0000-0000-0000-0000000000d9', false); q := public.vd_pull(); assert not (q ->> 'sure')::boolean and q -> 'res' @> '[{"id":"chres001"}]' and q -> 'users' @> jsonb_build_array(jsonb_build_object('id', c, 'email', '')), 'son commerce ou les prénoms de ses clients manquent';
  r := pg_temp.fait('{"o":"done","shop":"chef0001","code":"CHFA"}'); assert r = '[]', 'il ne peut pas remettre un panier : ' || r::text; perform set_config('t.sid', '', false);
  -- Retiré de l'équipe, il garde son commerce
  perform set_config('t.uid', b::text, false); r := pg_temp.fait('{"o":"adm_team","email":"chef@x.fr","team":"none"}'); assert r = '[]' and (select role from vd.users where id = a) = 'merchant', 'retiré de l''équipe : ' || r::text;
end $$;
-- 7.0 : équipe à accès réglables, plusieurs commerces, avis du commerce sur un problème
do $$ declare r jsonb; v jsonb; m uuid := '00000000-0000-0000-0000-0000000000d2'; c uuid := '00000000-0000-0000-0000-0000000000d3'; b uuid := '00000000-0000-0000-0000-0000000000f2'; e uuid[] := array['00000000-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-0000000000f5']; k int; j text := vd.today(); begin
  perform set_config('t.sid', '', false); delete from vd.staff; update vd.users set pro_until = null where id in (m, c); update vd.users set role = 'merchant', status = 'active' where id = m; delete from vd.mails;
  for k in 1..3 loop insert into auth.users (id, email, raw_user_meta_data) values (e[k], 'emp' || k || '@x.fr', '{"name":"Emp"}'); perform set_config('t.uid', e[k]::text, false); perform vd.me(); end loop;
  perform set_config('t.uid', m::text, false);
  r := pg_temp.fait('{"o":"team_inv","id":"u1","email":"pas-un-mail"}'); assert jsonb_array_length(r) = 1, 'faux e-mail accepté'; r := pg_temp.fait('{"o":"team_inv","id":"u2","email":"emp1@x.fr"}'); assert jsonb_array_length(r) = 1, 'il invite chez un autre';
  r := pg_temp.fait('{"o":"team_inv","id":"u1","email":"EMP1@x.fr","can":["avis","argent"]}'); assert r = '[]', r::text; r := pg_temp.fait('{"o":"team_inv","id":"u1","email":"emp2@x.fr"}'); assert r = '[]', r::text;
  r := pg_temp.fait('{"o":"team_inv","id":"u1","email":"emp3@x.fr"}'); assert r #>> '{0,msg}' like 'Deux employés sont gratuits%', 'un troisième employé gratuit : ' || r::text;
  v := public.vd_mail_take(); assert v @> '[{"kind":"invite","to":"emp1@x.fr","shop":"Chez Momo","name":""}]', 'e-mail d''invitation : ' || v::text;
  -- L'invitation d'un autre ne s'accepte pas ; la sienne oui, et le compte reste client
  perform set_config('t.uid', e[3]::text, false); r := pg_temp.fait(jsonb_build_object('o', 'inv_yes', 'id', (select id from vd.invites where email = 'emp1@x.fr'))); assert jsonb_array_length(r) = 1, 'invitation volée';
  for k in 1..2 loop perform set_config('t.uid', e[k]::text, false); r := pg_temp.fait(jsonb_build_object('o', 'inv_yes', 'id', (select id from vd.invites where email = 'emp' || k || '@x.fr'))); assert r = '[]', r::text; end loop;
  assert (select role from vd.users where id = e[1]) = 'client', 'le rôle change';
  -- Un problème : l'employé qui a l'accès donne son avis, rien n'est remboursé, l'équipe Hopdurab est prévenue
  insert into vd.offers (id, shop_id, cat, title, descr, old, price, qty, qty0, day, t_from, t_to, tags, allerg, created) values ('sept1', 'u1', 'boul', 'Pain', '', 6, 3, 9, 9, j, '00:00', '23:59', '[]', '[]', 1);
  insert into vd.bookings (id, offer_id, shop_id, user_id, title, qty, price, old, code, day, t_from, t_to, status, created, done_at, com, amount, pay, method) values ('sept0001', 'sept1', 'u1', c, 'Pain', 1, 3, 6, 'SEPA', j, '00:00', '23:59', 'done', vd.ms(), vd.ms(), .2, 3, 'captured', 'card'), ('sept0002', 'sept1', 'u1', c, 'Pain', 1, 3, 6, 'SEPB', to_char(vd.loc() - interval '9 days', 'YYYY-MM-DD'), '00:00', '23:59', 'done', vd.ms(), vd.ms(), .2, 3, 'captured', 'card'), ('sept0003', 'sept1', 'u1', c, 'Pain', 1, 3, 6, 'SEPC', j, '00:00', '23:59', 'pending', vd.ms(), null, .2, 3, 'authorized', 'card');
  insert into vd.issues (id, res_id, shop_id, user_id, reason, txt, at) values ('septpb1', 'sept0001', 'u1', c, 'bad', 'x', vd.ms()); delete from vd.messages where user_id = b;
  perform set_config('t.uid', e[2]::text, false); r := pg_temp.fait('{"o":"issue_say","id":"septpb1","ok":true}'); assert jsonb_array_length(r) = 1, 'un employé sans accès répond';
  v := public.vd_pull(); assert v -> 'issues' = '[]' and v -> 'res' @> '[{"id":"sept0001"}]' and not v -> 'res' @> '[{"id":"sept0002"}]', 'l''employé voit trop'; r := pg_temp.fait('{"o":"offer_qty","id":"sept1","dq":1}'); assert jsonb_array_length(r) = 1, 'stock changé sans accès';
  perform set_config('t.uid', e[1]::text, false); v := public.vd_pull(); assert v -> 'res' @> '[{"id":"sept0002"}]' and v -> 'issues' @> '[{"id":"septpb1"}]', 'accès argent ou avis sans effet';
  r := pg_temp.fait('{"o":"issue_say","id":"septpb1","ok":false,"text":"Le sac était complet"}'); assert r = '[]' and (select status = 'open' and not say and say_txt = 'Le sac était complet' from vd.issues where id = 'septpb1') and (select pay from vd.bookings where id = 'sept0001') = 'captured', 'avis : ' || r::text;
  perform set_config('t.uid', m::text, false); r := pg_temp.fait('{"o":"issue_ok","id":"septpb1"}'); assert r = '[]' and (select status = 'open' and say from vd.issues where id = 'septpb1'), 'l''ancien bouton rembourse encore';
  assert (select count(*) from vd.messages where user_id = b and txt like 'Chez Momo a répondu%') = 1, 'équipe pas prévenue une seule fois';
  r := pg_temp.fait(jsonb_build_object('o', 'team_can', 'id', 'u1', 'user', e[2], 'can', '["stock"]'::jsonb)); assert r = '[]', r::text; perform set_config('t.uid', e[2]::text, false); r := pg_temp.fait('{"o":"offer_qty","id":"sept1","dq":1}'); assert r = '[]', r::text; r := pg_temp.fait('{"o":"offer_del","id":"sept1"}'); assert jsonb_array_length(r) = 1, 'offre retirée sans accès'; r := pg_temp.fait('{"o":"mcancel","id":"sept0003"}'); assert jsonb_array_length(r) = 1, 'commande annulée sans accès';
  perform set_config('t.uid', b::text, false); r := pg_temp.fait('{"o":"adm_issue","id":"septpb1","ok":true}'); assert r = '[]' and (select pay from vd.bookings where id = 'sept0001') = 'refunded' and exists (select 1 from vd.messages where user_id = m and txt like 'Problème SEPA : Hopdurab a remboursé%'), 'décision : ' || r::text;
  -- 7.1 : catégorie « Autre », avec une date obligatoire sur le produit
  perform set_config('t.uid', m::text, false); r := pg_temp.fait('{"o":"shop_set","id":"u1","p":{"cat":"autre"}}'); assert r = '[]' and (select cat from vd.shops where id = 'u1') = 'autre', 'catégorie Autre refusée : ' || r::text;
  if vd.hm() < '23:58' then r := pg_temp.fait('{"o":"offer_new","id":"autre001","p":{"id":"autre001","shopId":"u1","cat":"autre","title":"Poisson","old":10,"price":5,"qty":2,"from":"00:00","to":"23:59"}}'); assert r #>> '{0,msg}' like 'Indique la date limite%', 'produit Autre sans date : ' || r::text;
    r := pg_temp.fait('{"o":"offer_new","id":"autre001","p":{"id":"autre001","shopId":"u1","cat":"autre","title":"Poisson","old":10,"price":5,"qty":2,"from":"00:00","to":"23:59","fresh":{"k":"jour","cold":true}}}'); assert r = '[]', r::text; end if;
    -- Des fleurs : sans date limite, et sans rien demander
    if vd.hm() < '23:58' then r := pg_temp.fait('{"o":"offer_new","id":"fleur001","p":{"id":"fleur001","shopId":"u1","cat":"fleur","title":"Bouquet du jour","old":18,"price":8,"qty":2,"from":"00:00","to":"23:59","fresh":{"k":"sans"}}}'); assert r = '[]', 'bouquet refusé : ' || r::text; end if;
  -- Deux commerces pour la même personne, puis le départ d'un seul
  insert into vd.staff (user_id, shop_id, at) values (e[1], 'u2', 1); perform set_config('t.uid', e[1]::text, false); assert jsonb_array_length(public.vd_pull() #> '{users,0,shopIds}') = 2 or exists (select 1 from jsonb_array_elements(public.vd_pull() -> 'users') q where q ->> 'id' = e[1]::text and jsonb_array_length(q -> 'shopIds') = 2), 'deux commerces';
  r := pg_temp.fait('{"o":"leave","id":"u2"}'); assert r = '[]' and (select count(*) from vd.staff where user_id = e[1]) = 1, 'départ';
  -- Fiche : coordonnées, IBAN et photo de vitrine sans Pro ; un employé avec l'accès fiche ne touche pas à l'IBAN
  perform set_config('t.uid', m::text, false); r := pg_temp.fait('{"o":"shop_set","id":"u1","p":{"phone":"0600000000","bill":"compta@x.fr","ibanEnd":"77aa"}}'); assert r = '[]' and (select phone || bill || iban_end from vd.shops where id = 'u1') = '0600000000compta@x.fr77AA', 'fiche : ' || r::text;
  r := pg_temp.fait('{"o":"shop_ph","id":"u1","p":{"photo":"pvitrine1"},"photo":"data:image/png;base64,AAAA"}'); assert r = '[]' and public.vd_public_photos('["pvitrine1"]') ? 'pvitrine1', 'photo de vitrine : ' || r::text;
  update vd.staff set can = '["scan","fiche"]' where user_id = e[1]; perform set_config('t.uid', e[1]::text, false); r := pg_temp.fait('{"o":"shop_set","id":"u1","p":{"note":"Sonner","ibanEnd":"9999"}}'); assert r = '[]' and (select note || iban_end from vd.shops where id = 'u1') = 'Sonner77AA', 'IBAN changé par un employé';
end $$;
-- 0.8 : abonnés, ventes privées, panier proposé d'avance
do $$ declare r jsonb; v jsonb; m uuid := '00000000-0000-0000-0000-0000000000d2'; c uuid := '00000000-0000-0000-0000-0000000000d3'; x uuid := '00000000-0000-0000-0000-0000000000b8'; j text := vd.today(); k int; cle text; sh jsonb; begin
  perform set_config('t.sid', '', false); insert into auth.users (id, email, raw_user_meta_data) values (x, 'autre8@x.fr', '{"name":"Ana"}'); perform set_config('t.uid', x::text, false); perform vd.me();
  delete from vd.offers where shop_id = 'u1'; delete from vd.scheds where shop_id = 'u1'; delete from vd.staff; update vd.shops set status = 'active', cat = 'boul', vac = null, close1 = null, hours = null, priv = null where id = 'u1'; update vd.users set pro_until = vd.ms() + 9e9, pro_on = true, status = 'active', seen = vd.ms() where id = m; update vd.users set alerts = '[]', favs = '[]', status = 'active', created = 1;
  -- Les cœurs deviennent des abonnements, une seule fois
  assert (select suivi from vd.settings), 'reprise des favoris non faite';
  perform set_config('t.uid', c::text, false); r := pg_temp.fait('{"o":"me","p":{"favs":["u1"],"alerts":["u1"],"name":"Zoé","g":{"nm":"1"}}}'); assert r = '[]' and (select g ->> 'nm' = '1' and name = 'Zoé' and favs = '["u1"]' from vd.users where id = c), 'profil non enregistré : ' || r::text; r := pg_temp.fait('{"o":"me","p":{"goal":5}}'); assert r = '[]' and (select goal = 5 and g ->> 'nm' = '1' from vd.users where id = c), r::text;
  perform set_config('t.uid', x::text, false); v := public.vd_pull(); select value into sh from jsonb_array_elements(v -> 'shops') where value ->> 'id' = 'u1'; assert (sh ->> 'followers')::int = 1 and not sh ? 'fanShare' and not sh ? 'prop', 'abonnés mal comptés, ou montrés à tous : ' || sh::text;
  -- Vente privée : réglage Pro, valeurs permises, l'abonné d'abord
  perform set_config('t.uid', m::text, false); r := pg_temp.fait('{"o":"pro_x","id":"u1","p":{"priv":7}}'); assert jsonb_array_length(r) = 1, 'durée libre'; r := pg_temp.fait('{"o":"pro_x","id":"u1","p":{"priv":15}}'); assert r = '[]', r::text;
  if vd.hm() < '22:50' then
    delete from vd.messages; r := pg_temp.fait('{"o":"offer_new","id":"priv0001","p":{"id":"priv0001","shopId":"u1","cat":"boul","title":"Croissants","old":7,"price":3,"qty":4,"from":"00:00","to":"23:59","fresh":{"k":"sans"}}}'); assert r = '[]', r::text;
    assert (select open_at from vd.offers where id = 'priv0001') > vd.ms() + 800000, 'pas de vente privée'; assert (select txt from vd.messages where user_id = c) = (select name from vd.shops where id = 'u1') || ' vient de publier : Croissants, 15 minutes avant les autres', 'abonné mal prévenu';
    perform set_config('t.uid', x::text, false); update vd.users set alerts = '["a_boul_x_x_x_x_x"]' where id = x; r := pg_temp.fait('{"o":"book","code":"PRVA","lines":[{"id":"prvres01","offer":"priv0001","qty":1}]}'); assert r #>> '{0,msg}' like 'Ce panier est réservé aux abonnés%', 'un non abonné passe devant : ' || r::text;
    assert public.vd_public() -> 'offers' @> '[{"id":"priv0001"}]' and (select value ->> 'openAt' from jsonb_array_elements(public.vd_public() -> 'offers') where value ->> 'id' = 'priv0001') is not null, 'cachée au public';
    r := pg_temp.fait('{"o":"wait","id":"priv0001","on":true}'); assert r = '[]', r::text;
    perform set_config('t.uid', c::text, false); r := pg_temp.fait('{"o":"book","code":"PRVB","lines":[{"id":"prvres02","offer":"priv0001","qty":1}]}'); assert r = '[]', 'l''abonné ne peut pas réserver : ' || r::text;
    -- Ouverture à tous : la personne qui attendait est prévenue une seule fois, puis peut réserver
    delete from vd.messages; update vd.offers set open_at = vd.ms() - 1 where id = 'priv0001'; perform vd.tick(); assert (select count(*) from vd.messages where user_id = x) = 1 and (select txt from vd.messages where user_id = x) = 'C''est ouvert à tous : Croissants' and not exists (select 1 from vd.messages where user_id = c), 'ouverture à tous';
    assert (select open_at is null from vd.offers where id = 'priv0001') and not exists (select 1 from vd.waits where offer_id = 'priv0001'), 'reste privée'; perform set_config('t.uid', x::text, false); r := pg_temp.fait('{"o":"book","code":"PRVA","lines":[{"id":"prvres01","offer":"priv0001","qty":1}]}'); assert r = '[]', r::text;
    -- S'abonner puis réserver d'un coup, et rien de privé sans abonné ou sans Pro
    update vd.offers set open_at = vd.ms() + 600000 where id = 'priv0001'; r := pg_temp.fait('{"o":"book","code":"PRVC","lines":[{"id":"prvres03","offer":"priv0001","qty":1}]}'); assert jsonb_array_length(r) = 1, 'privée ignorée'; r := pg_temp.fait('{"o":"me","p":{"favs":["u1"],"alerts":["u1"]}}'); r := pg_temp.fait('{"o":"book","code":"PRVC","lines":[{"id":"prvres03","offer":"priv0001","qty":1}]}'); assert r = '[]', 's''abonner et réserver : ' || r::text;
    update vd.users set pro_until = 1, pro_on = false where id = m; perform set_config('t.uid', m::text, false); r := pg_temp.fait('{"o":"offer_new","id":"priv0002","p":{"id":"priv0002","shopId":"u1","cat":"boul","title":"Pain","old":7,"price":3,"qty":4,"from":"00:00","to":"23:59"}}'); assert (select open_at is null from vd.offers where id = 'priv0002'), 'vente privée sans Pro ' || r::text; r := pg_temp.fait('{"o":"pro_x","id":"u1","p":{"priv":10}}'); assert jsonb_array_length(r) = 1, 'réglage sans Pro'; update vd.users set pro_until = vd.ms() + 9e9 where id = m;
    v := public.vd_pull(); select value into sh from jsonb_array_elements(v -> 'shops') where value ->> 'id' = 'u1'; assert (sh ->> 'followers')::int = 2 and (sh ->> 'privSet')::int = 15 and (sh #>> '{fanShare,all}')::int >= 3, 'vue du commerçant : ' || sh::text;
  end if;
  -- Panier proposé : trois fois le même jour de la semaine, quantité du milieu, dernier prix
  delete from vd.bookings where shop_id = 'u1'; delete from vd.offers where shop_id = 'u1'; update vd.shops set priv = 0, proposed = '', prop_no = null where id = 'u1';
  for k in 1..3 loop insert into vd.offers (id, shop_id, cat, title, descr, old, price, qty, qty0, day, t_from, t_to, tags, allerg, created, fresh) values
    ('hab' || k, 'u1', 'boul', 'Baguettes', '', 5, 2 + k, 0, 3 + k, to_char(vd.loc() - k * interval '7 days', 'YYYY-MM-DD'), '00:00', '23:59', '[]', '["gluten"]', (extract(epoch from (date_trunc('day', vd.loc()) - k * interval '7 days' + interval '10 minutes') at time zone 'Europe/Paris') * 1000)::bigint, '{"k":"sans"}'),
    ('hdl' || k, 'u1', 'epic', 'Yaourts', '', 5, 2, 0, 2, to_char(vd.loc() - k * interval '7 days', 'YYYY-MM-DD'), '00:00', '23:59', '[]', '[]', 1, '{"k":"dlc","d":"2020-01-01"}'); end loop;
  if vd.hm() < '23:40' then
    v := vd.propose((select z from vd.shops z where id = 'u1')); assert jsonb_array_length(v) = 2 and v @> '[{"title":"Baguettes","qty":5,"price":3,"n":3,"of":3,"ask":false},{"title":"Yaourts","ask":true}]', 'proposition : ' || v::text;
    update vd.offers set created = (extract(epoch from (day::timestamp + interval '30 minutes') at time zone 'Europe/Paris') * 1000)::bigint where shop_id = 'u1'; assert vd.habit('u1') = '00:30', 'heure habituelle : ' || coalesce(vd.habit('u1'), 'rien');
    -- Une moyenne : 18:00, 18:30 et 19:00 donnent 18:30 ; un jour à 9 h ne compte pas
    update vd.offers set created = (extract(epoch from (day::timestamp + interval '18 hours' + (case right(id, 1) when '1' then 0 when '2' then 30 else 60 end) * interval '1 minute') at time zone 'Europe/Paris') * 1000)::bigint where shop_id = 'u1'; assert vd.habit('u1') = '18:30', 'moyenne : ' || vd.habit('u1');
    insert into vd.offers (id, shop_id, cat, title, descr, old, price, qty, qty0, day, t_from, t_to, tags, allerg, created) values ('habx1', 'u1', 'boul', 'Tôt', '', 5, 2, 0, 1, to_char(vd.loc() - interval '2 days', 'YYYY-MM-DD'), '10:00', '11:00', '[]', '[]', (extract(epoch from ((vd.today()::date - 2)::timestamp + interval '9 hours') at time zone 'Europe/Paris') * 1000)::bigint); assert vd.habit('u1') = '18:30', 'un jour à part fausse la moyenne : ' || vd.habit('u1'); delete from vd.offers where id = 'habx1';
    update vd.offers set created = (extract(epoch from (day::timestamp + interval '30 minutes') at time zone 'Europe/Paris') * 1000)::bigint where shop_id = 'u1';
    -- La moyenne du mois : 00:30, 01:00 et 01:30 donnent 01:00 ; un jour à midi ne compte pas
    update vd.offers set created = created + (case id when 'hab1' then 0 when 'hab2' then 1800000 when 'hab3' then 3600000 else 7200000 end) where shop_id = 'u1'; insert into vd.offers (id, shop_id, cat, title, descr, old, price, qty, qty0, day, t_from, t_to, tags, allerg, created) values
      ('habx', 'u1', 'boul', 'Essai', '', 5, 2, 0, 1, to_char(vd.loc() - interval '2 days', 'YYYY-MM-DD'), '00:00', '23:59', '[]', '[]', (extract(epoch from ((date_trunc('day', vd.loc()) - interval '2 days' + interval '12 hours') at time zone 'Europe/Paris')) * 1000)::bigint);
    assert vd.habit('u1') = '01:00', 'moyenne du mois : ' || coalesce(vd.habit('u1'), 'rien'); delete from vd.offers where id = 'habx'; update vd.offers set created = (extract(epoch from (day::timestamp + interval '30 minutes') at time zone 'Europe/Paris') * 1000)::bigint where shop_id = 'u1';
    if vd.hm() > '00:16' then
      delete from vd.messages; perform vd.tick(); assert (select txt from vd.messages where user_id = m) = 'Il te reste quelque chose, comme d''habitude ? 5 × Baguettes, 2 × Yaourts', 'pas de proposition envoyée : ' || coalesce((select string_agg(txt, ' / ') from vd.messages), 'rien'); perform vd.tick(); assert (select count(*) from vd.messages where user_id = m) = 1, 'proposé deux fois';
      -- Le bouton de la notification : une clé, une fois, et jamais le produit à date
      select prop_key into cle from vd.shops where id = 'u1'; perform set_config('t.uid', '', false); assert public.vd_prop_say('mauvaise', true) = 0 and public.vd_prop_say(null, true) = 0; assert public.vd_prop_say(cle, true) = 1 and public.vd_prop_say(cle, true) = 0, 'clé';
      assert (select count(*) from vd.offers where shop_id = 'u1' and day = j) = 1 and (select qty = 5 and title = 'Baguettes' and price = 3 from vd.offers where shop_id = 'u1' and day = j), 'publié autre chose';
    end if;
    perform set_config('t.uid', x::text, false); r := pg_temp.fait('{"o":"prop_no","id":"u1"}'); assert jsonb_array_length(r) = 1, 'un inconnu refuse à sa place'; perform set_config('t.uid', m::text, false); r := pg_temp.fait('{"o":"prop_no","id":"u1"}'); assert r = '[]' and vd.propose((select z from vd.shops z where id = 'u1')) is null, 'pas ce soir : ' || r::text;
  end if;
  update vd.settings set cleaned = ''; perform vd.tick(); assert (select n from vd.fan_days where shop_id = 'u1' and day = j) = 2, 'courbe des abonnés';
end $$;

-- 0.9 : « Ça revient souvent », « Préviens-moi » et la dernière chance
do $$ declare r jsonb; v jsonb; sh jsonb; w text; m uuid := '00000000-0000-0000-0000-0000000000d2'; c uuid := '00000000-0000-0000-0000-0000000000d3'; x uuid := '00000000-0000-0000-0000-0000000000b8'; fin text; k int; begin
  delete from vd.bookings where shop_id = 'u1'; delete from vd.offers where shop_id = 'u1'; delete from vd.messages; update vd.shops set status = 'active', priv = 0, vac = null, close1 = null where id = 'u1'; w := vd.pk('u1', ' éclairs ');
  update vd.users set alerts = '["u1"]' where id = c;
  for k in 1..3 loop insert into vd.offers (id, shop_id, cat, title, old, price, qty, qty0, day, t_from, t_to, created) values ('oft' || k, 'u1', 'patis', case when k = 1 then 'Éclairs' else 'éclairs ' end, 8, 3 + k, 0, 3, to_char(vd.loc() - k * interval '7 days', 'YYYY-MM-DD'), '17:00', '19:00', k), ('rar' || k, 'u1', 'patis', 'Rare ' || k, 8, 3, 0, 3, to_char(vd.loc() - k * interval '7 days', 'YYYY-MM-DD'), '17:00', '19:00', k); end loop;
  select value into sh from jsonb_array_elements(public.vd_public() -> 'shops') where value ->> 'id' = 'u1';
  assert jsonb_array_length(sh -> 'often') = 1 and sh #>> '{often,0,key}' = w and (sh #>> '{often,0,price}')::numeric = 5 and (sh #>> '{often,0,dow}')::int = extract(dow from vd.loc())::int, 'ça revient souvent : ' || sh::text;
  -- Un produit gardé prévient, sans être abonné, et seulement pour ce produit
  perform set_config('t.uid', x::text, false); r := pg_temp.fait(jsonb_build_object('o', 'me', 'p', jsonb_build_object('favs', '[]'::jsonb, 'alerts', jsonb_build_array(w)))); assert r = '[]' and (select alerts = jsonb_build_array(w) from vd.users where id = x), 'mot refusé : ' || r::text;
  if vd.hm() < '23:50' then
    perform set_config('t.uid', m::text, false); r := pg_temp.fait('{"o":"offer_new","id":"last0001","p":{"id":"last0001","shopId":"u1","cat":"patis","title":"Pain","old":7,"price":3,"qty":4,"from":"00:00","to":"23:59","fresh":{"k":"sans"}}}'); assert r = '[]', r::text; assert not exists (select 1 from vd.messages where user_id = x), 'prévenu pour un autre produit';
    r := pg_temp.fait('{"o":"offer_new","id":"last0002","p":{"id":"last0002","shopId":"u1","cat":"patis","title":"Éclairs","old":7,"price":3,"qty":4,"from":"00:00","to":"23:59","fresh":{"k":"sans"}}}'); assert r = '[]', r::text; assert (select count(*) from vd.messages where user_id = x and offer_id = 'last0002') = 1, 'produit gardé : pas prévenu';
    -- Dernière chance : ni trop tôt, ni vers le haut, ni deux fois, ni par un autre
    if vd.hm() < '22:55' then r := pg_temp.fait('{"o":"offer_last","id":"last0002","price":1.5}'); assert r #>> '{0,msg}' like 'La dernière chance%', 'trop tôt : ' || r::text; end if;
    fin := case when vd.hm() < '23:10' then to_char(vd.loc() + interval '40 minutes', 'HH24:MI') else '23:59' end; update vd.offers set t_to = fin where shop_id = 'u1' and day = vd.today(); delete from vd.messages;
    r := pg_temp.fait('{"o":"offer_last","id":"last0002","price":3}'); assert r #>> '{0,msg}' like 'Le nouveau prix%', r::text; r := pg_temp.fait('{"o":"offer_last","id":"last0002","price":0}'); assert r #>> '{0,msg}' like 'Le nouveau prix%', r::text;
    perform set_config('t.uid', x::text, false); r := pg_temp.fait('{"o":"offer_last","id":"last0002","price":1}'); assert jsonb_array_length(r) = 1, 'un client change un prix'; perform set_config('t.uid', m::text, false);
    r := pg_temp.fait('{"o":"offer_last","id":"last0002","price":1.5}'); assert r = '[]' and (select price = 1.5 and price0 = 3 and last_at is not null from vd.offers where id = 'last0002'), r::text;
    assert (select count(*) from vd.messages where txt like '% baisse encore le prix : Éclairs' and user_id in (c, x)) = 2, 'baisse mal annoncée'; r := pg_temp.fait('{"o":"offer_last","id":"last0002","price":1}'); assert r #>> '{0,msg}' like 'Le prix a déjà%', r::text;
    r := pg_temp.fait('{"o":"offer_last","id":"last0001","price":1}'); assert r = '[]' and (select count(*) from vd.messages where user_id = c) = 1, 'deux messages de suite ' || r::text;
    v := public.vd_public(); assert v -> 'offers' @> jsonb_build_array(jsonb_build_object('id', 'last0002', 'price', 1.5, 'pk', w)), 'prix public';
    perform set_config('t.uid', x::text, false); r := pg_temp.fait('{"o":"book","code":"LAST","lines":[{"id":"lastres1","offer":"last0002","qty":1}]}'); assert r = '[]' and (select price = 1.5 from vd.bookings where id = 'lastres1'), 'réservé au mauvais prix ' || r::text;
  end if;
  update vd.users set alerts = '[]', favs = '[]' where id in (c, x);
end $$;
-- 0.9.3 : déconnecter un seul appareil, le sien, et il s'arrête tout de suite
do $$ declare a uuid := '00000000-0000-0000-0000-0000000000d3'; c uuid := '00000000-0000-0000-0000-0000000000d2'; s1 uuid := '30000000-0000-0000-0000-000000000001'; s2 uuid := '30000000-0000-0000-0000-000000000002'; s3 uuid := '30000000-0000-0000-0000-000000000003'; n int; begin
  insert into auth.sessions (id, user_id, user_agent) values (s1, a, 'Tel'), (s2, a, 'PC'), (s3, c, 'Autre');
  perform set_config('t.uid', a::text, false); select count(*) into n from jsonb_array_elements(public.vd_sessions()) z where z ->> 'id' in (s1::text, s2::text); assert n = 2, 'appareils sans numéro';
  assert not public.vd_session_out(s3) and exists (select 1 from auth.sessions where id = s3), 'ferme l''appareil d''un autre';
  perform set_config('t.sid', s2::text, false); perform vd.me(); perform set_config('t.sid', s1::text, false);
  assert public.vd_session_out(s2) and not public.vd_session_out(s2), 'appareil pas fermé'; perform vd.me();
  perform set_config('t.sid', s2::text, false); begin perform public.vd_pull(); assert false, 'un appareil déconnecté lit encore'; exception when sqlstate 'PT401' then null; end; perform set_config('t.sid', '', false); assert exists (select 1 from auth.sessions where id = s1), 'a fermé les autres';
  perform set_config('t.uid', '', false); begin perform public.vd_session_out(s1); assert false, 'un inconnu ferme'; exception when raise_exception then null; end;
end $$;
-- 0.9.4 : l'assistance
do $$ declare c uuid := '00000000-0000-0000-0000-0000000000d3'; m uuid := '00000000-0000-0000-0000-0000000000d2'; a uuid := '00000000-0000-0000-0000-0000000000d1'; r jsonb; v jsonb; tm text; ph text := 'data:image/png;base64,iVBORw0KGgo='; k int; begin
  perform set_config('t.sid', '', false); select team into tm from vd.users where id = a; update vd.users set role = 'admin', team = 'support', status = 'active' where id = a; update vd.users set status = 'active' where id in (c, m); delete from vd.messages; delete from vd.tickets;
  perform set_config('t.uid', c::text, false);
  r := pg_temp.fait('{"o":"help_new","id":"aide0001","p":{"subj":"resa","text":""}}'); assert r #>> '{0,msg}' = 'Écris ton message.', r::text; r := pg_temp.fait('{"o":"help_new","id":"aide0001","p":{"subj":"pirate","text":"Bonjour"}}'); assert jsonb_array_length(r) = 1, 'sujet inventé';
  r := pg_temp.fait(jsonb_build_object('o', 'help_new', 'id', 'aide0001', 'p', jsonb_build_object('subj', 'resa', 'text', 'Il manque un croissant', 'photo', 'phaide01'), 'photo', ph)); assert r = '[]', r::text; r := pg_temp.fait('{"o":"help_new","id":"aide0001","p":{"subj":"resa","text":"Encore"}}'); assert r = '[]' and (select count(*) from vd.tickets) = 1, 'demande en double';
  assert (select count(*) from vd.messages where user_id = a and txt like 'Assistance : % vient d''écrire.') = 1, 'équipe pas prévenue';
  v := public.vd_pull(); assert jsonb_array_length(v -> 'tickets') = 1 and v #>> '{tickets,0,msgs,0,txt}' = 'Il manque un croissant' and public.vd_photos('["phaide01"]') ? 'phaide01', 'demande invisible';
  -- Un autre client ne voit rien et n'écrit pas dedans
  perform set_config('t.uid', m::text, false); v := public.vd_pull(); assert v -> 'tickets' = '[]' and public.vd_photos('["phaide01"]') = '{}', 'fuite chez un autre';
  r := pg_temp.fait('{"o":"help_msg","id":"aide0001","text":"Coucou"}'); assert r #>> '{0,msg}' = 'Demande introuvable.', r::text; r := pg_temp.fait('{"o":"help_done","id":"aide0001","on":true}'); assert jsonb_array_length(r) = 1, 'un inconnu ferme la demande';
  -- L'équipe répond : une seule notification tant que le client n'a pas lu, puis le client rouvre
  perform set_config('t.uid', a::text, false); r := pg_temp.fait('{"o":"help_msg","id":"aide0001","text":"On regarde."}'); assert r = '[]', r::text; r := pg_temp.fait('{"o":"help_msg","id":"aide0001","text":"C''est remboursé."}'); assert r = '[]' and (select count(*) from vd.messages where user_id = c) = 1, 'deux notifications de suite';
  assert public.vd_photos('["phaide01"]') ? 'phaide01', 'photo cachée à l''équipe'; r := pg_temp.fait('{"o":"help_done","id":"aide0001","on":true}'); assert r = '[]' and (select status = 'done' and (msgs -> 1 ->> 'team')::boolean and not (msgs -> 0 ->> 'team')::boolean from vd.tickets), 'pas terminée';
  perform set_config('t.uid', c::text, false); r := pg_temp.fait('{"o":"help_seen","id":"aide0001"}'); r := pg_temp.fait('{"o":"help_msg","id":"aide0001","text":"Merci"}'); assert r = '[]' and (select status = 'open' and jsonb_array_length(msgs) = 4 and seen >= tseen from vd.tickets), 'pas rouverte : ' || r::text;
  -- Le client demande la clôture : elle reste ouverte, l'équipe est prévenue une fois, et c'est elle qui clôture
  r := pg_temp.fait('{"o":"help_done","id":"aide0001","on":true}'); r := r || pg_temp.fait('{"o":"help_done","id":"aide0001","on":true}'); assert r = '[]' and (select status = 'open' and ask is not null from vd.tickets) and (select count(*) from vd.messages where user_id = a and txt like '%demande à clôturer.') = 1, 'demande de clôture : ' || r::text; assert (public.vd_pull() #>> '{tickets,0,ask}') is not null, 'clôture demandée invisible';
  r := pg_temp.fait('{"o":"help_msg","id":"aide0001","text":"Attends"}'); assert (select ask is null and status = 'open' from vd.tickets), 'un message doit annuler la demande de clôture'; r := pg_temp.fait('{"o":"help_done","id":"aide0001","on":true}');
  perform set_config('t.uid', a::text, false); r := pg_temp.fait('{"o":"help_done","id":"aide0001","on":true}'); assert (select status = 'done' and ask is null from vd.tickets) and exists (select 1 from vd.messages where user_id = c and txt like '%a clôturé ta demande.'), 'clôture par l''équipe';
  perform set_config('t.uid', c::text, false); r := pg_temp.fait('{"o":"help_done","id":"aide0001","on":false}'); assert (select status = 'done' from vd.tickets), 'le client change l''état';
  -- L'équipe en lecture seule n'y a pas accès
  update vd.users set team = 'reader' where id = a; perform set_config('t.uid', a::text, false); v := public.vd_pull(); assert v -> 'tickets' = '[]' and public.vd_photos('["phaide01"]') = '{}', 'lecture seule trop large'; r := pg_temp.fait('{"o":"help_msg","id":"aide0001","text":"x"}'); assert jsonb_array_length(r) = 1, 'lecture seule écrit';
  -- L'ancien formulaire ouvre une demande, cinq par jour au plus
  perform set_config('t.uid', c::text, false); r := pg_temp.fait('{"o":"contact","p":{"text":"Mon compte : je ne trouve plus mes reçus"}}'); assert r = '[]' and exists (select 1 from vd.tickets where subj = 'compte' and msgs -> 0 ->> 'txt' = 'je ne trouve plus mes reçus'), 'ancien formulaire ' || r::text;
  for k in 3..5 loop r := pg_temp.fait(jsonb_build_object('o', 'help_new', 'id', 'aide000' || k, 'p', '{"text":"Bonjour"}'::jsonb)); assert r = '[]', r::text; end loop; r := pg_temp.fait('{"o":"help_new","id":"aide0009","p":{"text":"Bonjour"}}'); assert r #>> '{0,msg}' like 'Tu as déjà ouvert 5%', r::text;
  v := vd.save_all(); assert jsonb_array_length(v -> 'tables' -> 'tickets') = 5, 'pas sauvegardé'; delete from vd.tickets where id = 'aide0001'; perform vd.restore(v); assert exists (select 1 from vd.tickets where id = 'aide0001'), 'pas remis en place';
  update vd.users set team = tm where id = a; delete from vd.tickets;
end $$;
select 'BASE OK';
