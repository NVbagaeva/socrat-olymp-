-- Проверка supabase/migrations/20261218120000_dz2_ustnyy_podhody.sql:
-- подходы устного счёта в ДЗ с примерами. База сама считает ответ по
-- выражению (сверка со всеми приёмами сайта — таблица ustnyy_primery,
-- её кладёт раннер из генераторов lib/ustnyySchet) и корни по Виету;
-- «верно» от браузера не принимается; done растёт на верные по счёту
-- базы; повтор подхода не удваивает; мусор и чужие — отказ; прямого
-- доступа к таблицам нет; старый dz2_ustnyy работает. Запись примера
-- для отчёта (tekst) — миграция 20261218125000_dz2_ustnyy_tekst.sql.
-- Запуск: node app/scripts/check-soglasiya-sql.mjs.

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
    if not exists (select 1 from unnest(string_to_array(needle, '|')) as part
                   where sqlerrm like '%' || part || '%') then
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
-- Пример подхода.
create function pg_temp.pr(priyom text, d text[], expr text, vvod text, extra jsonb default '{}')
returns jsonb language sql as $$
  select jsonb_build_object('priyom', priyom, 'd', to_jsonb(d), 'expr', expr, 'vvod', vvod, 'ms', 1500) || extra
$$;
create function pg_temp.podhod(id text, primery jsonb, rezhim text default 'seriya', sek int default 30)
returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'rezhim', rezhim, 'sek', sek, 'primery', primery)
$$;

/* ── 1. Вычисление: все приёмы сайта ────────────────────────────── */

do $$
declare c record; n int := 0; v text;
begin
  for c in select * from ustnyy_primery loop
    v := public.dz2_ustnyy_norm(public.dz2_ustnyy_vychislit(c.expr));
    if v is distinct from c.otvet then
      raise exception 'FAIL: % «%» — база %, сайт %', c.priyom, c.expr, v, c.otvet;
    end if;
    n := n + 1;
  end loop;
  perform pg_temp.ok(n > 1500, 'примеров приёмов меньше, чем ждали: ' || n);
  -- Пределы подхода не режут ни один пример сайта.
  perform pg_temp.ok(not exists (select 1 from ustnyy_primery where length(expr) > 120), 'выражение длиннее 120');
  perform pg_temp.ok(not exists (select 1 from ustnyy_primery
                                  where cardinality(d) > 8 or exists (select 1 from unnest(d) x
                                    where x !~ '^-?[0-9]{1,12}(\.[0-9]{1,8})?$')), 'данные приёма не проходят');
  perform pg_temp.ok(not exists (select 1 from ustnyy_primery p where length(p.v) > 40), 'вид записи длиннее 40');
  perform pg_temp.ok(not exists (select 1 from ustnyy_primery p where length(p.tekst) > 160), 'запись длиннее 160');
  perform pg_temp.ok((select count(distinct priyom) from ustnyy_primery) = 31, 'не все 31 приём в сверке');
  perform pg_temp.ok((select count(*) from ustnyy_primery where otvety is not null) > 50, 'нет уравнений с корнями');
end $$;

