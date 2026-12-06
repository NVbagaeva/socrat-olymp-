-- Проверка supabase/migrations/20261215120000_zanyatiya.sql: напоминание
-- позаниматься — только после 2 дней без задач, не раньше 17:00 по поясу
-- ученика, раз в день; план из ошибок ДЗ и давних разделов; младше 14 —
-- без письма; выключается в настройках; права.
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

\set s1 'c1000000-0000-0000-0000-000000000000'
\set s2 'c2000000-0000-0000-0000-000000000000'
\set s3 'c3000000-0000-0000-0000-000000000000'
\set s4 'c4000000-0000-0000-0000-000000000000'

insert into vault.secrets (name, secret) values ('allowed_emails', 's1@x.ru,s2@x.ru,s3@x.ru,s4@x.ru');
insert into auth.users (id, email, raw_user_meta_data) values
  (:'s1', 's1@x.ru', pg_temp.meta('{"role":"student","name":"Аня","birth_year":2000}')),
  (:'s2', 's2@x.ru', pg_temp.meta('{"role":"student","name":"Борис","birth_year":2000}')),
  (:'s3', 's3@x.ru', pg_temp.meta('{"role":"student","name":"Вера","birth_year":2000}')),
  (:'s4', 's4@x.ru', pg_temp.meta('{"role":"student","name":"Гоша","birth_year":2000}'));
update public.kabinet_flags set value = 'true' where key = 'uvedomleniya';
update public.kabinet_flags set value = '["pochta"]' where key = 'uvedomleniya_kanaly';

-- Момент проверки: 18:00 по Москве.
select (date_trunc('day', now() at time zone 'Europe/Moscow') + interval '18 hours') at time zone 'Europe/Moscow' as t
\gset

create function pg_temp.z(u text, no int, place text, outcome text, at timestamptz) returns void language sql as $$
  insert into public.zhurnal_zadachi (user_id, id, task_no, kind, task_ref, place, outcome, started_at)
  values (u::uuid, gen_random_uuid(), no, no || '.A', 'x', place, outcome, at)
$$;
-- s1: три дня без задач; ошибки в ДЗ по №8, №12 не открывался 4 недели.
select pg_temp.z(:'s1', 8, 'dz', 'wrong', :'t'::timestamptz - interval '3 days'), pg_temp.z(:'s1', 8, 'dz', 'revealed', :'t'::timestamptz - interval '4 days'),
       pg_temp.z(:'s1', 9, 'dz', 'wrong', :'t'::timestamptz - interval '5 days'), pg_temp.z(:'s1', 12, 'trenazher', 'right', :'t'::timestamptz - interval '29 days');
-- s2: решал сегодня. s3: последний раз 90 дней назад. s4: 3 дня, младше 14.
select pg_temp.z(:'s2', 8, 'trenazher', 'right', :'t'::timestamptz - interval '5 hours'), pg_temp.z(:'s3', 8, 'trenazher', 'right', :'t'::timestamptz - interval '90 days'),
       pg_temp.z(:'s4', 5, 'trenazher', 'right', :'t'::timestamptz - interval '3 days');
insert into public.parent_consents (user_id, birth_year, parent_email)
values (:'s4', extract(year from now())::int - 12, 'p@x.ru');

/* ── 1. Раньше 17:00 — ничего ─────────────────────────────────── */

select pg_temp.ok(public.notify_zanyatiya(:'t'::timestamptz - interval '2 hours') = 0, 'напоминание раньше 17:00');

/* ── 2. Вечером — тем, кто занимался и 2 дня не решал ─────────── */

select pg_temp.ok(public.notify_zanyatiya(:'t') = 2, 'напоминания не s1 и s4');
select pg_temp.ok((select array_agg(user_id order by user_id) from public.notifications where event = 'zanyatiya')
                  = array[:'s1', :'s4']::uuid[], 'напоминание не тем ученикам');
select payload as p1 from public.notifications where user_id = :'s1' and event = 'zanyatiya' \gset
select pg_temp.ok((:'p1'::jsonb ->> 'dney')::int = 3 and (:'p1'::jsonb ->> 'motiv')::int between 0 and 3,
  'нет дней без задач или фразы');
select pg_temp.ok(jsonb_path_query_array(:'p1'::jsonb, '$.plan[*].n') = '[8, 12]'::jsonb, 'план не №8 и №12');
select pg_temp.ok((:'p1'::jsonb -> 'plan' -> 0 ->> 'why') = 'oshibki' and (:'p1'::jsonb -> 'plan' -> 0 ->> 'k')::int = 2
                  and (:'p1'::jsonb -> 'plan' -> 1 ->> 'why') = 'davno' and (:'p1'::jsonb -> 'plan' -> 1 ->> 'nedel')::int = 4,
  'пункты плана не те');
select pg_temp.ok((select count(*) from public.notify_outbox where user_id = :'s1' and event = 'zanyatiya'
                    and channel = 'pochta') = 1, 'нет письма s1');
select pg_temp.ok((select count(*) from public.notify_outbox where user_id = :'s4') = 0, 'письмо ученику младше 14');
select pg_temp.ok((select payload -> 'plan' from public.notifications where user_id = :'s4') = '[]'::jsonb,
  'план без ошибок и давних разделов не пустой');

/* ── 3. Раз в день ────────────────────────────────────────────── */

select pg_temp.ok(public.notify_zanyatiya(:'t'::timestamptz + interval '3 hours') = 0, 'второе напоминание в тот же день');
select pg_temp.ok(public.notify_zanyatiya(:'t'::timestamptz + interval '1 day') = 2, 'на следующий день нет напоминания');

/* ── 4. Выключено в настройках — только колокольчик ───────────── */

insert into public.notify_prefs (user_id, kanaly) values (:'s1', '{"zanyatiya": {"pochta": false}}');
select public.notify_zanyatiya(:'t'::timestamptz + interval '2 days') as d3 \gset
-- s1, s4 и s2 (у него теперь тоже 2 дня без задач).
select pg_temp.ok(:d3 = 3, 'на третий день не трое');
select pg_temp.ok((select count(*) from public.notify_outbox where user_id = :'s1' and event = 'zanyatiya') = 2,
  'письмо при выключенной почте');

/* ── 5. Тик и права ───────────────────────────────────────────── */

select pg_temp.ok(public.notify_tick_pochta(now()) ? 'zanyatiya', 'тик не зовёт напоминания');
set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.fails('select public.notify_zanyatiya(now())', 'permission denied');
select pg_temp.fails($q$select public.zanyatiya_plan(auth.uid(), now())$q$, 'permission denied');
reset role;

\echo 'Напоминания позаниматься: все проверки прошли.'
