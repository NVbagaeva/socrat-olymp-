-- Проверка supabase/migrations/20261218140000_dz2_otchet.sql: отчёт
-- «Посмотреть подробнее». Свой учитель видит всё по своему получателю;
-- ученик — только своё и только после сдачи (контрольная — после срока);
-- чужой учитель, другой ученик той же ДЗ, чужой ученик и аноним — нет.
-- Ключ ученику — по правилу ДЗ «когда показывать решения».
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

\set t1 'b1000000-0000-0000-0000-000000000000'
create function pg_temp.t(pos int, answer text) returns jsonb language sql as $$
  select jsonb_build_object('position', pos, 'kind', '8.A', 'task_ref', '8.A|s' || pos || '|base',
    'question_html', '<p>Задача ' || pos || '</p>', 'answer', answer, 'level', 1)
$$;
create function pg_temp.pr(d text[], expr text, vvod text) returns jsonb language sql as $$
  select jsonb_build_object('priyom', 'kvadraty-11-30', 'd', to_jsonb(d), 'expr', expr, 'vvod', vvod, 'ms', 1500)
$$;

\set t1 'b1000000-0000-0000-0000-000000000000'
\set t2 'b2000000-0000-0000-0000-000000000000'
\set s1 'c1000000-0000-0000-0000-000000000000'
\set s2 'c2000000-0000-0000-0000-000000000000'
\set s3 'c3000000-0000-0000-0000-000000000000'
\set p1 'a1000000-0000-4000-8000-000000000001'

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
update public.tutor_students set alias = 'Аня (вечер)' where tutor_id = :'t1' and user_id = :'s1';
insert into public.class_members (class_id, user_id) values (:'class_a', :'s1'), (:'class_a', :'s2'),
  (:'class_c', :'s3');
update public.kabinet_flags set value = 'true' where key in ('dz_novye', 'zhurnal');

-- Вариант учителя 1: одна задача, ключ 7.
insert into public.variant_works (tutor_id, title, set_code, variants, set_variants, mode)
  values (:'t1', 'Пробник', 'SET-OTCHET', 1, '{1}', 'trening') returning id as vw \gset
insert into public.variant_work_tasks (work_id, variant, position, ege_no, prototype_id, task_ref, statement)
  values (:'vw', 1, 1, 8, 'p8', 'r8', '<p>Условие варианта</p>');
insert into public.variant_work_keys (work_id, variant, position, answer) values (:'vw', 1, 1, '7');

set role authenticated;
select pg_temp.as_user(:'t1');
select public.dz2_save(jsonb_build_object(
  'title', 'Отчёт', 'attempts_limit', 3,
  'targets', jsonb_build_array(jsonb_build_object('class_id', :'class_a')),
  'items', jsonb_build_array(
    jsonb_build_object('position', 1, 'kind', 'opornye', 'task_no', 8, 'title', 'Опорные',
                       'tasks', jsonb_build_array(pg_temp.t(1, '0.5'), pg_temp.t(2, '-3'))),
    jsonb_build_object('position', 2, 'kind', 'kartochki', 'task_no', 5, 'title', 'Карточки',
                       'spec', jsonb_build_object('kartochek', 2)),
    jsonb_build_object('position', 3, 'kind', 'ustnyy', 'title', 'Квадраты',
                       'spec', jsonb_build_object('priyomy', jsonb_build_array('kvadraty-11-30'),
                                                  'uroven', 1, 'cel', 'verno', 'n', 5)),
    jsonb_build_object('position', 4, 'kind', 'teoriya', 'task_no', 8, 'title', 'Глава',
                       'spec', jsonb_build_object('glava', 'stepeni')),
    jsonb_build_object('position', 5, 'kind', 'variant', 'task_no', 8, 'title', 'Вариант',
                       'variant_work_id', :'vw'))))
  as hw \gset
select public.dz2_publish(:'hw');
reset role;
select id as op_item from public.homework2_items where homework_id = :'hw' and position = 1 \gset
select id as ka from public.homework2_items where homework_id = :'hw' and position = 2 \gset
select id as us from public.homework2_items where homework_id = :'hw' and position = 3 \gset
select id as te from public.homework2_items where homework_id = :'hw' and position = 4 \gset
select id as va_item from public.homework2_items where homework_id = :'hw' and position = 5 \gset
select id as op1 from public.homework2_tasks where item_id = :'op_item' and position = 1 \gset
-- Завершённая попытка варианта: ответ 5 (неверно), со второй попытки 7.
insert into public.variant_attempts (work_id, user_id, variant, finished_at, primary_score, max_score, seconds)
  values (:'vw', :'s1', 1, now(), 0, 1, 300) returning id as att \gset
insert into public.variant_answers (attempt_id, user_id, position, first_answer, first_right,
                                    second_answer, second_right, hinted, seconds)
  values (:'att', :'s1', 1, '5', false, '7', true, true, 120);
set role authenticated;

/* ── Ученик решает ─────────────────────────────────────────────── */

