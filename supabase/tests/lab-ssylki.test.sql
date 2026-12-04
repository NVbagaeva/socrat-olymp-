-- Короткие ссылки на доску (миграция 20261201130000_lab_ssylki.sql).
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


/* ── 1. Аноним: таблица закрыта, создать снимок нельзя ─────────── */

set role anon;
select pg_temp.fails($q$select count(*) from public.lab_shares$q$, 'permission denied');
select pg_temp.fails($q$insert into public.lab_shares (board) values ('{}')$q$, 'permission denied');
select pg_temp.fails($q$delete from public.lab_shares$q$, 'permission denied');
reset role;
do $$ begin raise notice 'ok 1: анониму таблица снимков закрыта'; end $$;

/* ── 2. Вошедший создаёт снимок; код и владельца назначает база ── */

set role authenticated;
select pg_temp.as_user('e1000000-0000-0000-0000-000000000000');
insert into public.lab_shares (title, board) values ('Урок 1', '{"schemaVersion":1,"items":[{"id":"a"}]}');
-- Свой код и чужого владельца клиент прислать не может: база ставит свои.
insert into public.lab_shares (code, user_id, board)
values ('aaaaaaaaaaaaaaaa', 'e2000000-0000-0000-0000-000000000000', '{"n":2}');
select pg_temp.ok((select count(*) = 2 and bool_and(user_id = 'e1000000-0000-0000-0000-000000000000')
  and bool_and(code ~ '^[0-9a-f]{16}$') and count(distinct code) = 2 and bool_and(code <> 'aaaaaaaaaaaaaaaa')
  from public.lab_shares), 'код случайный, владелец — тот, кто создал');
-- Снимок не меняется
select pg_temp.fails($q$update public.lab_shares set board = '{}'$q$, 'permission denied');
select pg_temp.fails($q$insert into public.lab_shares (board) values ('[1]')$q$, 'violates check');
select pg_temp.fails(
  $q$insert into public.lab_shares (board) values (jsonb_build_object('x', repeat('a', 6000001)))$q$, 'violates check');
select set_config('test.code', (select code from public.lab_shares where title = 'Урок 1'), false);
do $$ begin raise notice 'ok 2: снимок создаётся; код и владельца назначает база; снимок не правится'; end $$;

/* ── 3. По коду снимок читает любой — и больше ничего ──────────── */

select pg_temp.ok(public.lab_share_get(current_setting('test.code')) = '{"schemaVersion":1,"items":[{"id":"a"}]}'::jsonb,
  'вошедший читает снимок по коду');
select pg_temp.as_user('e2000000-0000-0000-0000-000000000000');
select pg_temp.ok((select count(*) from public.lab_shares) = 0, 'чужие снимки в таблице не видны');
select pg_temp.ok(public.lab_share_get(current_setting('test.code')) is not null, 'другой пользователь читает по коду');
delete from public.lab_shares;
set role anon;
select pg_temp.as_user('');
select pg_temp.ok(public.lab_share_get(current_setting('test.code')) -> 'items' -> 0 ->> 'id' = 'a',
  'гость читает снимок по коду; чужое удаление его не задело');
select pg_temp.ok(public.lab_share_get('0000000000000000') is null, 'неизвестный код — пусто');
select pg_temp.ok(public.lab_share_get('%') is null and public.lab_share_get('') is null
  and public.lab_share_get(null) is null and public.lab_share_get(left(current_setting('test.code'), 15)) is null
  and public.lab_share_get(upper(current_setting('test.code')) || 'x') is null,
  'шаблон, пустой, неполный код — пусто');
reset role;
-- У анонима — снимок доски, приём событий воронки (events.test.sql) и
-- форма лид-магнита (lidy.test.sql), заявка школы и страница приглашения
-- (shkoly.test.sql).
select pg_temp.ok((select string_agg(p.proname, ',' order by p.proname) from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
    and has_function_privilege('anon', p.oid, 'execute'))
    = 'lab_share_get,lead_ostavit,shkola_priglashenie,shkola_zayavka,track',
  'анониму открыты только lab_share_get, lead_ostavit, shkola_priglashenie, shkola_zayavka и track');
select pg_temp.ok(not has_function_privilege('anon', 'public.prepare_lab_share()', 'execute')
  and not has_function_privilege('authenticated', 'public.prepare_lab_share()', 'execute'), 'служебная функция закрыта');
do $$ begin raise notice 'ok 3: по коду читает любой; перебрать или перечислить снимки нельзя'; end $$;

/* ── 4. Владелец удаляет; предел 300 — старые уходят ───────────── */

set role authenticated;
select pg_temp.as_user('e1000000-0000-0000-0000-000000000000');
insert into public.lab_shares (title, board) select 'n' || g, '{}'::jsonb from generate_series(1, 300) g;
select pg_temp.ok((select count(*) from public.lab_shares) = 300, 'снимков не больше 300 на аккаунт');
select pg_temp.ok(public.lab_share_get(current_setting('test.code')) is null, 'самый старый снимок ушёл');
select pg_temp.ok((select count(*) from public.lab_shares where title = 'n300') = 1, 'новый снимок на месте');
delete from public.lab_shares where title = 'n300';
select pg_temp.ok((select count(*) from public.lab_shares) = 299, 'владелец удаляет свой снимок');
do $$ begin raise notice 'ok 4: предел 300 снимков, владелец удаляет свои'; end $$;

/* ── 5. Аккаунт удалён — снимки удалены ────────────────────────── */

reset role;
delete from auth.users where id = 'e1000000-0000-0000-0000-000000000000';
select pg_temp.ok((select count(*) from public.lab_shares) = 0, 'снимки удалённого аккаунта удалены');
do $$ begin raise notice 'ok 5: с аккаунтом удаляются и его снимки'; end $$;