select pg_temp.ok(public.dz2_ustnyy_vychislit('-2^2') = -4, 'минус перед степенью');
select pg_temp.ok(public.dz2_ustnyy_vychislit('2^3^2') = 512, 'степень справа налево');
select pg_temp.ok(public.dz2_ustnyy_vychislit('7/2') = 3.5, 'деление с дробью');
select pg_temp.ok(public.dz2_ustnyy_vychislit('0.1+0.2') = 0.3, 'точные десятичные');
select pg_temp.ok(public.dz2_ustnyy_vychislit('sqrt(0.0729)') = 0.27, 'корень из дроби');
select pg_temp.ok(public.dz2_ustnyy_vychislit('(100-1)^2') = 9801, 'скобки');
select pg_temp.ok(public.dz2_ustnyy_vychislit('1/3') is null, 'бесконечная дробь вычислилась');
select pg_temp.ok(public.dz2_ustnyy_vychislit('sqrt(2)') is null, 'корень не из квадрата');
select pg_temp.ok(public.dz2_ustnyy_vychislit('2^41') is null, 'показатель больше 40');
select pg_temp.ok(public.dz2_ustnyy_vychislit('2^0.5') is null, 'дробный показатель');
select pg_temp.ok(public.dz2_ustnyy_vychislit('1/0') is null, 'деление на ноль');
select pg_temp.ok(public.dz2_ustnyy_vychislit('sq(4)') is null, 'обрывок sqrt');
select pg_temp.ok(public.dz2_ustnyy_vychislit('1;select 1') is null, 'посторонние знаки');
select pg_temp.ok(public.dz2_ustnyy_vychislit('(1+2') is null, 'незакрытая скобка');
select pg_temp.ok(public.dz2_ustnyy_vychislit('1 2') is null, 'два числа подряд');
select pg_temp.ok(public.dz2_ustnyy_vychislit(repeat('1+', 70) || '1') is null, 'слишком длинное');

/* ── 2. ДЗ с устным счётом ─────────────────────────────────────── */

\set t1 'b1000000-0000-0000-0000-000000000000'
\set t2 'b2000000-0000-0000-0000-000000000000'
\set s1 'c1000000-0000-0000-0000-000000000000'
\set s2 'c2000000-0000-0000-0000-000000000000'
\set s3 'c3000000-0000-0000-0000-000000000000'

insert into vault.secrets (name, secret) values ('allowed_emails', 't1@x.ru,t2@x.ru,s1@x.ru,s2@x.ru,s3@x.ru');
insert into auth.users (id, email, raw_user_meta_data) values
  (:'t1', 't1@x.ru', pg_temp.meta('{"name":"Учитель 1"}')),
  (:'t2', 't2@x.ru', pg_temp.meta('{"name":"Учитель 2"}')),
  (:'s1', 's1@x.ru', pg_temp.meta('{"role":"student","name":"Аня","birth_year":2000}')),
  (:'s2', 's2@x.ru', pg_temp.meta('{"role":"student","name":"Борис","birth_year":2000}')),
  (:'s3', 's3@x.ru', pg_temp.meta('{"role":"student","name":"Чужой","birth_year":2000}'));
insert into public.classes (tutor_id, name) values (:'t1', '11 «А»') returning id as class_a \gset
insert into public.classes (tutor_id, name) values (:'t2', 'Чужой') returning id as class_c \gset
insert into public.tutor_students (tutor_id, user_id) values (:'t1', :'s1'), (:'t1', :'s2'), (:'t2', :'s3');
insert into public.class_members (class_id, user_id) values (:'class_a', :'s1'), (:'class_a', :'s2'),
  (:'class_c', :'s3');
update public.kabinet_flags set value = 'true' where key in ('dz_novye', 'zhurnal');
select pg_temp.ok((select value from public.kabinet_flags where key = 'dz_ustnyy_podrobno_s') is not null,
  'нет даты начала подробностей');

set role authenticated;
select pg_temp.as_user(:'t1');
select public.dz2_save(jsonb_build_object(
  'title', 'Устный счёт',
  'targets', jsonb_build_array(jsonb_build_object('class_id', :'class_a')),
  'items', jsonb_build_array(
    jsonb_build_object('position', 1, 'kind', 'ustnyy', 'title', 'Квадраты и Виет',
                       'spec', jsonb_build_object('priyomy', jsonb_build_array('kvadraty-11-30', 'vieta-privedennoe'),
                                                  'uroven', 1, 'cel', 'verno', 'n', 5)),
    jsonb_build_object('position', 2, 'kind', 'ustnyy', 'title', 'Минута счёта',
                       'spec', jsonb_build_object('priyomy', jsonb_build_array('kvadraty-11-30'),
                                                  'uroven', 1, 'cel', 'vremya', 'minut', 1)))))
  as hw \gset
