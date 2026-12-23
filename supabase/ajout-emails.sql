-- Hopdurab 4.6 : à coller une fois dans Supabase (SQL Editor, puis Run), si la base est déjà installée.
-- E-mails des clients : réservation confirmée, rappel de retrait, annulation, remboursement.
-- Rien ne part tant que BREVO_KEY et MAIL_FROM ne sont pas remplis. Ne supprime aucune donnée. Peut être relancé.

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

select case when exists (select 1 from pg_trigger where tgname = 'booking_mail') and not has_function_privilege('anon', 'public.vd_mail_take()', 'execute')
  then 'Base à jour, version 4.6' else 'Il manque quelque chose' end as resultat;
