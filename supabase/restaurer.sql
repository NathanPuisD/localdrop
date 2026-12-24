-- Hopdurab : remettre ce qui manque à partir d'une sauvegarde. À lancer dans Supabase > SQL Editor.
-- Rien n'est effacé ni remplacé : seules les lignes absentes reviennent. Peut être relancé.
-- Si toute la base est perdue : installe d'abord schema.sql, demande à chacun de recréer son compte avec le même e-mail, puis lance ceci.

-- 1. Voir les copies gardées par la base
select day, pg_size_pretty(length(data::text)::bigint) as taille from vd.saves order by day desc;

-- 2a. Remettre à partir d'une copie de la nuit : enlève les deux tirets et change la date
-- select vd.restore((select data from vd.saves where day = '2026-12-24'));

-- 2b. Ou à partir du fichier téléchargé dans l'admin : colle tout son contenu entre les deux $hop$
-- select vd.restore($hop$ICI$hop$::jsonb);