select pg_temp.as_user(:'s1');
select public.dz2_open(:'hw');
select public.dz2_check(:'op1', '2');
select public.dz2_check(:'op1', '0,5');
select public.dz2_kartochka(:'ka', '5-sobytie', false, 'Что такое $P(A)$?');
select public.dz2_ustnyy_podhod(:'us', jsonb_build_object('id', :'p1', 'rezhim', 'seriya', 'sek', 20,
  'primery', jsonb_build_array(pg_temp.pr('{12}', '12^2', '144'), pg_temp.pr('{13}', '13^2', '170'))));
-- Подход по-старому, без подробностей.
select public.dz2_ustnyy(:'us', 2, 30);
select public.dz2_mark(:'te', 1);

-- До сдачи ученик отчёт не видит.
select pg_temp.fails(format('select public.dz2_otchet(%L)', :'hw'), 'forbidden');

/* ── Свой учитель ──────────────────────────────────────────────── */

select pg_temp.as_user(:'t1');
select public.dz2_otchet(:'hw', :'s1') as o \gset
select pg_temp.ok(:'o'::jsonb ->> 'kto' = 'uchitel' and :'o'::jsonb ->> 'name' = 'Аня (вечер)', 'шапка: ' || :'o');
select pg_temp.ok(jsonb_array_length(:'o'::jsonb -> 'items') = 5, 'элементов не 5');
-- Опорные: все записи по порядку, ключ, без условия.
select pg_temp.ok((select z -> 'answers' -> 0 ->> 'a' = '2' and (z -> 'answers' -> 0 ->> 'ok')::boolean is false
                      and z -> 'answers' -> 1 ->> 'a' = '0,5' and z ->> 'answer_key' = '0.5'
                      and z ->> 'state' = 'right' and (z ->> 'attempts')::int = 2
                      and not z ? 'question_html'
                     from jsonb_array_elements(:'o'::jsonb -> 'items' -> 0 -> 'tasks') z
                    where (z ->> 'position')::int = 1), 'опорные: ' || (:'o'::jsonb -> 'items' -> 0)::text);
select pg_temp.ok((:'o'::jsonb -> 'items' -> 0 -> 'tasks' -> 1 ->> 'state') = 'open', 'не решал — open');
-- Карточки.
select pg_temp.ok((:'o'::jsonb -> 'items' -> 1 -> 'karty' -> 0 ->> 'card_id') = '5-sobytie'
                  and (:'o'::jsonb -> 'items' -> 1 -> 'karty' -> 0 ->> 'ne_znayu')::int = 1, 'карточки');
-- Устный счёт: подход, приёмы, засчитанное без подробностей.
select pg_temp.ok((:'o'::jsonb -> 'items' -> 2 -> 'podhody' -> 0 ->> 'verno')::int = 1
                  and (:'o'::jsonb -> 'items' -> 2 -> 'podhody' -> 0 ->> 'vsego')::int = 2
                  and not (:'o'::jsonb -> 'items' -> 2 -> 'podhody' -> 0) ? 'primery', 'подходы');
select pg_temp.ok((:'o'::jsonb -> 'items' -> 2 -> 'priyomy' -> 0 ->> 'oshibok')::int = 1, 'приёмы');
select pg_temp.ok((:'o'::jsonb -> 'items' -> 2 ->> 'bez_podrobnostey')::int = 2, 'без подробностей');
select pg_temp.ok(:'o'::jsonb -> 'podrobno_s' ? 'ustnyy' and :'o'::jsonb -> 'podrobno_s' ? 'kartochki',
  'нет дат начала подробностей');
-- Теория: когда прочитано.
select pg_temp.ok((:'o'::jsonb -> 'items' -> 3) ? 'completed_at', 'теория без даты');
-- Вариант: попытка, первый и второй ответ, подсказка, ключ.
select pg_temp.ok((select x ->> 'answer' = '5' and not (x ->> 'right')::boolean and x ->> 'second' = '7'
                      and (x ->> 'second_right')::boolean and (x ->> 'hinted')::boolean and x ->> 'key' = '7'
                      and (x ->> 'ege_no')::int = 8
                     from jsonb_array_elements(:'o'::jsonb -> 'items' -> 4 -> 'popytki' -> 0 -> 'tasks') x),
  'вариант: ' || (:'o'::jsonb -> 'items' -> 4)::text);
-- Условия и примеры — отдельно.
select pg_temp.ok(public.dz2_otchet_usloviya(:'hw', :'s1', :'op_item') -> 0 ->> 'question_html' = '<p>Задача 1</p>',
  'условие задачи');
select pg_temp.ok(public.dz2_otchet_usloviya(:'hw', :'s1', :'va_item') -> 0 ->> 'statement' = '<p>Условие варианта</p>',
  'условие варианта');
