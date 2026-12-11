-- Проверка supabase/migrations/20261217120000_klass_reyting.sql: рейтинг
-- класса. Ученик класса видит места и аватарки одноклассников, но не имена
-- и не идентификаторы; чужой ученик и чужой учитель рейтинга не получают;
-- учитель класса видит имена.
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

create function pg_temp.z(id text, outcome text, ago interval default '0') returns jsonb language sql as $$
  select jsonb_build_object(
    'id', id, 'task_no', 8, 'kind', '8.A', 'task_ref', '8.A|42|base', 'level', 1,
    'place', 'trenazher', 'place_ref', 'sessiya-1', 'outcome', outcome, 'answer_key', '1',
    'attempts_n', 1, 'hint_steps', 0, 'active_ms', 1000, 'total_ms', 2000,
    'started_at', now() - ago, 'closed_at', now() - ago + interval '1 minute',
    'popytki', '[]'::jsonb)
$$;
create function pg_temp.push(variadic z jsonb[]) returns jsonb language sql as $$
  select public.zhurnal_push(jsonb_build_object('zadachi', to_jsonb(z)))
$$;

\set t1 'b1000000-0000-0000-0000-000000000000'
\set t2 'b2000000-0000-0000-0000-000000000000'
\set s1 'c1000000-0000-0000-0000-000000000000'
\set s2 'c2000000-0000-0000-0000-000000000000'
\set s3 'c3000000-0000-0000-0000-000000000000'
\set s4 'c4000000-0000-0000-0000-000000000000'

insert into vault.secrets (name, secret)
values ('allowed_emails', 't1@x.ru,t2@x.ru,s1@x.ru,s2@x.ru,s3@x.ru,s4@x.ru');
insert into auth.users (id, email, raw_user_meta_data) values
  (:'t1', 't1@x.ru', pg_temp.meta('{"name":"Учитель Первый"}')),
  (:'t2', 't2@x.ru', pg_temp.meta('{"name":"Учитель Второй"}')),
  (:'s1', 's1@x.ru', pg_temp.meta('{"role":"student","name":"Аня Иванова","birth_year":2000}')),
  (:'s2', 's2@x.ru', pg_temp.meta('{"role":"student","name":"Боря Петров","birth_year":2000}')),
  (:'s3', 's3@x.ru', pg_temp.meta('{"role":"student","name":"Вера Сидорова","birth_year":2000}')),
  (:'s4', 's4@x.ru', pg_temp.meta('{"role":"student","name":"Гоша Чужой","birth_year":2000}'));

update public.profiles set avatar_config = '{"skin":"warm","hair":"curls","hairColor":"copper",
  "accessory":"glasses","outfit":"mint","background":"sky"}'::jsonb where user_id = :'s1';

insert into public.classes (tutor_id, name) values (:'t1', '11 «А»') returning id as class_a \gset
insert into public.classes (tutor_id, name) values (:'t2', '11 «Б»') returning id as class_b \gset
insert into public.tutor_students (tutor_id, user_id) values (:'t1', :'s1'), (:'t1', :'s2'), (:'t1', :'s3'),
  (:'t2', :'s4');
insert into public.class_members (class_id, user_id) values
  (:'class_a', :'s1'), (:'class_a', :'s2'), (:'class_a', :'s3'), (:'class_b', :'s4');

update public.kabinet_flags set value = 'true' where key = 'zhurnal';

/* ── Решения: s2 — 3 верно (одна давно), s1 — 1 верно и ошибка, s3 — ничего ── */

set role authenticated;
select pg_temp.as_user(:'s2');
select pg_temp.push(pg_temp.z('d2000000-0000-0000-0000-000000000001', 'right'),
                    pg_temp.z('d2000000-0000-0000-0000-000000000002', 'right'));
select pg_temp.as_user(:'s1');
select pg_temp.push(pg_temp.z('d1000000-0000-0000-0000-000000000001', 'right'),
                    pg_temp.z('d1000000-0000-0000-0000-000000000002', 'wrong'));
select pg_temp.as_user(:'s4');
select pg_temp.push(pg_temp.z('d4000000-0000-0000-0000-000000000001', 'right'));
-- Давнее решение s2: журнал прижимает время старше недели, поэтому — прямо в свёртку.
reset role;
insert into public.zhurnal_dni (user_id, day, task_no, kind, solved, "right")
values (:'s2', current_date - 40, 8, '8.B', 1, 1);
set role authenticated;

/* ── Ученик класса: места и аватарки, без имён ─────────────────── */

select pg_temp.as_user(:'s1');
select public.klass_reyting(:'class_a', 'vse') as r \gset
select pg_temp.ok(jsonb_array_length((:'r'::jsonb) -> 'rows') = 3, 'в рейтинге не трое из класса');
select pg_temp.ok((:'r'::jsonb) #>> '{rows,0,verno}' = '3' and (:'r'::jsonb) #>> '{rows,0,mesto}' = '1',
  'первое место — не 3 верных');
select pg_temp.ok((:'r'::jsonb) #>> '{rows,1,verno}' = '1' and ((:'r'::jsonb) #>> '{rows,1,ya}')::boolean,
  'второе место — не «я» с одной верной');
select pg_temp.ok((:'r'::jsonb) #>> '{rows,1,avatar,hair}' = 'curls', 'своя аватарка не пришла');
select pg_temp.ok((:'r'::jsonb) #>> '{rows,2,verno}' = '0' and (:'r'::jsonb) #>> '{rows,2,mesto}' = '3',
  'ученик без решений — не на третьем месте с нулём');
-- Ни имён, ни фамилий, ни почты, ни идентификаторов.
select pg_temp.ok(position('Иванова' in :'r') = 0 and position('Петров' in :'r') = 0
                  and position('Боря' in :'r') = 0 and position('@x.ru' in :'r') = 0
                  and position('c2000000' in :'r') = 0 and not ((:'r'::jsonb) -> 'rows' -> 0 ? 'imya'),
  'ученику ушли имена или идентификаторы одноклассников');

-- За неделю давнее решение не считается.
select pg_temp.ok(public.klass_reyting(:'class_a', 'nedelya') #>> '{rows,0,verno}' = '2',
  'рейтинг недели посчитал давнее решение');
-- Решения из другого класса в рейтинг не попадают.
select pg_temp.ok(position('d4000000' in public.klass_reyting(:'class_a')::text) = 0
                  and jsonb_array_length(public.klass_reyting(:'class_a') -> 'rows') = 3,
  'в рейтинг попал ученик чужого класса');

/* ── Чужие: ни ученик, ни учитель другого класса ───────────────── */

select pg_temp.as_user(:'s4');
select pg_temp.fails(format('select public.klass_reyting(%L)', :'class_a'), 'not_your_class');
select pg_temp.as_user(:'t2');
select pg_temp.fails(format('select public.klass_reyting(%L)', :'class_a'), 'not_your_class');
select pg_temp.as_user(:'s1');
select pg_temp.fails(format('select public.klass_reyting(%L, %L)', :'class_a', 'god'), 'bad_period');

/* ── Учитель класса видит имена ────────────────────────────────── */

select pg_temp.as_user(:'t1');
select pg_temp.ok(public.klass_reyting(:'class_a', 'vse') #>> '{rows,0,imya}' = 'Боря Петров',
  'учитель класса не видит имени');

/* ── Гость не вызывает ─────────────────────────────────────────── */

reset role;
set role anon;
select pg_temp.fails(format('select public.klass_reyting(%L)', :'class_a'), 'permission denied');
reset role;

\echo 'klass-reyting: OK'
