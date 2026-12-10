-- Проверка supabase/migrations/20261217120000_dz2_otchet.sql: подробный
-- отчёт по ДЗ. Подход устного счёта целиком — верность считает база
-- (таблица сверки ustnyy_dz_cases собрана из генераторов сайта), повтор
-- подхода не удваивает счёт, размеры подхода ограничены; карточки «знаю /
-- не знаю»; отчёт учителю и ученику после сдачи (контрольная — после
-- срока); чужой учитель и чужой ученик отчёт не получают; в таблицы
-- напрямую не прочесть и не записать.
-- Запуск: node app/scripts/check-soglasiya-sql.mjs (SUITE=dz2otchet).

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
create function pg_temp.n(sql text) returns bigint language plpgsql as $$
declare v bigint;
begin
  execute 'select count(*) from (' || sql || ') q' into v;
  return v;
end $$;
create function pg_temp.as_user(id text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', id, false)
$$;
-- Задача: позиция, ответ, ученик (для индивидуальных).
create function pg_temp.t(pos int, answer text, student text default null) returns jsonb language sql as $$
  select jsonb_build_object('position', pos, 'kind', '8.A', 'task_ref', '8.A|s' || pos || '|base',
    'question_html', '<p>Задача ' || pos || '</p>', 'answer', answer, 'level', 1, 'student_id', student,
    'razbor', jsonb_build_object('shagi', jsonb_build_array(
      jsonb_build_object('chto', 'Шаг 1', 'tex', 'a'), jsonb_build_object('chto', 'Шаг 2', 'tex', 'b'))))
$$;

\set t1 'b1000000-0000-0000-0000-000000000000'
\set t2 'b2000000-0000-0000-0000-000000000000'
\set s1 'c1000000-0000-0000-0000-000000000000'
\set s2 'c2000000-0000-0000-0000-000000000000'
\set s3 'c3000000-0000-0000-0000-000000000000'
\set kid 'c9000000-0000-0000-0000-000000000000'

insert into vault.secrets (name, secret) values ('allowed_emails', 't1@x.ru,t2@x.ru,s1@x.ru,s2@x.ru,s3@x.ru,kid@x.ru');
insert into auth.users (id, email, raw_user_meta_data) values
  (:'t1', 't1@x.ru', pg_temp.meta('{"name":"Учитель 1"}')),
  (:'t2', 't2@x.ru', pg_temp.meta('{"name":"Учитель 2"}')),
  (:'s1', 's1@x.ru', pg_temp.meta('{"role":"student","name":"Аня","birth_year":2000}')),
  (:'s2', 's2@x.ru', pg_temp.meta('{"role":"student","name":"Борис","birth_year":2000}')),
  (:'s3', 's3@x.ru', pg_temp.meta('{"role":"student","name":"Чужой","birth_year":2000}')),
  (:'kid', 'kid@x.ru', pg_temp.meta('{"role":"student","name":"Школьник","birth_year":2012,"parent_email":"m@x.ru"}'));
-- Ученик младше 18, зарегистрированный до снятия письма родителю
-- (миграция …_registraciya.sql): строка согласия родителя — как у старых аккаунтов.
insert into public.parent_consents (user_id, birth_year, parent_email) values (:'kid', 2012, 'm@x.ru');
insert into public.classes (tutor_id, name) values (:'t1', '11 «А»') returning id as class_a \gset
insert into public.classes (tutor_id, name) values (:'t1', '11 «Б»') returning id as class_b \gset
insert into public.classes (tutor_id, name) values (:'t2', 'Чужой') returning id as class_c \gset
insert into public.tutor_students (tutor_id, user_id) values (:'t1', :'s1'), (:'t1', :'s2'), (:'t2', :'s3');
insert into public.class_members (class_id, user_id) values (:'class_a', :'s1'), (:'class_b', :'s2'), (:'class_c', :'s3');


/* ── 0. Вычисление выражений — против генераторов сайта ────────── */

select pg_temp.ok((select count(*) from ustnyy_dz_cases) > 1000, 'таблица сверки пустая');
do $$
declare c record; v text;
begin
  for c in select * from ustnyy_dz_cases loop
    v := public.dz2_ustnyy_otvet(c.priyom, c.d, c.v, c.expr);
    if v is distinct from c.otvet then
      raise exception 'FAIL: % % %: база %, сайт %', c.priyom, c.d, c.expr, v, c.otvet;
    end if;
    if not public.dz2_ustnyy_verno(v, c.vvod) then
      raise exception 'FAIL: % %: ответ сайта «%» не принят', c.priyom, c.expr, c.vvod;
    end if;
  end loop;
end $$;
select pg_temp.ok(public.dz2_ustnyy_vychislit('-3^2') = -9, '−3^2');
select pg_temp.ok(public.dz2_ustnyy_vychislit('2^3^2') = 512, '^ правый');
select pg_temp.ok(public.dz2_ustnyy_vychislit('100-10-1') = 89, '− левый');
select pg_temp.ok(public.dz2_ustnyy_vychislit('360/10+18') = 54, 'деление');
select pg_temp.ok(public.dz2_ustnyy_vychislit('sqrt(729)*(1+1)') = 54, 'корень');
select pg_temp.ok(public.dz2_ustnyy_vychislit('0.1+0.2') = 0.3, 'точная дробь');
select pg_temp.ok(public.dz2_ustnyy_vychislit('1/3') is null, 'бесконечная дробь');
select pg_temp.ok(public.dz2_ustnyy_vychislit('sqrt(2)') is null, 'корень не из квадрата');
select pg_temp.ok(public.dz2_ustnyy_vychislit('2^0.5') is null, 'дробный показатель');
select pg_temp.ok(public.dz2_ustnyy_vychislit('2+') is null, 'обрыв');
select pg_temp.ok(public.dz2_ustnyy_vychislit('(2+3') is null, 'скобка');
select pg_temp.ok(public.dz2_ustnyy_vychislit('2 3') is null, 'два числа подряд');
select pg_temp.ok(public.dz2_ustnyy_vychislit('pg_sleep(1)') is null, 'буквы');
select pg_temp.ok(public.dz2_ustnyy_vychislit('1/0') is null, 'деление на ноль');
select pg_temp.ok(public.dz2_ustnyy_verno('-3;2', '2;-3'), 'корни в любом порядке');
select pg_temp.ok(not public.dz2_ustnyy_verno('-3;2', '2;3'), 'неверный корень принят');
select pg_temp.ok(public.dz2_ustnyy_verno('0.25', '0,250'), 'запись ответа');

/* ── 1. ДЗ классу А: устный счёт, карточки, опорные, теория ────── */

update public.kabinet_flags set value = 'true' where key in ('dz_novye', 'zhurnal');
set role authenticated;
select pg_temp.as_user(:'t1');
select public.dz2_save(jsonb_build_object(
  'title', 'ДЗ с отчётом', 'attempts_limit', 3,
  'targets', jsonb_build_array(jsonb_build_object('class_id', :'class_a')),
  'items', jsonb_build_array(
    jsonb_build_object('position', 1, 'kind', 'ustnyy', 'title', 'Квадраты',
                       'spec', jsonb_build_object('priyomy', jsonb_build_array('kvadraty-11-30', 'vieta-privedennoe'),
                                                  'uroven', 2, 'cel', 'verno', 'n', 5)),
    jsonb_build_object('position', 2, 'kind', 'kartochki', 'task_no', 5, 'title', 'Карточки №5',
                       'spec', jsonb_build_object('kartochek', 2)),
    jsonb_build_object('position', 3, 'kind', 'opornye', 'task_no', 8, 'title', 'Опорные',
                       'tasks', jsonb_build_array(pg_temp.t(1, '0.5'), pg_temp.t(2, '-3'))),
    jsonb_build_object('position', 4, 'kind', 'teoriya', 'task_no', 8, 'title', 'Глава'))))
  as hw \gset
select public.dz2_publish(:'hw');
-- Контрольная классу А со сроком завтра.
select public.dz2_save(jsonb_build_object(
  'title', 'Контрольная', 'kontrol', true, 'due_at', now() + interval '1 day',
  'targets', jsonb_build_array(jsonb_build_object('class_id', :'class_a')),
  'items', jsonb_build_array(
    jsonb_build_object('position', 1, 'kind', 'opornye', 'task_no', 8, 'title', 'Опорные',
                       'tasks', jsonb_build_array(pg_temp.t(1, '7'))))))
  as kr \gset
select public.dz2_publish(:'kr');
reset role;
select id as us_item from public.homework2_items where homework_id = :'hw' and position = 1 \gset
select id as ka_item from public.homework2_items where homework_id = :'hw' and position = 2 \gset
select id as op1 from public.homework2_tasks t where t.homework_id = :'hw' and t.position = 1 \gset
select id as kr1 from public.homework2_tasks t where t.homework_id = :'kr' \gset
set role authenticated;

/* ── 2. Подход устного счёта ───────────────────────────────────── */

select pg_temp.as_user(:'s1');
-- Подход: 3 примера, клиент «считает» все верными, но 13² он ответил 170.
select (public.dz2_ustnyy_podhod(:'us_item', jsonb_build_object(
  'id', 'a1000000-0000-4000-8000-000000000001', 'rezhim', 'seriya', 'sek', 40, 'verno', 3,
  'primery', jsonb_build_array(
    jsonb_build_object('priyom', 'kvadraty-11-30', 'd', jsonb_build_array('12'), 'expr', '12^2', 'vvod', '144', 'ms', 3000),
    jsonb_build_object('priyom', 'kvadraty-11-30', 'd', jsonb_build_array('13'), 'expr', '13^2', 'vvod', '170', 'ms', 5000),
    jsonb_build_object('priyom', 'vieta-privedennoe', 'd', jsonb_build_array('1', '1', '-6'),
                       'expr', '(-1+sqrt(25))/2', 'vvod', '2;-3', 'ms', 9000)))) ->> 'done')::int as done1 \gset
select pg_temp.ok(:done1 = 2, 'верные считает база: ждали 2, получили ' || :done1);
-- Повтор того же подхода (сбой сети) — не удваивается.
select pg_temp.ok((public.dz2_ustnyy_podhod(:'us_item', jsonb_build_object(
  'id', 'a1000000-0000-4000-8000-000000000001', 'rezhim', 'seriya', 'sek', 40,
  'primery', jsonb_build_array(
    jsonb_build_object('priyom', 'kvadraty-11-30', 'd', jsonb_build_array('12'), 'expr', '12^2', 'vvod', '144', 'ms', 1))))
  ->> 'done')::int = 2, 'повтор подхода удвоил счёт');
-- Плохие подходы.
select pg_temp.fails(format($q$select public.dz2_ustnyy_podhod(%L, jsonb_build_object('id', gen_random_uuid(),
  'rezhim', 'seriya', 'sek', 1, 'primery', (select jsonb_agg(jsonb_build_object('priyom', 'kvadraty-11-30',
  'd', jsonb_build_array('12'), 'expr', '12^2', 'vvod', '144', 'ms', 1)) from generate_series(1, 501))))$q$, :'us_item'),
  'bad_podhod');
select pg_temp.fails(format($q$select public.dz2_ustnyy_podhod(%L, jsonb_build_object('id', gen_random_uuid(),
  'rezhim', 'seriya', 'sek', 1, 'primery', jsonb_build_array(jsonb_build_object('priyom', 'na-11',
  'd', jsonb_build_array('12'), 'expr', '12*11', 'vvod', '132', 'ms', 1))))$q$, :'us_item'), 'bad_podhod');
select pg_temp.fails(format($q$select public.dz2_ustnyy_podhod(%L, jsonb_build_object('id', gen_random_uuid(),
  'rezhim', 'seriya', 'sek', 1, 'primery', jsonb_build_array(jsonb_build_object('priyom', 'kvadraty-11-30',
  'd', jsonb_build_array('12'), 'expr', repeat('1+', 60) || '1', 'vvod', '61', 'ms', 1))))$q$, :'us_item'), 'bad_podhod');
select pg_temp.fails(format($q$select public.dz2_ustnyy_podhod(%L, jsonb_build_object('id', gen_random_uuid(),
  'rezhim', 'seriya', 'sek', 1, 'primery', jsonb_build_array(jsonb_build_object('priyom', 'kvadraty-11-30',
  'd', jsonb_build_array('12'), 'expr', 'select 1', 'vvod', '1', 'ms', 1))))$q$, :'us_item'), 'bad_podhod');
select pg_temp.fails(format($q$select public.dz2_ustnyy_podhod(%L, jsonb_build_object('id', gen_random_uuid(),
  'rezhim', 'seriya', 'sek', 1, 'primery', jsonb_build_array(jsonb_build_object('priyom', 'kvadraty-11-30',
  'd', jsonb_build_array('12'), 'expr', '12^2', 'vvod', repeat('1', 41), 'ms', 1))))$q$, :'us_item'), 'bad_podhod');
select pg_temp.fails(format($q$select public.dz2_ustnyy_podhod(%L, '{"id":"x"}')$q$, :'us_item'), 'bad_podhod');
-- Чужой подход с тем же id не перезаписать.
select pg_temp.as_user(:'s3');
select pg_temp.fails(format($q$select public.dz2_ustnyy_podhod(%L, jsonb_build_object(
  'id', 'a1000000-0000-4000-8000-000000000001', 'rezhim', 'seriya', 'sek', 1, 'primery', '[]'::jsonb))$q$, :'us_item'),
  'not_your_task');
-- Ещё подход s1: цель 5 верных выполнена (2 + 3).
select pg_temp.as_user(:'s1');
select pg_temp.ok((public.dz2_ustnyy_podhod(:'us_item', jsonb_build_object(
  'id', 'a1000000-0000-4000-8000-000000000002', 'rezhim', 'seriya', 'sek', 20,
  'primery', (select jsonb_agg(jsonb_build_object('priyom', 'kvadraty-11-30', 'd', jsonb_build_array(n::text),
                               'expr', n || '^2', 'vvod', (n * n)::text, 'ms', 2000)) from generate_series(14, 16) n)))
  ->> 'completed')::boolean, 'цель 5 верных не выполнена');

/* ── 3. Карточки ───────────────────────────────────────────────── */

select pg_temp.ok((public.dz2_kartochka(:'ka_item', '5-a', false) ->> 'done')::int = 1, 'карточка 1');
select pg_temp.ok((public.dz2_kartochka(:'ka_item', '5-a', true) ->> 'done')::int = 1, 'та же карточка — снова');
select pg_temp.ok((public.dz2_kartochka(:'ka_item', '5-b', true) ->> 'completed')::boolean, 'карточки 2 из 2');
select pg_temp.fails(format($q$select public.dz2_kartochka(%L, 'x y', true)$q$, :'ka_item'), 'bad_card');
select pg_temp.fails(format($q$select public.dz2_kartochka(%L, 'a', true)$q$, :'us_item'), 'not_your_task');

/* ── 4. Опорные: попытки ───────────────────────────────────────── */

select public.dz2_check(:'op1', 'abc');
select public.dz2_check(:'op1', '1');
select public.dz2_check(:'op1', '0,5');

/* ── 5. Права на отчёт ─────────────────────────────────────────── */

-- Ученик до сдачи — нет; в таблицы напрямую — нет.
select pg_temp.fails(format('select public.dz2_otchet(%L)', :'hw'), 'not_submitted');
select pg_temp.fails('select * from public.homework2_ustnyy_podhody', 'permission denied');
select pg_temp.fails('select * from public.homework2_ustnyy_primery', 'permission denied');
select pg_temp.fails('select * from public.homework2_kartochki', 'permission denied');
select pg_temp.fails($q$insert into public.homework2_kartochki (item_id, user_id, homework_id, card_id, znayu)
  values (gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 'x', true)$q$, 'permission denied');
select pg_temp.fails($q$select public.dz2_ustnyy_vychislit('1+1')$q$, 'permission denied');

-- Учитель-владелец видит всё.
select pg_temp.as_user(:'t1');
select public.dz2_otchet(:'hw', :'s1') as ot \gset
select pg_temp.ok(:'ot'::jsonb ->> 'rol' = 'uchitel', 'роль учителя');
select pg_temp.ok((:'ot'::jsonb -> 'items' -> 0 -> 'ustnyy' -> 'podhody' -> 1 ->> 'verno')::int = 2
                  and (:'ot'::jsonb -> 'items' -> 0 -> 'ustnyy' -> 'podhody' -> 1 ->> 'vsego')::int = 3,
                  'подход 1: 2 из 3');
select pg_temp.ok(:'ot'::jsonb -> 'items' -> 0 -> 'ustnyy' -> 'priyomy' -> 0 ->> 'priyom' = 'kvadraty-11-30'
                  and (:'ot'::jsonb -> 'items' -> 0 -> 'ustnyy' -> 'priyomy' -> 0 ->> 'oshibok')::int = 1,
                  'сводка по приёмам: ошибка у квадратов');
select pg_temp.ok((:'ot'::jsonb -> 'items' -> 0 -> 'ustnyy' ->> 'bez_podrobnostey')::int = 0, 'без подробностей');
select pg_temp.ok(jsonb_array_length(:'ot'::jsonb -> 'items' -> 1 -> 'kartochki') = 2
                  and (:'ot'::jsonb -> 'items' -> 1 -> 'kartochki' -> 0 ->> 'oshibok')::int = 1, 'карточки в отчёте');
select pg_temp.ok(jsonb_array_length(:'ot'::jsonb -> 'items' -> 2 -> 'tasks' -> 0 -> 'answers') = 3
                  and :'ot'::jsonb -> 'items' -> 2 -> 'tasks' -> 0 ->> 'answer_key' = '0.5', 'все попытки и ключ');
select (public.dz2_otchet(:'hw', :'s1') -> 'items' -> 0 -> 'ustnyy' -> 'podhody' -> 1 ->> 'id') as ph1 \gset
select public.dz2_ustnyy_primery(:'ph1') as pr \gset
select pg_temp.ok(jsonb_array_length(:'pr'::jsonb) = 3 and :'pr'::jsonb -> 1 ->> 'otvet' = '169'
                  and not (:'pr'::jsonb -> 1 ->> 'verno')::boolean and :'pr'::jsonb -> 2 ->> 'otvet' = '-3;2',
                  'примеры подхода');

-- Чужой учитель и чужой ученик — нет.
select pg_temp.as_user(:'t2');
select pg_temp.fails(format('select public.dz2_otchet(%L, %L)', :'hw', :'s1'), 'forbidden');
select pg_temp.fails(format('select public.dz2_ustnyy_primery(%L)', :'ph1'), 'forbidden');
select pg_temp.as_user(:'s3');
select pg_temp.fails(format('select public.dz2_otchet(%L, %L)', :'hw', :'s1'), 'forbidden');
select pg_temp.fails(format('select public.dz2_otchet(%L)', :'hw'), 'forbidden');
select pg_temp.fails(format('select public.dz2_ustnyy_primery(%L)', :'ph1'), 'forbidden');
-- Одноклассник s2 тоже получатель ДЗ, но чужой отчёт — нет.
select pg_temp.as_user(:'s2');
select pg_temp.fails(format('select public.dz2_otchet(%L, %L)', :'hw', :'s1'), 'forbidden');
select pg_temp.fails(format('select public.dz2_ustnyy_primery(%L)', :'ph1'), 'forbidden');
-- Учитель не получателя — нет.
select pg_temp.as_user(:'t1');
select pg_temp.fails(format('select public.dz2_otchet(%L, %L)', :'hw', :'s3'), 'forbidden');

-- Ученик после сдачи — своё; ключ — по настройке (instant: только у закрытых задач).
select pg_temp.as_user(:'s1');
select public.dz2_submit(:'hw');
select public.dz2_otchet(:'hw') as ot \gset
select pg_temp.ok(:'ot'::jsonb ->> 'rol' = 'uchenik', 'роль ученика');
select pg_temp.ok(:'ot'::jsonb -> 'items' -> 2 -> 'tasks' -> 0 ->> 'answer_key' = '0.5', 'ключ решённой задачи');
select pg_temp.ok(:'ot'::jsonb -> 'items' -> 2 -> 'tasks' -> 1 -> 'answer_key' is null, 'ключ нерешённой задачи ушёл ученику');
select pg_temp.ok(jsonb_array_length(public.dz2_ustnyy_primery(:'ph1')) = 3, 'ученик не видит свои примеры');
-- Запрет решать после сдачи распространяется и на подходы.
select pg_temp.fails(format($q$select public.dz2_ustnyy_podhod(%L, jsonb_build_object('id', gen_random_uuid(),
  'rezhim', 'seriya', 'sek', 1, 'primery', '[]'::jsonb))$q$, :'us_item'), 'already_submitted');

-- Контрольная: после сдачи, но до срока — нет; после срока — да.
select public.dz2_check(:'kr1', '7');
select public.dz2_submit(:'kr');
select pg_temp.fails(format('select public.dz2_otchet(%L)', :'kr'), 'kontrol_due');
reset role;
update public.homework2 set due_at = now() - interval '1 minute' where id = :'kr';
set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.ok(public.dz2_otchet(:'kr') ->> 'rol' = 'uchenik', 'контрольная после срока');

reset role;
select pg_temp.ok(not has_table_privilege('authenticated', 'public.homework2_ustnyy_primery', 'select'),
  'прямое чтение примеров');
\echo 'Отчёт по ДЗ: все проверки прошли.'
