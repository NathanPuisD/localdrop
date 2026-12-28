-- Hopdurab 5.7 : la commission passe à 20 %, aussi pour les commandes pour un autre jour.
-- À coller en entier dans Supabase > SQL Editor > New query, puis Run. Peut être relancé.
-- Les ventes déjà faites gardent leur ancien taux. Résultat attendu : « Base à jour, commission à 20 % ».

-- 5.7 : un seul taux, 20 %, pour toutes les ventes. Les commandes pour un autre jour suivent toujours le taux général.
alter table vd.settings alter column commission set default 0.20;
alter table vd.settings alter column com_cmd set default 0.20;
create or replace function vd.one_rate() returns trigger language plpgsql set search_path = vd, pg_temp as $$ begin new.com_cmd := new.commission; return new; end $$;
drop trigger if exists one_rate on vd.settings;
create trigger one_rate before insert or update of commission, com_cmd on vd.settings for each row execute function vd.one_rate();
revoke all on function vd.one_rate() from public, anon, authenticated;
update vd.settings set commission = 0.20 where id = 1;
select case when (select commission = 0.20 and com_cmd = 0.20 from vd.settings where id = 1) then 'Base à jour, commission à 20 %' else 'Erreur : envoie-moi ce message' end as resultat;
