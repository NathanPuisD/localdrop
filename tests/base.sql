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
  assert (select commission from vd.settings) = 0.15 and (select min(com) from vd.bookings) = 0.15, 'la commission n''est pas à 15 %';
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

-- Un visiteur ne peut appeler que ce qui est public, et ne voit aucune table
do $$ declare f text; begin
  foreach f in array array['vd_pull()', 'vd_push(text, jsonb)', 'vd_sessions()', 'vd_mail_take()', 'vd_push_take()', 'vd_delete_me()'] loop assert not has_function_privilege('anon', 'public.' || f, 'execute'), 'ouvert à tous : ' || f; end loop;
  foreach f in array array['vd_mail_take()', 'vd_push_take()'] loop assert not has_function_privilege('authenticated', 'public.' || f, 'execute'), 'ouvert aux comptes : ' || f; end loop;
  assert has_function_privilege('anon', 'public.vd_public()', 'execute'), 'le site ne peut pas lire les offres';
  assert not has_schema_privilege('anon', 'vd', 'usage') and not has_schema_privilege('authenticated', 'vd', 'usage'), 'schéma privé ouvert';
end $$;
select 'BASE OK';