select pg_temp.ok((select count(*) = 2 and bool_and((e ->> 'verno')::boolean = (e ->> 'pos' = '1'))
                     and min(e ->> 'otvet') = '144'
                     from jsonb_array_elements(public.dz2_otchet_podhod(:'p1')) e), 'примеры подхода');
-- Другой получатель — тоже можно (своё ДЗ); не получатель — нет.
select pg_temp.ok(public.dz2_otchet(:'hw', :'s2') ->> 'status' = 'not_started', 'второй ученик');
select pg_temp.fails(format('select public.dz2_otchet(%L, %L)', :'hw', :'s3'), 'forbidden');
-- Элемент чужой ДЗ — нет.
select pg_temp.fails(format('select public.dz2_otchet_usloviya(%L, %L, gen_random_uuid())', :'hw', :'s1'),
  'forbidden');

/* ── Чужие ─────────────────────────────────────────────────────── */

select pg_temp.as_user(:'t2');
select pg_temp.fails(format('select public.dz2_otchet(%L, %L)', :'hw', :'s1'), 'forbidden');
select pg_temp.fails(format('select public.dz2_otchet_usloviya(%L, %L, %L)', :'hw', :'s1', :'op_item'), 'forbidden');
select pg_temp.fails(format('select public.dz2_otchet_podhod(%L)', :'p1'), 'forbidden');
select pg_temp.as_user(:'s3');
select pg_temp.fails(format('select public.dz2_otchet(%L, %L)', :'hw', :'s1'), 'forbidden');
select pg_temp.fails(format('select public.dz2_otchet(%L)', :'hw'), 'forbidden');
select pg_temp.fails(format('select public.dz2_otchet_podhod(%L)', :'p1'), 'forbidden');
-- Другой ученик той же ДЗ.
select pg_temp.as_user(:'s2');
select pg_temp.fails(format('select public.dz2_otchet(%L, %L)', :'hw', :'s1'), 'forbidden');
select pg_temp.fails(format('select public.dz2_otchet_usloviya(%L, %L, %L)', :'hw', :'s1', :'op_item'), 'forbidden');
select pg_temp.fails(format('select public.dz2_otchet_podhod(%L)', :'p1'), 'forbidden');
select pg_temp.fails('select public.dz2_otchet_dostup(null::public.homework2, null)', 'permission denied');
reset role;
set role anon;
select pg_temp.fails(format('select public.dz2_otchet(%L, %L)', :'hw', :'s1'), 'permission denied');
select pg_temp.fails(format('select public.dz2_otchet_podhod(%L)', :'p1'), 'permission denied');
reset role;
set role authenticated;

/* ── Ученик после сдачи ────────────────────────────────────────── */

select pg_temp.as_user(:'s1');
select public.dz2_submit(:'hw');
select public.dz2_otchet(:'hw') as m \gset
select pg_temp.ok(:'m'::jsonb ->> 'kto' = 'uchenik' and not :'m'::jsonb ? 'name', 'ученик: ' || :'m');
-- Ключ решённой задачи (решения «сразу») — есть, нерешённой — нет.
select pg_temp.ok(:'m'::jsonb -> 'items' -> 0 -> 'tasks' -> 0 ->> 'answer_key' = '0.5'
                  and not (:'m'::jsonb -> 'items' -> 0 -> 'tasks' -> 1) ? 'answer_key', 'ключи ученику');
select pg_temp.ok(jsonb_array_length(public.dz2_otchet_podhod(:'p1')) = 2, 'свои примеры');
select pg_temp.ok(jsonb_array_length(public.dz2_otchet_usloviya(:'hw', null, :'op_item')) = 2, 'свои условия');
-- Чужое — нет, даже после своей сдачи.
select pg_temp.fails(format('select public.dz2_otchet(%L, %L)', :'hw', :'s2'), 'forbidden');

-- Решения «никогда» — ключей ученику нет нигде.
reset role;
update public.homework2 set solutions_when = 'never' where id = :'hw';
set role authenticated;
select pg_temp.as_user(:'s1');
select public.dz2_otchet(:'hw') as m \gset
select pg_temp.ok(:'m'::jsonb::text not like '%answer_key%' and :'m'::jsonb::text not like '%"key"%',
  'ключ при «никогда»: ' || :'m');
select pg_temp.as_user(:'t1');
select pg_temp.ok(public.dz2_otchet(:'hw', :'s1')::text like '%answer_key%', 'учителю ключ скрыт');

-- Контрольная: ученику — только после срока.
reset role;
update public.homework2 set kontrol = true, hints_allowed = false, due_at = now() + interval '1 day' where id = :'hw';
set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.fails(format('select public.dz2_otchet(%L)', :'hw'), 'forbidden');
select pg_temp.fails(format('select public.dz2_otchet_podhod(%L)', :'p1'), 'forbidden');
reset role;
update public.homework2 set due_at = now() - interval '1 minute' where id = :'hw';
set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.ok(public.dz2_otchet(:'hw') ->> 'kto' = 'uchenik', 'контрольная после срока');
reset role;

\echo 'dz2-otchet: ok'
