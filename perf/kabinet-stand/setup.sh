#!/bin/bash
# Стенд замеров кабинета (perf/kabinet.md, README рядом): PostgreSQL со
# схемой как на своём сервере (infra/lite/db + миграции по
# infra/lite/migrations.txt), каталог банка и синтетические данные.
# Запуск от root (сервер базы — от пользователя postgres):
#   perf/kabinet-stand/setup.sh
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
R=$(cd "$HERE/../.." && pwd)
BIN=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)}
W=${STAND_DIR:-/var/tmp/stand-pg}
D=$W/data; mkdir -p $W; chown postgres $W
PORT=55432
[ -d $D ] && runuser -u postgres -- $BIN/pg_ctl -D $D -m fast -w stop >/dev/null 2>&1 || true
rm -rf $D
runuser -u postgres -- $BIN/initdb -D $D -U postgres --auth=trust --encoding=UTF8 --locale=C.UTF-8 >/dev/null
runuser -u postgres -- $BIN/pg_ctl -D $D -l $W/pg.log -w -o "-p $PORT -k $W -c listen_addresses=127.0.0.1 -c shared_preload_libraries=''" start >/dev/null
P="psql -h 127.0.0.1 -p $PORT -U postgres -d postgres -v ON_ERROR_STOP=1 -q"
$P <<'SQL'
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create role authenticator login noinherit password 'auth';
grant anon, authenticated, service_role to authenticator;
create role supabase_auth_admin login noinherit createrole password 'auth';
create schema auth authorization supabase_auth_admin;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
grant usage on schema auth to anon, authenticated, service_role;
create schema _realtime; create schema lite;
create schema vault; revoke all on schema vault from public;
create table vault.secrets (name text primary key, secret text not null, updated_at timestamptz not null default now());
create view vault.decrypted_secrets as select name, secret as decrypted_secret from vault.secrets;
-- Как у GoTrue (нужные миграциям столбцы).
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid, aud text default 'authenticated', role text default 'authenticated',
  email text not null, email_change text default '', encrypted_password text,
  email_confirmed_at timestamptz default now(), raw_user_meta_data jsonb,
  raw_app_meta_data jsonb default '{}', created_at timestamptz not null default now(),
  updated_at timestamptz default now(), last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
create function auth.role() returns text language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')) $$;
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
grant execute on all functions in schema auth to anon, authenticated, service_role;
SQL
grep -v '^#' $R/infra/lite/migrations.txt | grep -v '^$' | while read f; do
  $P -f $R/$f >/dev/null 2>$W/mig.err || { echo "FAIL $f"; cat $W/mig.err; exit 1; }
done
$P -f $R/supabase/seed/kabinet_katalog.sql >/dev/null
# Данные: учитель, 2 класса по 15 учеников, чужой учитель; журнал за
# 30 дней; 10 ДЗ со всеми видами элементов и ответами.
$P -f "$HERE/seed-1-lyudi.sql"
$P -c "update public.pochta set podtverzhdena_at = now(), pismo_nuzhno_s = null"
$P -f "$HERE/seed-2-zhurnal.sql"
$P -f "$HERE/seed-3-dz2.sql"
$P -f "$HERE/seed-4-otchet.sql"
echo "база стенда готова: 127.0.0.1:$PORT"