select public.dz2_publish(:'hw');
select id as it1 from public.homework2_items where homework_id = :'hw' and position = 1 \gset
select id as it2 from public.homework2_items where homework_id = :'hw' and position = 2 \gset

/* ── 3. Подход: верность считает база ──────────────────────────── */

select pg_temp.as_user(:'s1');
\set p1 'a1000000-0000-4000-8000-000000000001'
select public.dz2_ustnyy_podhod(:'it1', pg_temp.podhod(:'p1', jsonb_build_array(
  pg_temp.pr('kvadraty-11-30', '{12}', '12^2', '144'),
  -- Браузер «говорит», что верно и ответ 170, — не верим.
  pg_temp.pr('kvadraty-11-30', '{13}', '13^2', '170', '{"verno": true, "otvet": "170"}'),
  pg_temp.pr('vieta-privedennoe', '{1,-5,6}', '(5-sqrt(1))/2', '3;2',
             '{"otvety": ["2", "3"], "tekst": "x² − 5x + 6 = 0"}'),
  -- Корни не по Виету: «верно» не засчитать.
  pg_temp.pr('vieta-privedennoe', '{1,-5,6}', '(5-sqrt(1))/2', '1;6', '{"otvety": ["1", "6"]}'),
  pg_temp.pr('kvadraty-11-30', '{14}', 'мусор', '196'),
  pg_temp.pr('kvadraty-11-30', '{15}', '15^2', '225,0')))) as r1 \gset
select pg_temp.ok((:'r1'::jsonb ->> 'done')::int = 3, 'done — не верные по счёту базы: ' || :'r1');
select pg_temp.ok((:'r1'::jsonb ->> 'verno')::int = 3 and (:'r1'::jsonb ->> 'vsego')::int = 6, 'итог подхода');
-- Повтор того же подхода — ничего не прибавляет.
select pg_temp.ok((public.dz2_ustnyy_podhod(:'it1', pg_temp.podhod(:'p1', '[]')) ->> 'done')::int = 3,
  'повтор подхода прибавил');
-- Старый способ по-прежнему работает.
select pg_temp.ok((public.dz2_ustnyy(:'it1', 1, 10) ->> 'done')::int = 4, 'dz2_ustnyy сломался');

-- Прямого доступа к таблицам нет.
select pg_temp.fails('select * from public.homework2_ustnyy_podhody', 'permission denied');
select pg_temp.fails('select * from public.homework2_ustnyy_primery', 'permission denied');
select pg_temp.fails($q$insert into public.homework2_ustnyy_podhody (id, item_id, homework_id, user_id, rezhim, sek,
  vsego, verno, plus) values (gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), auth.uid(), 'seriya', 1, 1, 1, 1)$q$,
  'permission denied');
select pg_temp.fails('select public.dz2_ustnyy_vychislit(''1+1'')', 'permission denied');

reset role;
select pg_temp.ok((select array_agg(verno order by pos) from public.homework2_ustnyy_primery where podhod_id = :'p1')
                  = array[true, false, true, false, false, true], 'верность примеров');
select pg_temp.ok((select otvet from public.homework2_ustnyy_primery where podhod_id = :'p1' and pos = 2) = '169',
  'ответ взят у браузера');
select pg_temp.ok((select otvet is null from public.homework2_ustnyy_primery where podhod_id = :'p1' and pos = 5),
  'мусорное выражение вычислилось');
select pg_temp.ok((select otvety = array['2', '3'] from public.homework2_ustnyy_primery where podhod_id = :'p1' and pos = 3),
  'корни уравнения');
select pg_temp.ok((select tekst = 'x² − 5x + 6 = 0' from public.homework2_ustnyy_primery where podhod_id = :'p1' and pos = 3)
                  and (select tekst is null from public.homework2_ustnyy_primery where podhod_id = :'p1' and pos = 1),
  'запись примера для отчёта');
select pg_temp.ok((select vsego = 6 and verno = 3 and plus = 3 from public.homework2_ustnyy_podhody where id = :'p1'),
  'строка подхода');
