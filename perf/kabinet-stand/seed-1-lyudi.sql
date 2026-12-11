-- Стенд замеров кабинета (perf/kabinet-stand): люди, классы, тарифы.
-- Данные синтетические, адреса — в несуществующем домене stand.test.
\set ON_ERROR_STOP on
set client_min_messages = warning;
insert into public.legal_editions (version) values ('2026-11-11') on conflict do nothing;
update public.kabinet_flags set value = 'true' where key in ('dz_novye', 'zhurnal');
update public.kabinet_flags set value = '[1,3,5,7,8,12,13,14,18,19]' where key in ('zhurnal_razdely', 'dz_novye_razdely');

create function pg_temp.meta(extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object('role', 'tutor', 'name', 'Тест', 'documents_version', '2026-11-11',
    'accept_soglashenie', true, 'accept_soglasie', true, 'accept_vozrast_14', true) || extra
$$;
create function pg_temp.sid(n int) returns uuid language sql as $$
  select ('c0000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;

do $$
declare emails text := 'tutor@stand.test,chuzhoy@stand.test';
begin
  for n in 1..31 loop emails := emails || ',s' || n || '@stand.test'; end loop;
  insert into vault.secrets (name, secret) values ('allowed_emails', emails)
  on conflict (name) do update set secret = excluded.secret;
end $$;

insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-000000000001', 'tutor@stand.test', pg_temp.meta('{"name":"Наталия Витальевна"}')),
  ('a0000000-0000-0000-0000-000000000002', 'chuzhoy@stand.test', pg_temp.meta('{"name":"Чужой учитель"}'));
insert into auth.users (id, email, raw_user_meta_data)
select pg_temp.sid(n), 's' || n || '@stand.test',
       pg_temp.meta(jsonb_build_object('role', 'student', 'name', 'Ученик ' || n, 'birth_year', 2008))
  from generate_series(1, 31) n;

insert into public.classes (id, tutor_id, name) values
  ('e0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000001', '11 «А»'),
  ('e0000000-0000-0000-0000-00000000000b', 'a0000000-0000-0000-0000-000000000001', '11 «Б»'),
  ('e0000000-0000-0000-0000-00000000000c', 'a0000000-0000-0000-0000-000000000002', 'Чужой');
insert into public.tutor_students (tutor_id, user_id, linked_at)
select 'a0000000-0000-0000-0000-000000000001', pg_temp.sid(n), now() - interval '60 days' from generate_series(1, 30) n;
insert into public.tutor_students (tutor_id, user_id, linked_at)
values ('a0000000-0000-0000-0000-000000000002', pg_temp.sid(31), now() - interval '60 days');
insert into public.class_members (class_id, user_id, joined_at)
select case when n <= 15 then 'e0000000-0000-0000-0000-00000000000a'::uuid else 'e0000000-0000-0000-0000-00000000000b'::uuid end,
       pg_temp.sid(n), now() - interval '60 days' from generate_series(1, 30) n;
insert into public.class_members (class_id, user_id) values ('e0000000-0000-0000-0000-00000000000c', pg_temp.sid(31));
-- Доступ по тарифу: учителю и ученикам (как оплаченный).
insert into public.tarify_dostup (user_id, tarif, konets, istochnik)
select 'a0000000-0000-0000-0000-000000000001', 'repetitor', now() + interval '30 days', 'admin';
insert into public.tarify_dostup (user_id, tarif, konets, istochnik)
select pg_temp.sid(n), 'uchenik', now() + interval '30 days', 'admin' from generate_series(1, 31) n;
-- Связь появилась два месяца назад — журнал учителю виден с тех пор.
update public.profiles set created_at = now() - interval '61 days';
