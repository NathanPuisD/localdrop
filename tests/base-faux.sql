-- Imite ce que Supabase fournit (comptes, sessions, rôles), pour tester la base sans toucher à la vraie
do $$ declare r text; begin foreach r in array array['anon', 'authenticated', 'service_role'] loop if not exists (select 1 from pg_roles where rolname = r) then execute 'create role ' || r; end if; end loop; end $$;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, created_at timestamptz default now(), updated_at timestamptz default now(), refreshed_at timestamp, not_after timestamptz, user_agent text, ip inet);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('session_id', current_setting('t.sid', true)) || case when coalesce(current_setting('t.amr', true), '') = '' then '{}'::jsonb else jsonb_build_object('amr', jsonb_build_array(jsonb_build_object('method', current_setting('t.amr', true), 'timestamp', 1))) end $$;
grant usage on schema auth to anon, authenticated;
-- Remplace pg_net : on compte les réveils de la fonction d'envoi
create schema net; create table net.appels (body jsonb);
create function net.http_post(url text, body jsonb, headers jsonb, timeout_milliseconds int) returns bigint language sql as $$ insert into net.appels values (body); select 1::bigint $$;