set role authenticated;
select pg_temp.as_user(:'s1');

/* ── 4. Мусор и пределы ────────────────────────────────────────── */

select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a1000000-0000-4000-8000-000000000002',
    (select jsonb_agg(pg_temp.pr('kvadraty-11-30', '{12}', '12^2', '144')) from generate_series(1, 501)))),
  'bad_podhod');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a1000000-0000-4000-8000-000000000002',
    jsonb_build_array(pg_temp.pr('kvadraty-11-30', '{12}', '12^2', repeat('1', 41))))), 'bad_podhod');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a1000000-0000-4000-8000-000000000002',
    jsonb_build_array(pg_temp.pr('kvadraty-11-30', '{12}', '12^2', '144', jsonb_build_object('tekst', repeat('я', 161)))))), 'bad_podhod');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a1000000-0000-4000-8000-000000000002',
    jsonb_build_array(pg_temp.pr('na-11', '{12}', '12*11', '132')))), 'bad_podhod');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a1000000-0000-4000-8000-000000000002',
    jsonb_build_array(pg_temp.pr('kvadraty-11-30', '{abc}', '12^2', '144')))), 'bad_podhod');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a1000000-0000-4000-8000-000000000002',
    jsonb_build_array(pg_temp.pr('kvadraty-11-30', '{12}', repeat('1+', 61) || '1', '144')))), 'bad_podhod');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('не-uuid', '[]')), 'bad_podhod');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a1000000-0000-4000-8000-000000000002', '[]', 'seriya', 3601)), 'bad_podhod');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a1000000-0000-4000-8000-000000000002', '[]', 'kak-hochu')), 'bad_podhod');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a1000000-0000-4000-8000-000000000002',
    jsonb_build_array(pg_temp.pr('kvadraty-11-30', '{12}', '12^2', '144', '{"ms": 600001}')))), 'bad_podhod');
-- Ничего из отказанного не записалось.
reset role;
select pg_temp.ok((select count(*) from public.homework2_ustnyy_podhody) = 1, 'отказанный подход записался');
set role authenticated;

/* ── 5. Чужие ──────────────────────────────────────────────────── */

-- Другой ученик того же ДЗ не может выдать чужой подход за свой.
select pg_temp.as_user(:'s2');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1', pg_temp.podhod(:'p1', '[]')),
  'bad_podhod');
select pg_temp.as_user(:'s3');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a3000000-0000-4000-8000-000000000001', '[]')), 'not_your_task');
select pg_temp.as_user(:'t2');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a3000000-0000-4000-8000-000000000002', '[]')), 'not_your_task');
select pg_temp.as_user(:'t1');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a3000000-0000-4000-8000-000000000003', '[]')), 'not_your_task');
reset role;
set role anon;
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a3000000-0000-4000-8000-000000000004', '[]')), 'permission denied');
reset role;
set role authenticated;

/* ── 6. Цель «время» и сдача ───────────────────────────────────── */

select pg_temp.as_user(:'s1');
select pg_temp.ok((public.dz2_ustnyy_podhod(:'it2', pg_temp.podhod('a1000000-0000-4000-8000-000000000003',
  jsonb_build_array(pg_temp.pr('kvadraty-11-30', '{12}', '12^2', '1')), 'vremya', 70)) ->> 'completed')::boolean,
  'минута не засчитана');
select public.dz2_submit(:'hw');
select pg_temp.fails(format('select public.dz2_ustnyy_podhod(%L, %L)', :'it1',
  pg_temp.podhod('a1000000-0000-4000-8000-000000000004', '[]')), 'already_submitted');
-- Повтор подхода, отправленного до сдачи (очередь браузера), — без ошибки.
select pg_temp.ok((public.dz2_ustnyy_podhod(:'it1', pg_temp.podhod(:'p1', '[]')) ->> 'done')::int = 4,
  'повтор после сдачи');
reset role;

\echo 'dz2-ustnyy-podhody: ok'
