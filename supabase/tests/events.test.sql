-- Проверка supabase/migrations/20261202120000_events.sql
-- (docs/voronka-analitika.md): события пишутся гостю и вошедшему, чужие
-- события и таблицы закрыты, серверные события подделать нельзя,
-- посетитель склеивается с аккаунтом, источник доезжает до оплаты,
-- отчёт воронки — только администратору.
-- Запуск: node app/scripts/check-soglasiya-sql.mjs (своя временная база).

\set ON_ERROR_STOP on
set client_min_messages = notice;

insert into public.legal_editions (version) values ('2026-11-11');

create function pg_temp.meta(extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object('role', 'tutor', 'name', 'Тест', 'documents_version', '2026-11-11',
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

\set t1 'b1000000-0000-0000-0000-000000000000'
\set t2 'b2000000-0000-0000-0000-000000000000'
\set adm 'b9000000-0000-0000-0000-000000000000'
\set a1 'aaaaaaaaaaaaaaaaaaaa'
\set a2 'bbbbbbbbbbbbbbbbbbbb'
\set a9 'zzzzzzzzzzzzzzzzzzzz'

insert into vault.secrets (name, secret) values ('allowed_emails', '*');

/* ── 1. Гость: события пишутся, лишнее отбрасывается ───────────── */

set role anon;
select set_config('request.headers', '{"x-forwarded-for": "10.0.0.1, 203.0.113.77"}', false);
select public.track('page_view', :'a1', '{}', '{"source":"telegram","medium":"channel","campaign":"2026-12-15-start","content":"knopka"}',
                    'threads.net/', 'mobile', '/');
select public.track('generator_open', :'a1', '{"nomer":"7"}', '{"source":"telegram"}', null, 'mobile', '/zadaniya/x/generator/');
select public.track('paywall_shown', :'a1', '{"nomer":"7","vid":"generator"}', '{"source":"telegram"}', null, 'mobile', null);
-- Серверные и неизвестные события с сайта не принимаются.
select public.track('payment_success', :'a1', '{"summa":3490}');
select public.track('signup_done', :'a1');
select public.track('checkout_start', :'a1');
select public.track('chto_ugodno', :'a1');
-- Плохой anon_id, огромные props, чужое устройство.
select public.track('page_view', 'короткий');
select public.track('page_view', null);
select public.track('page_view', :'a2', jsonb_build_object('x', repeat('я', 2000)), '{}', repeat('r', 500), 'holodilnik', repeat('u', 500));
-- Таблицы напрямую закрыты.
select pg_temp.fails('select count(*) from public.events', 'permission denied');
select pg_temp.fails($q$insert into public.events (event, anon_id) values ('payment_success', 'aaaaaaaaaaaaaaaaaaaa')$q$, 'permission denied');
select pg_temp.fails('select count(*) from public.user_sources', 'permission denied');
select pg_temp.fails('select count(*) from public.events_identity', 'permission denied');
select pg_temp.fails('select public.events_server(null, ''payment_success'')', 'permission denied');
select pg_temp.fails('select public.admin_voronka(current_date, current_date)', 'permission denied');
reset role;

select pg_temp.ok((select count(*) from public.events) = 4, 'гость: записано не 4 события');
select pg_temp.ok((select count(*) from public.events where event not in ('page_view', 'generator_open', 'paywall_shown')) = 0,
  'серверное событие принято с сайта');
select pg_temp.ok((select host(ip) from public.events where anon_id = :'a1' limit 1) = '203.0.113.0',
  'IP не усечён до подсети');
select pg_temp.ok((select utm_campaign = '2026-12-15-start' and utm_content = 'knopka' and device = 'mobile'
                     from public.events where anon_id = :'a1' and event = 'page_view'), 'UTM и устройство');
select pg_temp.ok((select props = '{}'::jsonb and length(referrer) = 200 and length(url) = 200 and device is null
                     from public.events where anon_id = :'a2'), 'лишнее не обрезано');

/* ── 2. Регистрация: источник к аккаунту, посетитель склеен ────── */

insert into auth.users (id, email, raw_user_meta_data) values
  (:'t1', 't1@x.ru', pg_temp.meta(jsonb_build_object('name', 'Учитель 1', 'istochnik',
     jsonb_build_object('anon_id', :'a1', 'source', 'telegram', 'medium', 'channel',
                        'campaign', '2026-12-15-start', 'content', 'knopka', 'referrer', 'threads.net/')))),
  -- Без источника и с мусором в нём — регистрация всё равно проходит.
  (:'t2', 't2@x.ru', pg_temp.meta('{"name":"Учитель 2","istochnik":"мусор"}')),
  (:'adm', 'adm@x.ru', pg_temp.meta('{"name":"Админ"}'));

select pg_temp.ok((select count(*) from public.profiles) = 3, 'профили не созданы');
select pg_temp.ok((select utm_source = 'telegram' and utm_campaign = '2026-12-15-start' and anon_id = :'a1'
                     from public.user_sources where user_id = :'t1'), 'источник не записан к аккаунту');
select pg_temp.ok((select utm_source is null from public.user_sources where user_id = :'t2'), 'мусор в источнике');
select pg_temp.ok((select user_id = :'t1' from public.events_identity where anon_id = :'a1'), 'посетитель не связан');
select pg_temp.ok((select count(*) from public.events where event = 'signup_done') = 3, 'signup_done');
select pg_temp.ok((select utm_source = 'telegram' and props ->> 'role' = 'tutor'
                     from public.events where event = 'signup_done' and user_id = :'t1'), 'signup_done без источника');

/* ── 3. Вошедший: событие с аккаунтом, второй посетитель склеен ── */

set role authenticated;
select pg_temp.as_user(:'t2');
select public.track('login', :'a2', '{}', '{"source":"email","campaign":"3"}', null, 'desktop', '/voyti/');
select pg_temp.fails('select count(*) from public.events', 'permission denied');
select pg_temp.fails('select public.admin_voronka(current_date, current_date)', 'tolko_admin');
reset role;
select pg_temp.ok((select user_id = :'t2' from public.events where event = 'login'), 'login без аккаунта');
select pg_temp.ok((select user_id = :'t2' from public.events_identity where anon_id = :'a2'), 'второй посетитель не связан');

/* ── 4. Счёт и оплата: события пишет база, источник доезжает ───── */

set role authenticated;
select pg_temp.as_user(:'t1');
select public.oplata_sozdat('ege') as p1 \gset
select pg_temp.as_user(:'t2');
select public.oplata_sozdat('d30') as p2 \gset
reset role;
select pg_temp.ok((select count(*) from public.events where event = 'checkout_start') = 2, 'checkout_start');
select pg_temp.ok((select count(*) from public.events where event = 'payment_success') = 0, 'оплата до уведомления');

set role service_role;
select public.oplata_provesti((:'p1'::jsonb ->> 'inv')::bigint, (:'p1'::jsonb ->> 'summa')::numeric);
-- Повтор уведомления второго события не даёт.
select public.oplata_provesti((:'p1'::jsonb ->> 'inv')::bigint, (:'p1'::jsonb ->> 'summa')::numeric);
select public.oplata_provesti((:'p2'::jsonb ->> 'inv')::bigint, (:'p2'::jsonb ->> 'summa')::numeric);
reset role;
select pg_temp.ok((select count(*) from public.events where event = 'payment_success') = 2, 'payment_success');
select pg_temp.ok((select utm_source = 'telegram' and utm_campaign = '2026-12-15-start' and anon_id = :'a1'
                          and (props ->> 'summa')::numeric = (:'p1'::jsonb ->> 'summa')::numeric
                     from public.events where event = 'payment_success' and user_id = :'t1'),
  'метка Telegram не доехала до оплаты');
-- Аккаунт без источника при регистрации: метка из его первого события.
select pg_temp.ok((select utm_source = 'email' and anon_id = :'a2'
                     from public.events where event = 'payment_success' and user_id = :'t2'),
  'источник из событий посетителя');

/* ── 5. ДЗ выдано ──────────────────────────────────────────────── */

insert into public.homework2 (tutor_id, title) values (:'t1', 'Черновик');
select pg_temp.ok((select count(*) from public.events where event = 'homework_assigned') = 0, 'черновик — не выдача');
update public.homework2 set status = 'published', published_at = now() where tutor_id = :'t1';
update public.homework2 set status = 'closed', closed_at = now() where tutor_id = :'t1';
select pg_temp.ok((select count(*) from public.events where event = 'homework_assigned' and user_id = :'t1') = 1,
  'homework_assigned');

/* ── 6. Отчёт: только администратор, свои события не считаются ─── */

update public.profiles set role = 'admin' where user_id = :'adm';
set role authenticated;
select pg_temp.as_user(:'adm');
select public.track('page_view', :'a9', '{}', '{"source":"telegram"}', null, 'desktop', '/');
select public.track('paywall_shown', :'a9', '{"nomer":"7"}', '{}', null, 'desktop', null);
select public.admin_voronka(public.segodnya_msk(), public.segodnya_msk()) as v \gset
select pg_temp.fails('select public.admin_voronka(current_date, current_date - 1)', 'period_ne_tot');
reset role;

select pg_temp.ok((:'v'::jsonb #>> '{shagi,page_view,lyudi}')::int = 2, 'визиты: люди');
select pg_temp.ok((:'v'::jsonb #>> '{shagi,signup_done,lyudi}')::int = 2, 'регистрации: администратор посчитан');
select pg_temp.ok((:'v'::jsonb #>> '{shagi,payment_success,lyudi}')::int = 2, 'оплаты: люди');
select pg_temp.ok((:'v'::jsonb ->> 'oplat')::int = 2, 'оплат');
select pg_temp.ok((:'v'::jsonb ->> 'summa')::numeric
                  = (:'p1'::jsonb ->> 'summa')::numeric + (:'p2'::jsonb ->> 'summa')::numeric, 'сумма оплат');
-- Гость a1 и аккаунт t1 — один человек: в Telegram один визит и одна оплата.
select pg_temp.ok((select (u -> 'shagi' ->> 'page_view')::int = 1 and (u -> 'shagi' ->> 'payment_success')::int = 1
                          and (u ->> 'oplat')::int = 1
                     from jsonb_array_elements(:'v'::jsonb -> 'utm') u where u ->> 'utm_source' = 'telegram'),
  'разбивка по utm_source');
select pg_temp.ok((select (n ->> 'pokazov')::int = 1 and (n ->> 'otkryli')::int = 1
                     from jsonb_array_elements(:'v'::jsonb -> 'nomera') n where n ->> 'nomer' = '7'),
  'разбивка по номеру задания');

/* ── 6а. Этап 1: первый результат и продление ─────────────────── */

-- Гость a1 (он же t1) собрал лист вчера и сегодня: первый результат —
-- вчера, в сегодняшний период не попадает. Гость a2 (t2) решил задачу
-- сегодня впервые. Новый гость — тоже сегодня.
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select public.track('generation_done', :'a1', '{"nomer":"variant","probnaya":true}', '{"source":"telegram"}', null, 'mobile', '/variant/');
select public.track('task_solved', :'a2', '{"nomer":"1","mesto":"trenazher"}', '{"source":"email"}', null, 'mobile', '/');
select public.track('task_solved', 'dddddddddddddddddddd', '{"nomer":"1"}', '{"source":"threads"}', null, 'mobile', '/');
select public.track('generation_done', 'dddddddddddddddddddd', '{"nomer":"variant"}', '{"source":"threads"}', null, 'mobile', '/');
reset role;
select pg_temp.ok((select count(*) from public.events where event in ('generation_done', 'task_solved')) = 4,
  'generation_done и task_solved с сайта');
update public.events set ts = now() - interval '1 day'
 where event = 'generation_done' and anon_id = :'a1';
set role anon;
select public.track('generation_done', :'a1', '{"nomer":"variant"}', '{"source":"telegram"}', null, 'mobile', '/variant/');
reset role;

-- Вторая оплата t1 — продление.
set role authenticated;
select pg_temp.as_user(:'t1');
select public.oplata_sozdat('d30') as p3 \gset
reset role;
set role service_role;
select public.oplata_provesti((:'p3'::jsonb ->> 'inv')::bigint, (:'p3'::jsonb ->> 'summa')::numeric);
reset role;
select pg_temp.ok((select count(*) from public.events where event = 'renewal' and user_id = :'t1') = 1, 'renewal');
select pg_temp.ok((select count(*) from public.events where event = 'payment_success'
                     and (props ->> 'prodlenie')::boolean) = 1, 'prodlenie у второй оплаты');
select pg_temp.ok((select count(*) from public.events where event = 'payment_success'
                     and not (props ->> 'prodlenie')::boolean) = 2, 'первые оплаты не продление');
-- С сайта продление не подделать.
set role anon;
select public.track('renewal', :'a1');
reset role;
select pg_temp.ok((select count(*) from public.events where event = 'renewal') = 1, 'renewal с сайта');

set role authenticated;
select pg_temp.as_user(:'adm');
select public.admin_voronka(public.segodnya_msk(), public.segodnya_msk()) as v2 \gset
select public.admin_voronka(public.segodnya_msk() - 1, public.segodnya_msk()) as v3 \gset
reset role;
select pg_temp.ok((:'v2'::jsonb #>> '{shagi,pervyy_rezultat,lyudi}')::int = 2, 'первый результат за сегодня: ' || (:'v2'::jsonb ->> 'shagi'));
select pg_temp.ok((:'v3'::jsonb #>> '{shagi,pervyy_rezultat,lyudi}')::int = 3, 'первый результат за два дня');
select pg_temp.ok((:'v2'::jsonb #>> '{shagi,renewal,lyudi}')::int = 1, 'продления: люди');
select pg_temp.ok((:'v2'::jsonb ->> 'prodleniy')::int = 1, 'продлений');
select pg_temp.ok((select (u -> 'shagi' ->> 'pervyy_rezultat')::int = 1
                     from jsonb_array_elements(:'v2'::jsonb -> 'utm') u where u ->> 'utm_source' = 'threads'),
  'первый результат по источнику');
select pg_temp.ok((select (u -> 'shagi' ->> 'pervyy_rezultat') is null
                     from jsonb_array_elements(:'v2'::jsonb -> 'utm') u where u ->> 'utm_source' = 'telegram'),
  'повторный результат не первый');

/* ── 7. Защита от накрутки ─────────────────────────────────────── */

set role anon;
select public.track('page_view', 'cccccccccccccccccccc', '{}', '{}', null, null, '/') from generate_series(1, 320);
reset role;
select pg_temp.ok((select count(*) from public.events where anon_id = 'cccccccccccccccccccc') = 300,
  'предел событий посетителя');

-- Удалили аккаунт — события остаются без него, источник и связь уходят.
delete from auth.users where id = :'t2';
select pg_temp.ok((select count(*) from public.events where event = 'payment_success' and user_id is null) = 1,
  'события удалённого аккаунта');
select pg_temp.ok((select count(*) from public.user_sources where user_id = :'t2') = 0, 'источник удалённого');

do $$ begin raise notice 'events.test.sql: все проверки прошли'; end $$;
