-- Проверка supabase/migrations/20261218130000_dz2_kartochki.sql: ответы
-- на карточки в ДЗ. Каждый ответ пишется («знаю / не знаю», сколько раз,
-- последний, текст), done = число разных карточек — считает база;
-- мусор и чужие — отказ; прямого доступа к таблице нет; после сдачи —
-- нельзя; прежний dz2_mark работает.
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
select pg_temp.ok((select value from public.kabinet_flags where key = 'dz_kartochki_podrobno_s') is not null,
  'нет даты начала подробностей');

set role authenticated;
select pg_temp.as_user(:'t1');
select public.dz2_save(jsonb_build_object(
  'title', 'Карточки',
  'targets', jsonb_build_array(jsonb_build_object('class_id', :'class_a')),
  'items', jsonb_build_array(
    jsonb_build_object('position', 1, 'kind', 'kartochki', 'task_no', 5, 'title', 'Карточки №5',
                       'spec', jsonb_build_object('kartochek', 2)),
    jsonb_build_object('position', 2, 'kind', 'teoriya', 'task_no', 8, 'title', 'Глава',
                       'spec', jsonb_build_object('glava', 'stepeni')))))
  as hw \gset
select public.dz2_publish(:'hw');
select id as ka from public.homework2_items where homework_id = :'hw' and position = 1 \gset
select id as te from public.homework2_items where homework_id = :'hw' and position = 2 \gset

/* ── Ответы ────────────────────────────────────────────────────── */

select pg_temp.as_user(:'s1');
select pg_temp.ok((public.dz2_kartochka(:'ka', '5-sobytie', false, 'Что такое $P(A)$?') ->> 'done')::int = 1,
  'первая карточка');
select pg_temp.ok(not (public.dz2_kartochka(:'ka', '5-sobytie', true, null) ->> 'completed')::boolean,
  'повтор той же карточки засчитан как новая');
select pg_temp.ok((public.dz2_kartochka(:'ka', '5-nezavisimye', true, repeat('я', 400)) ->> 'completed')::boolean,
  'две разные — цель не выполнена');
-- Прежний способ работает и не уменьшает done.
select pg_temp.ok((public.dz2_mark(:'ka', 1) ->> 'done')::int = 2, 'dz2_mark уменьшил done');

select pg_temp.fails(format('select public.dz2_kartochka(%L, %L, true)', :'ka', 'a b'), 'bad_kartochka');
select pg_temp.fails(format('select public.dz2_kartochka(%L, %L, true)', :'ka', repeat('a', 81)), 'bad_kartochka');
select pg_temp.fails(format('select public.dz2_kartochka(%L, %L, null)', :'ka', 'x'), 'bad_kartochka');
-- Карточка — только в элемент карточек.
select pg_temp.fails(format('select public.dz2_kartochka(%L, %L, true)', :'te', 'x'), 'not_your_task');
select pg_temp.fails('select * from public.homework2_kartochki', 'permission denied');

reset role;
select pg_temp.ok((select ne_znayu = 1 and znayu = 1 and posledniy and tekst = 'Что такое $P(A)$?'
                     from public.homework2_kartochki where card_id = '5-sobytie'), 'запись карточки');
select pg_temp.ok((select length(tekst) = 300 from public.homework2_kartochki where card_id = '5-nezavisimye'),
  'текст не обрезан до 300');
set role authenticated;

/* ── Чужие ─────────────────────────────────────────────────────── */

select pg_temp.as_user(:'s3');
select pg_temp.fails(format('select public.dz2_kartochka(%L, %L, true)', :'ka', 'x'), 'not_your_task');
select pg_temp.as_user(:'t1');
select pg_temp.fails(format('select public.dz2_kartochka(%L, %L, true)', :'ka', 'x'), 'not_your_task');
select pg_temp.as_user(:'t2');
select pg_temp.fails(format('select public.dz2_kartochka(%L, %L, true)', :'ka', 'x'), 'not_your_task');
reset role;
set role anon;
select pg_temp.fails(format('select public.dz2_kartochka(%L, %L, true)', :'ka', 'x'), 'permission denied');
reset role;
set role authenticated;

/* ── После сдачи ───────────────────────────────────────────────── */

select pg_temp.as_user(:'s1');
select public.dz2_submit(:'hw');
select pg_temp.fails(format('select public.dz2_kartochka(%L, %L, true)', :'ka', '5-sobytie'), 'already_submitted');
reset role;

\echo 'dz2-kartochki: ok'
