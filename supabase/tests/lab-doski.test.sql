-- Доски лаборатории в аккаунте (миграция 20261201120000_lab_doski.sql).
-- Идёт на всех миграциях с правами по умолчанию своего сервера
-- (lite-defaults.sql). Запуск: node app/scripts/check-soglasiya-sql.mjs.

\set ON_ERROR_STOP on
set client_min_messages = notice;

insert into public.legal_editions (version) values ('2026-10-11');

create function pg_temp.meta(extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object('role', 'student', 'name', 'Тест', 'documents_version', '2026-10-11',
    'accept_soglashenie', true, 'accept_soglasie', true, 'accept_vozrast_14', true, 'birth_year', 2000) || extra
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

insert into vault.secrets (name, secret) values ('allowed_emails', 't1@x.ru, t2@x.ru');
insert into auth.users (id, email, raw_user_meta_data) values
  ('e1000000-0000-0000-0000-000000000000', 't1@x.ru', pg_temp.meta('{"role":"tutor","name":"Репетитор 1"}')),
  ('e2000000-0000-0000-0000-000000000000', 't2@x.ru', pg_temp.meta('{"role":"tutor","name":"Репетитор 2"}'));

/* ── 1. Аноним не читает и не пишет ────────────────────────────── */

set role anon;
select pg_temp.fails($q$select count(*) from public.lab_boards$q$, 'permission denied');
select pg_temp.fails($q$insert into public.lab_boards (board) values ('{}')$q$, 'permission denied');
reset role;
do $$ begin raise notice 'ok 1: анониму доски закрыты'; end $$;

/* ── 2. Владелец сохраняет, читает, меняет, удаляет ────────────── */

set role authenticated;
select pg_temp.as_user('e1000000-0000-0000-0000-000000000000');
insert into public.lab_boards (id, title, items_count, board)
values ('b1000000-0000-0000-0000-000000000000', 'Урок 1', 2, '{"schemaVersion":1,"items":[{"id":"a"},{"id":"b"}]}');
select pg_temp.ok((select user_id from public.lab_boards where id = 'b1000000-0000-0000-0000-000000000000')
  = 'e1000000-0000-0000-0000-000000000000', 'владелец доски — тот, кто её сохранил');
update public.lab_boards set title = 'Урок 1 (правка)', items_count = 3, board = '{"schemaVersion":1,"items":[1,2,3]}'
  where id = 'b1000000-0000-0000-0000-000000000000';
select pg_temp.ok((select title = 'Урок 1 (правка)' and items_count = 3 and updated_at >= created_at
  from public.lab_boards where id = 'b1000000-0000-0000-0000-000000000000'), 'доска обновляется, время правки проставляется');
-- Владельца и время создания подменить нельзя
select pg_temp.fails($q$update public.lab_boards set user_id = 'e2000000-0000-0000-0000-000000000000'$q$, 'permission denied');
select pg_temp.fails($q$update public.lab_boards set created_at = now() - interval '1 year'$q$, 'permission denied');
-- Чужое имя владельца при вставке не проходит
select pg_temp.fails($q$insert into public.lab_boards (user_id, board) values ('e2000000-0000-0000-0000-000000000000', '{}')$q$, 'row-level security');
-- Доска — объект JSON, название не длиннее 120 знаков
select pg_temp.fails($q$insert into public.lab_boards (board) values ('[1,2]')$q$, 'lab_boards_board_check|violates check');
select pg_temp.fails($q$insert into public.lab_boards (title, board) values (repeat('я', 121), '{}')$q$, 'violates check');
do $$ begin raise notice 'ok 2: владелец сохраняет и меняет свою доску; владельца не подменить'; end $$;

/* ── 3. Чужие доски не видны и не меняются ─────────────────────── */

select pg_temp.as_user('e2000000-0000-0000-0000-000000000000');
select pg_temp.ok((select count(*) from public.lab_boards) = 0, 'второй пользователь чужих досок не видит');
update public.lab_boards set title = 'взлом';
delete from public.lab_boards;
select pg_temp.as_user('e1000000-0000-0000-0000-000000000000');
select pg_temp.ok((select title from public.lab_boards where id = 'b1000000-0000-0000-0000-000000000000') = 'Урок 1 (правка)',
  'чужая правка и удаление доску не задели');
do $$ begin raise notice 'ok 3: чужие доски не читаются, не меняются, не удаляются'; end $$;

/* ── 4. Пределы: размер доски и число досок ────────────────────── */

select pg_temp.fails(
  $q$insert into public.lab_boards (board) values (jsonb_build_object('x', repeat('a', 6000001)))$q$, 'violates check');
insert into public.lab_boards (board) select '{}'::jsonb from generate_series(1, 199);
select pg_temp.ok((select count(*) from public.lab_boards) = 200, 'двести досок помещаются');
select pg_temp.fails($q$insert into public.lab_boards (board) values ('{}')$q$, 'lab_boards_full');
-- У другого пользователя свой счёт
select pg_temp.as_user('e2000000-0000-0000-0000-000000000000');
insert into public.lab_boards (board) values ('{}');
do $$ begin raise notice 'ok 4: доска не больше 6 МБ, досок не больше 200 на аккаунт'; end $$;

/* ── 5. Аккаунт удалён — доски удалены ─────────────────────────── */

reset role;
delete from auth.users where id = 'e2000000-0000-0000-0000-000000000000';
select pg_temp.ok((select count(*) from public.lab_boards where user_id = 'e2000000-0000-0000-0000-000000000000') = 0,
  'доски удалённого аккаунта удалены');
do $$ begin raise notice 'ok 5: с аккаунтом удаляются и его доски'; end $$;
