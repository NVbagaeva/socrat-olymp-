-- Проверка supabase/migrations/20261217120000_admin_polzovateli.sql:
-- администратор видит всех с последним заходом, остальным — отказ;
-- touch_last_seen пишет не чаще раза в 10 минут и только себе.
-- Запуск: SUITE=admin_polzovateli node app/scripts/check-soglasiya-sql.mjs

\set ON_ERROR_STOP on
set client_min_messages = notice;

insert into public.legal_editions (version) values ('2026-12-02');

create function pg_temp.meta(extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object('role', 'tutor', 'name', 'Тест', 'documents_version', '2026-12-02',
    'accept_soglashenie', true, 'accept_soglasie', true, 'accept_vozrast_14', true) || extra
$$;

create function pg_temp.fails(sql text, needle text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    if sqlerrm not like '%' || needle || '%' then
      raise exception 'FAIL: ждали «%», получили «%» на: %', needle, sqlerrm, sql;
    end if;
    return;
  end;
  raise exception 'FAIL: прошло, а не должно: %', sql;
end $$;

create function pg_temp.ok(cond boolean, what text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL: %', what; end if;
end $$;

create function pg_temp.as_user(id text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', id, false)
$$;

\set adm 'a1000000-0000-0000-0000-000000000000'
\set t1 'b1000000-0000-0000-0000-000000000000'
\set s1 'c1000000-0000-0000-0000-000000000000'

insert into vault.secrets (name, secret) values ('allowed_emails', 'owner@x.ru,t1@x.ru,s1@x.ru');
insert into auth.users (id, email, raw_user_meta_data, last_sign_in_at) values
  (:'adm', 'owner@x.ru', pg_temp.meta('{"name":"Владелец"}'), now() - interval '1 day'),
  (:'t1', 't1@x.ru', pg_temp.meta('{"name":"Учитель"}'), now() - interval '5 days'),
  (:'s1', 's1@x.ru', pg_temp.meta('{"role":"student","name":"Ученица","birth_year":2000}'), null);
update public.profiles set role = 'admin' where user_id = :'adm';

-- Гость: обе функции закрыты.
set role anon;
select pg_temp.fails('select public.admin_polzovateli()', 'permission denied');
select pg_temp.fails('select public.touch_last_seen()', 'permission denied');
reset role;

-- Не администратор — отказ.
set role authenticated;
select pg_temp.as_user(:'t1');
select pg_temp.fails('select public.admin_polzovateli()', 'tolko_admin');
-- Колонку напрямую не поменять.
select pg_temp.fails($q$update public.profiles set last_seen_at = now() where user_id = auth.uid()$q$,
  'permission denied');

-- Ученица открыла сайт: отметка ставится, повтор раньше 10 минут — нет.
select pg_temp.as_user(:'s1');
select public.touch_last_seen();
reset role;
select pg_temp.ok((select last_seen_at is not null from public.profiles where user_id = :'s1'), 'отметка не поставлена');
select pg_temp.ok((select last_seen_at is null from public.profiles where user_id = :'t1'), 'отметка ушла чужому');
update public.profiles set last_seen_at = now() - interval '5 minutes' where user_id = :'s1';
set role authenticated;
select pg_temp.as_user(:'s1');
select public.touch_last_seen();
reset role;
select pg_temp.ok((select last_seen_at < now() - interval '4 minutes' from public.profiles where user_id = :'s1'),
  'отметка чаще раза в 10 минут');

-- Администратор видит всех; свежие сверху.
set role authenticated;
select pg_temp.as_user(:'adm');
select pg_temp.ok(jsonb_array_length(public.admin_polzovateli()) = 3, 'не все пользователи');
select pg_temp.ok(public.admin_polzovateli() -> 0 ->> 'email' = 's1@x.ru', 'свежий заход не первым');
select pg_temp.ok(public.admin_polzovateli() -> 2 ->> 'email' = 't1@x.ru', 'давний заход не последним');
select pg_temp.ok((public.admin_polzovateli() -> 1 ->> 'rol') = 'admin'
                  and (public.admin_polzovateli() -> 1 ->> 'posledniy_zahod') is not null,
  'заход по входу паролем не учтён');
select pg_temp.ok((public.admin_polzovateli() -> 0 ->> 'imya') = 'Ученица', 'нет имени');
reset role;

-- Никогда не заходил — даты нет, стоит в конце.
update auth.users set last_sign_in_at = null where id = :'t1';
set role authenticated;
select pg_temp.as_user(:'adm');
select pg_temp.ok(not (public.admin_polzovateli() -> 2 ? 'posledniy_zahod'), 'дата у незаходившего');
reset role;

\echo 'admin-polzovateli: OK'
