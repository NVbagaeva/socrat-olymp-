-- Проверка supabase/migrations/20261217120000_uchitel_varianty.sql:
-- варианты всех своих учеников одним запросом. Учитель видит только
-- учеников своих классов, связь с которыми не закончилась, и только с
-- дня связи; ответ совпадает с uchitel_uchenik(...).svodka.varianty.
-- Чужой учитель, ученик и аноним — ничего.
-- Запуск: node app/scripts/check-soglasiya-sql.mjs (своя временная база).

\set ON_ERROR_STOP on
set client_min_messages = warning;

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
-- Вариант, законченный минуту назад.
create function pg_temp.variant(id text, score int) returns jsonb language sql as $$
  select public.zhurnal_push(jsonb_build_object('varianty', jsonb_build_array(jsonb_build_object(
    'id', id, 'source', 'sobrat', 'set_code', 'ABC123', 'variant_no', 1,
    'started_at', now() - interval '1 minute', 'finished_at', now(),
    'primary_score', score, 'max_score', 32, 'test_score', 58, 'active_ms', 50000, 'total_ms', 60000))))
$$;

\set t1 'b1000000-0000-0000-0000-000000000000'
\set t2 'b2000000-0000-0000-0000-000000000000'
\set s1 'c1000000-0000-0000-0000-000000000000'
\set s2 'c2000000-0000-0000-0000-000000000000'
\set s3 'c3000000-0000-0000-0000-000000000000'
\set s4 'c4000000-0000-0000-0000-000000000000'

insert into public.legal_editions (version) values ('2026-11-11') on conflict do nothing;
insert into vault.secrets (name, secret)
values ('allowed_emails', 't1@x.ru,t2@x.ru,s1@x.ru,s2@x.ru,s3@x.ru,s4@x.ru');
insert into auth.users (id, email, raw_user_meta_data) values
  (:'t1', 't1@x.ru', pg_temp.meta('{"name":"Учитель 1"}')),
  (:'t2', 't2@x.ru', pg_temp.meta('{"name":"Учитель 2"}')),
  (:'s1', 's1@x.ru', pg_temp.meta('{"role":"student","name":"Ученик 1","birth_year":2000}')),
  (:'s2', 's2@x.ru', pg_temp.meta('{"role":"student","name":"Ученик 2","birth_year":2000}')),
  (:'s3', 's3@x.ru', pg_temp.meta('{"role":"student","name":"Чужой ученик","birth_year":2000}')),
  (:'s4', 's4@x.ru', pg_temp.meta('{"role":"student","name":"Бывший ученик","birth_year":2000}'));
update public.kabinet_flags set value = 'true' where key = 'zhurnal';

-- У t1 — s1, s2 и s4 (связь с s4 закончилась); у t2 — s3.
insert into public.classes (tutor_id, name) values (:'t1', '11 «А»') returning id as class_a \gset
insert into public.classes (tutor_id, name) values (:'t2', '11 «Б»') returning id as class_b \gset
insert into public.tutor_students (tutor_id, user_id) values
  (:'t1', :'s1'), (:'t1', :'s2'), (:'t1', :'s4'), (:'t2', :'s3');
insert into public.class_members (class_id, user_id) values
  (:'class_a', :'s1'), (:'class_a', :'s2'), (:'class_a', :'s4'), (:'class_b', :'s3');
-- Связь с s4 закончилась, а в классе он остался.
update public.tutor_students set ended_at = now() where tutor_id = :'t1' and user_id = :'s4';

set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.variant('e1000000-0000-0000-0000-000000000001', 10);
select pg_temp.variant('e1000000-0000-0000-0000-000000000002', 12);
select pg_temp.as_user(:'s3');
select pg_temp.variant('e3000000-0000-0000-0000-000000000001', 20);
select pg_temp.as_user(:'s4');
select pg_temp.variant('e4000000-0000-0000-0000-000000000001', 30);

/* ── Свой учитель ─────────────────────────────────────────────── */

select pg_temp.as_user(:'t1');
select public.uchitel_varianty_uchenikov(current_date - 7, current_date) as v \gset
select pg_temp.ok(jsonb_array_length(:'v'::jsonb -> :'s1') = 2, 'у своего ученика не два варианта');
select pg_temp.ok(not (:'v'::jsonb ? :'s2'), 'ученик без вариантов попал в ответ');
select pg_temp.ok(not (:'v'::jsonb ? :'s3'), 'учитель видит варианты чужого ученика');
select pg_temp.ok(not (:'v'::jsonb ? :'s4'), 'учитель видит варианты ученика после конца связи');
select pg_temp.ok(
  :'v'::jsonb -> :'s1' = public.uchitel_uchenik(:'s1', current_date - 7, current_date) -> 'svodka' -> 'varianty',
  'варианты не совпадают с uchitel_uchenik');
-- Период до связи — пусто.
select pg_temp.ok(public.uchitel_varianty_uchenikov(current_date - 30, current_date - 2) = '{}'::jsonb,
  'варианты вне периода');
-- Архивный класс — его ученики не в ответе.
reset role;
update public.classes set archived_at = now() where id = :'class_a';
set role authenticated;
select pg_temp.as_user(:'t1');
select pg_temp.ok(public.uchitel_varianty_uchenikov(current_date - 7, current_date) = '{}'::jsonb,
  'ученики архивного класса в ответе');
reset role;
update public.classes set archived_at = null where id = :'class_a';
set role authenticated;

/* ── Чужие ────────────────────────────────────────────────────── */

select pg_temp.as_user(:'t2');
select public.uchitel_varianty_uchenikov(current_date - 7, current_date) as v2 \gset
select pg_temp.ok(not (:'v2'::jsonb ? :'s1') and jsonb_array_length(:'v2'::jsonb -> :'s3') = 1,
  'чужой учитель видит не своих учеников');
-- Ученик — ни своих, ни чужих.
select pg_temp.as_user(:'s1');
select pg_temp.fails($q$select public.uchitel_varianty_uchenikov(current_date - 7, current_date)$q$, 'forbidden');
select pg_temp.as_user(:'s3');
select pg_temp.fails($q$select public.uchitel_varianty_uchenikov(current_date - 7, current_date)$q$, 'forbidden');
reset role;
-- Аноним — нет права вызова.
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.fails($q$select public.uchitel_varianty_uchenikov(current_date - 7, current_date)$q$,
  'permission denied');
reset role;

\echo 'uchitel-varianty: OK'
