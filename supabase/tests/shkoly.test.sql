-- Проверка supabase/migrations/20261211120000_shkoly.sql (docs/shkoly.md):
-- заявка на пилот с согласием, honeypot и лимит, письмо о заявке —
-- администраторам сайта; пилот, приглашения, школьный доступ на срок
-- пилота; администратор школы видит только сводные числа; чужое закрыто.
-- Запуск: node app/scripts/check-soglasiya-sql.mjs (своя временная база).

\set ON_ERROR_STOP on
set client_min_messages = notice;

insert into public.legal_editions (version) values ('2026-12-02');

create function pg_temp.meta(extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object('role', 'tutor', 'name', 'Тест', 'documents_version', '2026-12-02',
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

\set adm 'a1000000-0000-0000-0000-000000000000'
\set zav 'b1000000-0000-0000-0000-000000000000'
\set u1 'b2000000-0000-0000-0000-000000000000'
\set u2 'b3000000-0000-0000-0000-000000000000'
\set s1 'c1000000-0000-0000-0000-000000000000'
\set s2 'c2000000-0000-0000-0000-000000000000'
\set a1 'aaaaaaaaaaaaaaaaaaaa'

insert into vault.secrets (name, secret)
values ('allowed_emails', 'owner@x.ru,zavuch@school.ru,u1@x.ru,u2@x.ru,s1@x.ru,s2@x.ru');
insert into auth.users (id, email, raw_user_meta_data) values
  (:'adm', 'owner@x.ru', pg_temp.meta('{"name":"Владелец"}')),
  (:'zav', 'zavuch@school.ru', pg_temp.meta('{"name":"Анна Завуч"}')),
  (:'u1', 'u1@x.ru', pg_temp.meta('{"name":"Учитель Один"}')),
  (:'u2', 'u2@x.ru', pg_temp.meta('{"name":"Учитель Два"}')),
  (:'s1', 's1@x.ru', pg_temp.meta('{"role":"student","name":"Ученик Секретов","birth_year":2000}')),
  (:'s2', 's2@x.ru', pg_temp.meta('{"role":"student","name":"Ученица Тайнова","birth_year":2000}'));
update public.profiles set role = 'admin' where user_id = :'adm';

/* ── 1. Заявка на пилот ───────────────────────────────────────── */

set role anon;
select set_config('request.headers', '{"x-forwarded-for": "10.0.0.1, 203.0.113.9"}', false);
select pg_temp.ok(public.shkola_zayavka(' Школа № 5 ', 'Завуч', 'Анна', ' Zavuch@School.RU ', '+7 (900) 123-45-67',
                    'Две параллели 11-х', true, '02.12.2026', '', :'a1', '{"source":"vk"}') ->> 'ok' = 'true',
  'заявка не принята');
select pg_temp.fails($q$select public.shkola_zayavka('Школа', 'Завуч', 'Анна', 'a@b.ru', null, null, false, '02.12.2026')$q$,
  'consent_required');
select pg_temp.fails($q$select public.shkola_zayavka('Школа', 'Завуч', 'Анна', 'a@b.ru', null, null, true, '11.11.2026')$q$,
  'outdated_documents');
select pg_temp.fails($q$select public.shkola_zayavka('', 'Завуч', 'Анна', 'a@b.ru', null, null, true, '02.12.2026')$q$,
  'bad_shkola');
select pg_temp.fails($q$select public.shkola_zayavka('Школа', '', 'Анна', 'a@b.ru', null, null, true, '02.12.2026')$q$,
  'bad_dolzhnost');
select pg_temp.fails($q$select public.shkola_zayavka('Школа', 'Завуч', '', 'a@b.ru', null, null, true, '02.12.2026')$q$,
  'bad_imya');
select pg_temp.fails($q$select public.shkola_zayavka('Школа', 'Завуч', 'Анна', 'не почта', null, null, true, '02.12.2026')$q$,
  'bad_email');
select pg_temp.fails($q$select public.shkola_zayavka('Школа', 'Завуч', 'Анна', 'a@b.ru', 'звоните', null, true, '02.12.2026')$q$,
  'bad_telefon');
select pg_temp.fails($q$select public.shkola_zayavka('Школа', 'Завуч', 'Анна', 'a@b.ru', null, repeat('я', 1001), true, '02.12.2026')$q$,
  'bad_kommentariy');
-- Honeypot: ответ как обычно, но ничего не записано.
select pg_temp.ok(public.shkola_zayavka('Бот', 'Бот', 'Бот', 'bot@x.ru', null, null, true, '02.12.2026', 'http://spam')
                  ->> 'ok' = 'true', 'honeypot выдал себя');
-- Таблицы и служебные функции закрыты.
select pg_temp.fails('select count(*) from public.shkoly_zayavki', 'permission denied');
select pg_temp.fails('select count(*) from public.shkola_priglasheniya', 'permission denied');
select pg_temp.fails('select * from public.shkoly_zayavki_zabrat(5)', 'permission denied');
select pg_temp.fails('select * from public.shkola_priglasheniya_zabrat(5)', 'permission denied');
select pg_temp.fails('select public.admin_shkoly_zayavki()', 'permission denied');
select pg_temp.fails('select public.moya_shkola()', 'permission denied');
reset role;

select pg_temp.ok((select count(*) from public.shkoly_zayavki) = 1, 'записалось не то число заявок');
select pg_temp.ok((select shkola = 'Школа № 5' and email = 'zavuch@school.ru' and telefon = '+7 (900) 123-45-67'
                          and soglasie_versiya = '2026-12-02' and host(ip) = '203.0.113.9' and utm_source = 'vk'
                          and status = 'novaya' and pismo_nuzhno_s is not null
                     from public.shkoly_zayavki), 'заявка записана не так');
select pg_temp.ok(exists (select 1 from public.events where event = 'school_lead' and anon_id = :'a1'),
  'нет события school_lead');

-- Форму увидели — событие с сайта принимается.
set role anon;
select public.track('school_form_open', :'a1', '{}', '{}', null, 'mobile', '/dlya-shkol/');
reset role;
select pg_temp.ok(exists (select 1 from public.events where event = 'school_form_open' and anon_id = :'a1'),
  'нет события school_form_open');

-- Лимит: пять заявок в час с одного адреса.
set role anon;
select set_config('request.headers', '{"x-forwarded-for": "198.51.100.7"}', false);
select public.shkola_zayavka('Школа ' || i, 'Учитель', 'Имя', 'l' || i || '@x.ru', null, null, true, '2026-12-02')
  from generate_series(1, 5) i;
select pg_temp.fails($q$select public.shkola_zayavka('Школа 6', 'Учитель', 'Имя', 'l6@x.ru', null, null, true, '2026-12-02')$q$,
  'too_many');
reset role;
delete from public.shkoly_zayavki where email like 'l_@x.ru';

/* ── 2. Письмо о заявке — администраторам сайта ───────────────── */

set role service_role;
select pg_temp.ok((select count(*) = 1 and bool_and(komu = array['owner@x.ru'] and telefon is not null)
                     from public.shkoly_zayavki_zabrat(10)), 'письмо о заявке: не тот адресат или не та заявка');
select pg_temp.ok((select count(*) from public.shkoly_zayavki_zabrat(10)) = 0, 'заявку забрали дважды');
select public.shkoly_zayavka_itog((select id from public.shkoly_zayavki limit 1), true);
select pg_temp.ok((select count(*) from public.shkoly_zayavki_zabrat(10)) = 0, 'повтор раньше 15 минут');
reset role;
update public.shkoly_zayavki set pismo_nuzhno_s = now() - interval '1 second';
set role service_role;
select pg_temp.ok((select count(*) from public.shkoly_zayavki_zabrat(10)) = 1, 'повтор не забран');
reset role;

select id as zid from public.shkoly_zayavki limit 1 \gset

/* ── 3. Администратор сайта открывает пилот ───────────────────── */

set role authenticated;
select pg_temp.as_user(:'u1');
select pg_temp.fails('select public.admin_shkoly_zayavki()', 'tolko_admin');
select pg_temp.fails(format('select public.admin_shkola_pilot(%s)', :zid), 'tolko_admin');
select pg_temp.fails(format('select public.admin_shkola_zayavka(%s, ''otkaz'')', :zid), 'tolko_admin');
select pg_temp.as_user(:'adm');
select pg_temp.ok(jsonb_array_length(public.admin_shkoly_zayavki()) = 1
                  and public.admin_shkoly_zayavki() -> 0 ->> 'email' = 'zavuch@school.ru', 'список заявок');
select public.admin_shkola_zayavka(:zid, 'v_rabote', 'Созвон в пятницу');
select pg_temp.fails(format('select public.admin_shkola_zayavka(%s, ''nepoyatno'')', :zid), 'bad_status');
select pg_temp.fails(format('select public.admin_shkola_pilot(%s, 0)', :zid), 'bad_dney');
select pg_temp.ok(public.admin_shkola_pilot(:zid) ->> 'nazvanie' = 'Школа № 5', 'пилот не открыт');
select pg_temp.ok((public.admin_shkoly_zayavki() -> 0 ->> 'status') = 'pilot'
                  and (public.admin_shkoly_zayavki() -> 0 -> 'pilot' ->> 'priglasheno')::int = 1,
  'заявка не в статусе «пилот» или нет приглашения');
reset role;
select pg_temp.ok((select pilot_do > now() + interval '13 days' and pilot_do < now() + interval '15 days'
                     from public.shkoly), 'пилот не на две недели');
select pg_temp.ok((select rol = 'admin' and email = 'zavuch@school.ru' and pismo_nuzhno_s is not null
                     from public.shkola_priglasheniya), 'нет приглашения завуча');

-- Письмо-приглашение забирает только сервер, один раз.
set role service_role;
select kod as kz from public.shkola_priglasheniya_zabrat(10) \gset
select pg_temp.ok(length(:'kz') = 64, 'в письме нет кода');
select pg_temp.ok((select count(*) from public.shkola_priglasheniya_zabrat(10)) = 0, 'приглашение забрали дважды');
reset role;

/* ── 4. Завуч принимает приглашение ───────────────────────────── */

set role anon;
select pg_temp.ok(public.shkola_priglashenie(:'kz') ->> 'shkola' = 'Школа № 5'
                  and public.shkola_priglashenie(:'kz') ->> 'rol' = 'admin', 'страница приглашения без входа');
select pg_temp.ok(public.shkola_priglashenie(repeat('0', 64)) ->> 'prichina' = 'net', 'чужой код');
select pg_temp.ok(public.shkola_priglashenie('x'' or 1=1 --') ->> 'prichina' = 'net', 'кривой код');
select pg_temp.fails(format('select public.shkola_prinyat(%L)', :'kz'), 'permission denied');
reset role;

set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.fails(format('select public.shkola_prinyat(%L)', :'kz'), 'nuzhen_uchitel');
select pg_temp.as_user(:'zav');
select pg_temp.ok(public.moya_shkola() is null, 'школа до приглашения');
select pg_temp.ok(public.shkola_prinyat(:'kz') ->> 'rol' = 'admin', 'завуч не принял');
-- Повтор той же ссылкой тем же человеком — не ошибка.
select pg_temp.ok(public.shkola_prinyat(:'kz') ->> 'rol' = 'admin', 'повтор принятия');
select pg_temp.ok((public.moy_dostup() ->> 'tarif') = 'repetitor', 'у завуча нет тарифа «Учитель»');
select pg_temp.ok((public.moya_shkola() ->> 'rol') = 'admin', 'завуч не администратор школы');
select pg_temp.as_user(:'u2');
select pg_temp.fails(format('select public.shkola_prinyat(%L)', :'kz'), 'ispolzovano');
reset role;
select pg_temp.ok(exists (select 1 from public.events where event = 'school_join' and user_id = :'zav'),
  'нет события school_join');

/* ── 5. Завуч приглашает учителей ─────────────────────────────── */

set role authenticated;
select pg_temp.as_user(:'u1');
select pg_temp.fails('select public.shkola_priglasit(''u2@x.ru'')', 'tolko_admin_shkoly');
select pg_temp.as_user(:'zav');
select pg_temp.fails('select public.shkola_priglasit(''не почта'')', 'bad_email');
select pg_temp.fails('select public.shkola_priglasit(''zavuch@school.ru'')', 'uzhe_v_shkole');
select public.shkola_priglasit(' U1@x.ru ');
select public.shkola_priglasit('u1@x.ru');
select public.shkola_priglasit('u2@x.ru');
select public.shkola_priglasit('kto-to@x.ru');
select pg_temp.ok(jsonb_array_length(public.moya_shkola() -> 'priglasheniya') = 3,
  'повторное приглашение не заменило прежнее');
select public.shkola_priglashenie_otozvat(
  ((public.moya_shkola() -> 'priglasheniya') -> 0 ->> 'id')::uuid);
reset role;
select pg_temp.ok((select count(*) from public.shkola_priglasheniya
                    where otozvano_at is null and used_at is null) = 2, 'отзыв приглашения');

set role service_role;
create temp table pr as select * from public.shkola_priglasheniya_zabrat(10);
reset role;
select pg_temp.ok((select count(*) from pr) = 2 and (select bool_and(shkola = 'Школа № 5' and kto = 'Анна Завуч') from pr),
  'письма приглашений: не те');
select kod as k1 from pr where email = 'u1@x.ru' \gset
select kod as k2 from pr where email = 'u2@x.ru' \gset

set role authenticated;
select pg_temp.as_user(:'u1');
select public.shkola_prinyat(:'k1');
select pg_temp.ok((public.moya_shkola() ->> 'rol') = 'uchitel', 'учитель не в школе');
select pg_temp.ok(public.moya_shkola() -> 'uchitelya' is null and public.moya_shkola() -> 'klassy' is null,
  'учитель видит сводку школы');
select pg_temp.ok((public.moy_dostup() ->> 'tarif') = 'repetitor', 'у учителя нет доступа на пилот');
select pg_temp.as_user(:'u2');
select public.shkola_prinyat(:'k2');
reset role;

/* ── 6. Классы и ДЗ учителя — сводка завуча ───────────────────── */

insert into public.tutor_students (tutor_id, user_id) values (:'u1', :'s1'), (:'u1', :'s2');
insert into public.classes (id, tutor_id, name) values ('d1000000-0000-0000-0000-000000000000', :'u1', '11 «А»');
insert into public.class_members (class_id, user_id) values
  ('d1000000-0000-0000-0000-000000000000', :'s1'), ('d1000000-0000-0000-0000-000000000000', :'s2');
insert into public.homework2 (id, tutor_id, title, status, published_at)
values ('e1000000-0000-0000-0000-000000000000', :'u1', 'Проценты', 'published', now()),
       ('e2000000-0000-0000-0000-000000000000', :'u1', 'Черновик', 'draft', null);
insert into public.homework2_targets (homework_id, class_id)
values ('e1000000-0000-0000-0000-000000000000', 'd1000000-0000-0000-0000-000000000000');
insert into public.homework2_recipients (homework_id, user_id, submitted_at) values
  ('e1000000-0000-0000-0000-000000000000', :'s1', now()),
  ('e1000000-0000-0000-0000-000000000000', :'s2', null);
insert into public.ege_tasks (no, name) values (1, 'Планиметрия') on conflict do nothing;
insert into public.homework2_items (id, homework_id, position, kind, task_no, title)
values ('f1000000-0000-0000-0000-000000000000', 'e1000000-0000-0000-0000-000000000000', 1, 'trenazher', 1, 'Тренажёр');
insert into public.homework2_tasks (id, homework_id, item_id, position, kind, task_ref, question_html)
select ('f2000000-0000-0000-0000-00000000000' || i)::uuid, 'e1000000-0000-0000-0000-000000000000',
       'f1000000-0000-0000-0000-000000000000', i, 'proc', 'proc|' || i, '<p>Задача</p>'
  from generate_series(1, 4) i;
-- Ученик 1: 3 верно из 4; ученик 2: 1 неверно, 1 открыта.
insert into public.homework2_answers (task_id, user_id, homework_id, state) values
  ('f2000000-0000-0000-0000-000000000001', :'s1', 'e1000000-0000-0000-0000-000000000000', 'right'),
  ('f2000000-0000-0000-0000-000000000002', :'s1', 'e1000000-0000-0000-0000-000000000000', 'right'),
  ('f2000000-0000-0000-0000-000000000003', :'s1', 'e1000000-0000-0000-0000-000000000000', 'right'),
  ('f2000000-0000-0000-0000-000000000004', :'s1', 'e1000000-0000-0000-0000-000000000000', 'wrong'),
  ('f2000000-0000-0000-0000-000000000001', :'s2', 'e1000000-0000-0000-0000-000000000000', 'wrong'),
  ('f2000000-0000-0000-0000-000000000002', :'s2', 'e1000000-0000-0000-0000-000000000000', 'open');

set role authenticated;
select pg_temp.as_user(:'zav');
create temp table sv as select public.moya_shkola() as v;
reset role;
select pg_temp.ok((select jsonb_array_length(v -> 'uchitelya') = 3 from sv), 'не все учителя в сводке');
select pg_temp.ok((select x ->> 'imya' = 'Учитель Один' and (x ->> 'klassov')::int = 1 and (x ->> 'uchenikov')::int = 2
                          and (x ->> 'rabot')::int = 1
                     from sv, jsonb_array_elements(v -> 'uchitelya') x where x ->> 'email' = 'u1@x.ru'),
  'сводка учителя');
select pg_temp.ok((select jsonb_array_length(v -> 'klassy') = 1 from sv), 'классы');
select pg_temp.ok((select k ->> 'klass' = '11 «А»' and (k ->> 'uchenikov')::int = 2 and (k ->> 'rabot')::int = 1
                          and (k ->> 'sdano')::int = 50 and (k ->> 'verno')::int = 60
                     from sv, jsonb_array_elements(v -> 'klassy') k), 'результаты класса: сдано 50 %, верно 60 %');
select pg_temp.ok((select jsonb_array_length(v -> 'raboty') = 1 from sv), 'черновик попал в выданные');
select pg_temp.ok((select r ->> 'nazvanie' = 'Проценты' and (r ->> 'poluchateley')::int = 2 and (r ->> 'sdali')::int = 1
                          and (r ->> 'verno')::int = 60 and r -> 'klassy' = '["11 «А»"]'
                     from sv, jsonb_array_elements(v -> 'raboty') r), 'выданная работа');
-- Ни имён, ни почты учеников в сводке нет.
select pg_temp.ok((select v::text not like '%Секретов%' and v::text not like '%Тайнова%'
                          and v::text not like '%s1@x.ru%' from sv), 'в сводке завуча — данные учеников');

-- Ученики учителя школы получают доступ через тариф учителя.
set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.ok((public.moy_dostup() ->> 'cherez') = 'uchitel', 'ученик учителя школы без доступа');
select pg_temp.fails('select public.shkola_priglasit(''x@x.ru'')', 'tolko_admin_shkoly');
select pg_temp.ok(public.moya_shkola() is null, 'ученик видит школу');

/* ── 7. Убрать учителя, продлить пилот ────────────────────────── */

select pg_temp.as_user(:'zav');
select pg_temp.fails(format('select public.shkola_ubrat(%L)', :'zav'), 'sebya_nelzya');
select public.shkola_ubrat(:'u2');
select pg_temp.as_user(:'u2');
select pg_temp.ok(public.moya_shkola() is null, 'убранный учитель всё ещё в школе');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean is false, 'у убранного учителя остался доступ');
-- Второй школы у учителя быть не может.
reset role;
insert into public.shkoly (id, nazvanie, pilot_do) values ('99000000-0000-0000-0000-000000000000', 'Другая', now() + interval '3 days');
insert into public.shkola_priglasheniya (shkola_id, rol, email, kod)
values ('99000000-0000-0000-0000-000000000000', 'uchitel', 'u1@x.ru', repeat('b', 64));
set role authenticated;
select pg_temp.as_user(:'u1');
select pg_temp.fails(format('select public.shkola_prinyat(%L)', repeat('b', 64)), 'drugaya_shkola');

select pg_temp.as_user(:'adm');
select public.admin_shkola_pilot(:zid, 7);
reset role;
select pg_temp.ok((select pilot_do > now() + interval '20 days' from public.shkoly where zayavka_id = :zid),
  'пилот не продлён');
select pg_temp.ok((select bool_and(d.konets = s.pilot_do) from public.tarify_dostup d
                    join public.shkoly s on s.id = d.shkola_id
                   where d.user_id in (:'zav', :'u1')), 'доступ участников не продлён вместе с пилотом');

-- Пилот кончился: приглашения не действуют, новых не создать.
update public.shkoly set pilot_do = now() - interval '1 minute' where zayavka_id = :zid;
update public.tarify_dostup set nachalo = now() - interval '1 hour', konets = now() - interval '1 minute' where shkola_id is not null and konets > now();
set role authenticated;
select pg_temp.as_user(:'zav');
select pg_temp.fails('select public.shkola_priglasit(''new@x.ru'')', 'pilot_zakonchilsya');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean is false, 'доступ после пилота');
reset role;
-- Продлили кончившийся пилот — доступ вернулся участникам, но не убранному.
set role authenticated;
select pg_temp.as_user(:'adm');
select public.admin_shkola_pilot(:zid, 7);
select pg_temp.as_user(:'zav');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean, 'после продления у завуча нет доступа');
select pg_temp.as_user(:'u2');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean is false, 'продление вернуло доступ убранному');
reset role;

/* ── 8. Сроки хранения ───────────────────────────────────────── */

set role authenticated;
select pg_temp.fails('select public.shkoly_ochistit()', 'permission denied');
reset role;
update public.shkoly set pilot_do = now() + interval '1 day' where zayavka_id = :zid;
-- Старая заявка без пилота и давно истёкшее приглашение — удаляются;
-- заявка с идущим пилотом остаётся.
update public.shkoly_zayavki set created_at = now() - interval '13 months';
insert into public.shkoly_zayavki (shkola, dolzhnost, imya, email, soglasie_versiya, created_at)
values ('Старая школа', 'Завуч', 'Имя', 'old@x.ru', '2026-12-02', now() - interval '13 months');
update public.shkola_priglasheniya set expires_at = now() - interval '31 days' where email = 'kto-to@x.ru';
set role service_role;
select pg_temp.ok(public.shkoly_ochistit() = 2, 'очистка: не то число строк');
reset role;
select pg_temp.ok((select count(*) from public.shkoly_zayavki) = 1
                  and exists (select 1 from public.shkoly_zayavki where id = :zid), 'удалена заявка с пилотом');
select pg_temp.ok(not exists (select 1 from public.shkola_priglasheniya where email = 'kto-to@x.ru'),
  'истёкшее приглашение не удалено');

select 'Школы: все проверки прошли' as itog;
