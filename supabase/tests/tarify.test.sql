-- Проверка supabase/migrations/20261130120000_tarify.sql (docs/tarify-oplata.md):
-- доступ по тарифам, пробный доступ, доступ ученика за счёт учителя,
-- конец срока закрывает сразу, платёж с ценой базы и проведение только
-- сервером; чужое не видно, писать в таблицы напрямую нельзя.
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

\set t1 'b1000000-0000-0000-0000-000000000000'
\set t2 'b2000000-0000-0000-0000-000000000000'
\set s1 'c1000000-0000-0000-0000-000000000000'
\set s2 'c2000000-0000-0000-0000-000000000000'
\set s3 'c3000000-0000-0000-0000-000000000000'

insert into vault.secrets (name, secret)
values ('allowed_emails', 't1@x.ru,t2@x.ru,s1@x.ru,s2@x.ru,s3@x.ru,'
  || (select string_agg('m' || i || '@x.ru', ',') from generate_series(1, 30) i));
insert into auth.users (id, email, raw_user_meta_data) values
  (:'t1', 't1@x.ru', pg_temp.meta('{"name":"Учитель 1"}')),
  (:'t2', 't2@x.ru', pg_temp.meta('{"name":"Учитель 2"}')),
  (:'s1', 's1@x.ru', pg_temp.meta('{"role":"student","name":"Ученик 1","birth_year":2000}')),
  (:'s2', 's2@x.ru', pg_temp.meta('{"role":"student","name":"Ученик 2","birth_year":2000}')),
  (:'s3', 'S3@x.ru', pg_temp.meta('{"role":"student","name":"Ученик 3","birth_year":2000}'));
insert into public.tutor_students (tutor_id, user_id) values (:'t1', :'s1'), (:'t2', :'s2');

/* ── 0. Один тариф: флаги выключены (миграция …_tarif_odin.sql) ── */

select pg_temp.ok(public.tarif_tsena('uchenik', 'd30', date '2026-12-01') = 890, 'один тариф: 30 дней');
select pg_temp.ok(public.tarif_tsena('uchenik', 'ege', date '2026-12-01') = 3490
                  and public.tarif_tsena('repetitor', 'ege', date '2027-05-20') = 3490,
  'один тариф: до ЕГЭ — 3 490 и для ученика, и для учителя, без ступеней');
select pg_temp.ok(public.tarif_tsena('repetitor', 'ege', date '2027-06-01') is null, 'один тариф: до ЕГЭ в июне не продаётся');
set role authenticated;
select pg_temp.as_user(:'s3');
select pg_temp.ok((public.moy_dostup() ->> 'probnyy_mozhno')::boolean = false, 'пробный предложен без флага');
select pg_temp.fails('select public.probnyy_nachat()', 'probnyy_vyklyuchen');
select pg_temp.fails('select public.admin_flag(''trial_7_days'', true)', 'tolko_admin');
select pg_temp.fails('select count(*) from public.flagi', 'permission denied');
reset role;

-- Дальше — прежние механизмы с включёнными флагами: они должны работать
-- как раньше.
update public.flagi set vkl = true;

/* ── 1. Цены базы ───────────────────────────────────────────────── */

select pg_temp.ok(public.tarif_tsena('uchenik', 'd30', date '2026-12-01') = 890, 'ученик 30 дней');
select pg_temp.ok(public.tarif_tsena('repetitor', 'd30', date '2026-12-01') = 890, 'учитель 30 дней');
select pg_temp.ok(public.tarif_tsena('uchenik', 'ege', date '2026-12-01') = 1990, 'ученик до ЕГЭ, декабрь');
select pg_temp.ok(public.tarif_tsena('repetitor', 'ege', date '2027-03-15') = 2990, 'учитель до ЕГЭ, март');
select pg_temp.ok(public.tarif_tsena('uchenik', 'ege', date '2027-06-01') is null, 'до ЕГЭ в июне не продаётся');
select pg_temp.ok(public.tarif_tsena('probnyy', 'd30', date '2026-12-01') is null, 'пробный не продаётся');

/* ── 2. Без тарифа доступа нет; пробный — один раз ─────────────── */

set role authenticated;
select pg_temp.as_user(:'s3');
select pg_temp.ok(public.moy_dostup() = '{"est": false, "admin": false, "probnyy_mozhno": true}', 'без тарифа');
select pg_temp.ok(public.probnyy_nachat() ->> 'tarif' = 'probnyy', 'пробный начался');
select pg_temp.ok((public.moy_dostup() ->> 'do')::timestamptz between now() + interval '7 days' - interval '1 minute'
                                                              and now() + interval '7 days', 'пробный на 7 дней');
select pg_temp.fails('select public.probnyy_nachat()', 'probnyy_uzhe_byl');

-- Писать в таблицы напрямую нельзя.
select pg_temp.fails($q$insert into public.tarify_dostup (user_id, tarif, konets, istochnik)
  values ('c3000000-0000-0000-0000-000000000000', 'uchenik', now() + interval '1 year', 'admin')$q$,
  'permission denied');
select pg_temp.fails($q$update public.tarify_dostup set konets = now() + interval '1 year'$q$, 'permission denied');
select pg_temp.fails($q$update public.platezhi set status = 'oplachen'$q$, 'permission denied');
-- Провести платёж и выдать доступ сам себе нельзя.
select pg_temp.fails('select public.oplata_provesti(1, 390)', 'permission denied');
select pg_temp.fails('select public.dostup_dobavit(auth.uid(), ''uchenik'', ''ege'', ''admin'')', 'permission denied');
select pg_temp.fails('select public.admin_vydat_dostup(''s3@x.ru'', ''ege'')', 'tolko_admin');
reset role;

-- Конец пробного — доступ закрыт сразу.
update public.tarify_dostup set nachalo = now() - interval '8 days', konets = now() - interval '1 second'
 where user_id = :'s3';
set role authenticated;
select pg_temp.as_user(:'s3');
select pg_temp.ok(public.moy_dostup() = '{"est": false, "admin": false, "probnyy_mozhno": false}', 'пробный кончился — закрыто');
reset role;

/* ── 3. Платёж: цена базы, проведение сервером, повтор ─────────── */

set role authenticated;
select pg_temp.as_user(:'s1');
select public.oplata_sozdat('d30') as p1 \gset
select pg_temp.ok((:'p1'::jsonb ->> 'summa')::numeric = 890, 'цена из базы');
select pg_temp.ok(:'p1'::jsonb ->> 'tarif' = 'uchenik', 'тариф по роли');
select pg_temp.ok(:'p1'::jsonb ->> 'email' = 's1@x.ru', 'почта для чека');
select pg_temp.fails('select public.oplata_sozdat(''god'')', 'srok_ne_prodaetsya');
select pg_temp.ok(public.moy_platezh((:'p1'::jsonb ->> 'inv')::bigint) ->> 'status' = 'sozdan', 'счёт создан');
-- Чужой платёж не виден.
select pg_temp.as_user(:'s2');
select pg_temp.ok(public.moy_platezh((:'p1'::jsonb ->> 'inv')::bigint) is null, 'чужой платёж виден');
reset role;

set role service_role;
select pg_temp.fails(format('select public.oplata_provesti(%s, 1)', :'p1'::jsonb ->> 'inv'), 'summa_ne_ta');
select pg_temp.ok(public.oplata_provesti((:'p1'::jsonb ->> 'inv')::bigint, 890) = '{"ok": true, "povtor": false}',
  'платёж проведён');
select pg_temp.ok(public.oplata_provesti((:'p1'::jsonb ->> 'inv')::bigint, 890.00) = '{"ok": true, "povtor": true}',
  'повтор уведомления');
select pg_temp.fails('select public.oplata_provesti(999999, 390)', 'net_platezha');
reset role;
select pg_temp.ok((select count(*) from public.tarify_dostup where user_id = :'s1') = 1, 'повтор дал второй срок');

set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.ok(public.moy_dostup() ->> 'tarif' = 'uchenik' and public.moy_dostup() ->> 'cherez' = 'sam',
  'доступ ученика');
-- Продление: новый срок с конца прежнего.
select public.oplata_sozdat('d30') as p2 \gset
reset role;
set role service_role;
select public.oplata_provesti((:'p2'::jsonb ->> 'inv')::bigint, 890);
reset role;
select pg_temp.ok((select max(konets) - min(nachalo) from public.tarify_dostup where user_id = :'s1')
                  between interval '60 days' - interval '1 minute' and interval '60 days',
  'продление не с конца прежнего срока');

/* ── 4. Ученик за счёт учителя ─────────────────────────────────── */

-- Пробный учителя ученикам доступа не даёт.
set role authenticated;
select pg_temp.as_user(:'t2');
select public.probnyy_nachat();
select pg_temp.as_user(:'s2');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean = false, 'пробный учителя открыл ученику');

select pg_temp.as_user(:'t2');
select public.oplata_sozdat('ege') as p3 \gset
select pg_temp.ok((:'p3'::jsonb ->> 'tarif') = 'repetitor', 'учитель покупает «Учитель»');
reset role;
set role service_role;
select public.oplata_provesti((:'p3'::jsonb ->> 'inv')::bigint, (:'p3'::jsonb ->> 'summa')::numeric);
reset role;

set role authenticated;
select pg_temp.as_user(:'t2');
select pg_temp.ok(public.moy_dostup() ->> 'tarif' = 'repetitor', 'платный важнее пробного');
select pg_temp.ok((public.moy_dostup() ->> 'do')::timestamptz = public.tarif_do_ege(), 'до ЕГЭ — до 30 июня');
select pg_temp.as_user(:'s2');
select pg_temp.ok(public.moy_dostup() ->> 'cherez' = 'uchitel' and public.moy_dostup() ->> 'uchitel' = 'Учитель 2',
  'ученик учителя получил доступ');
-- Ученик другого учителя — нет.
select pg_temp.as_user(:'s3');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean = false, 'чужой ученик получил доступ');
reset role;

-- Тариф учителя — первым 30 ученикам: 31-й (позже всех) без доступа.
reset role;
insert into auth.users (id, email, raw_user_meta_data)
select ('a0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid, 'm' || i || '@x.ru',
       pg_temp.meta(jsonb_build_object('role', 'student', 'name', 'М' || i, 'birth_year', 2000))
  from generate_series(1, 30) i;
insert into public.tutor_students (tutor_id, user_id, linked_at)
select :'t2', ('a0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid, now() + i * interval '1 minute'
  from generate_series(1, 30) i;
set role authenticated;
select pg_temp.as_user(:'s2');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean, 'первый ученик без доступа');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000029');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean, '30-й ученик без доступа');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000030');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean = false, '31-й ученик получил доступ');
reset role;
-- Один ушёл — место освободилось.
update public.tutor_students set ended_at = now()
 where tutor_id = :'t2' and user_id = 'a0000000-0000-0000-0000-000000000001';
set role authenticated;
select pg_temp.as_user('a0000000-0000-0000-0000-000000000030');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean, 'место не освободилось');
reset role;

-- Учитель перестал вести ученика — доступ закрыт.
update public.tutor_students set ended_at = now() where tutor_id = :'t2' and user_id = :'s2';
set role authenticated;
select pg_temp.as_user(:'s2');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean = false, 'связь кончилась, доступ остался');
reset role;
update public.tutor_students set ended_at = null where tutor_id = :'t2' and user_id = :'s2';

-- Срок учителя кончился — у ученика закрыто сразу.
update public.tarify_dostup set konets = now() - interval '1 second', nachalo = now() - interval '1 day'
 where user_id = :'t2';
set role authenticated;
select pg_temp.as_user(:'s2');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean = false, 'срок учителя кончился, у ученика открыто');
reset role;

/* ── 5. Администратор выдаёт доступ по почте ───────────────────── */

update public.profiles set role = 'admin' where user_id = :'t1';
set role authenticated;
select pg_temp.as_user(:'t1');
select pg_temp.ok((public.moy_dostup() ->> 'admin')::boolean, 'администратор не отмечен');
select pg_temp.ok(public.admin_vydat_dostup(' s3@X.ru ', 'd30') ->> 'tarif' = 'uchenik', 'выдача по почте');
select pg_temp.fails('select public.admin_vydat_dostup(''net@x.ru'', ''d30'')', 'net_akkaunta');
select pg_temp.as_user(:'s3');
select pg_temp.ok(public.moy_dostup() ->> 'tarif' = 'uchenik', 'выданный доступ не виден');
-- Свои строки видно, чужие — нет.
select pg_temp.ok((select count(*) from public.tarify_dostup) = 2, 'видно чужие сроки');
select pg_temp.ok((select count(*) from public.platezhi) = 0, 'видно чужие платежи');
reset role;

-- Аноним ничего не вызывает.
set role anon;
select pg_temp.fails('select public.moy_dostup()', 'permission denied');
select pg_temp.fails('select public.oplata_sozdat(''d30'')', 'permission denied');
reset role;

/* ── Акцепт оферты (…_tarif_odin.sql) ──────────────────────────── */

set role authenticated;
select pg_temp.as_user(:'s3');
select public.oplata_sozdat('ege') as pa \gset
-- Записать акцепт сам себе нельзя: только сервер оплаты.
select pg_temp.fails(format('select public.oferta_akcept(%s, ''02.12.2026'', null)', :'pa'::jsonb ->> 'inv'),
  'permission denied');
select pg_temp.fails('insert into public.offer_acceptances (user_id, email, platezh_id, tarif, srok, summa, versiya) values (auth.uid(), ''x'', 1, ''uchenik'', ''d30'', 1, ''02.12.2026'')',
  'permission denied');
reset role;
set role service_role;
select pg_temp.ok(public.oferta_akcept((:'pa'::jsonb ->> 'inv')::bigint, '02.12.2026', '203.0.113.5') is not null,
  'акцепт не записан');
-- Повтор того же счёта — без второй записи.
select pg_temp.ok(public.oferta_akcept((:'pa'::jsonb ->> 'inv')::bigint, '02.12.2026', '203.0.113.5') is null,
  'акцепт записан дважды');
select pg_temp.fails('select public.oferta_akcept(999999, ''02.12.2026'', null)', 'net_platezha');
select pg_temp.fails(format('select public.oferta_akcept(%s, ''2 декабря'', null)', :'pa'::jsonb ->> 'inv'),
  'check');
reset role;
-- Сумма — из счёта (лесенка в этих проверках включена), почта — из аккаунта.
select pg_temp.ok((select a.versiya = '02.12.2026' and host(a.ip) = '203.0.113.5' and a.summa = p.summa
                     and a.srok = 'ege' and lower(a.email) = 's3@x.ru'
                     from public.offer_acceptances a join public.platezhi p on p.id = a.platezh_id
                    where a.platezh_id = (:'pa'::jsonb ->> 'inv')::bigint),
  'в акцепте не те редакция, IP, сумма или почта');
-- Видит только свой.
set role authenticated;
select pg_temp.as_user(:'s3');
select pg_temp.ok((select count(*) from public.offer_acceptances) = 1, 'ученик не видит свой акцепт');
select pg_temp.as_user(:'s2');
select pg_temp.ok((select count(*) from public.offer_acceptances) = 0, 'виден чужой акцепт');
reset role;
-- Удалили аккаунт — акцепт остаётся.
delete from auth.users where id = :'s3';
select pg_temp.ok((select count(*) from public.offer_acceptances where user_id = :'s3') = 1,
  'акцепт пропал вместе с аккаунтом');

/* ── Брошенная оплата: письмо через час (…_oplata_napominanie.sql) ── */

\set m1 'd1000000-0000-0000-0000-000000000000'
\set m2 'd2000000-0000-0000-0000-000000000000'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'m1', 'm1@x.ru', pg_temp.meta('{"role":"student","name":"Бросил 1"}')),
  (:'m2', 'm2@x.ru', pg_temp.meta('{"role":"student","name":"Бросил 2"}'));

set role authenticated;
select pg_temp.as_user(:'m1');
select (public.oplata_sozdat('ege') ->> 'inv')::bigint as b1 \gset
select pg_temp.fails('select * from public.oplata_napominaniya_zabrat(5)', 'permission denied');
select pg_temp.fails(format('select public.oplata_napominanie_itog(%s, true)', :'b1'), 'permission denied');
reset role;

-- Свежий счёт — рано.
set role service_role;
select pg_temp.ok((select count(*) from public.oplata_napominaniya_zabrat(10)) = 0,
  'напоминание раньше часа');
reset role;

update public.platezhi set created_at = now() - interval '2 hours' where id = :b1;
set role service_role;
select pg_temp.ok((select array_agg(inv) from public.oplata_napominaniya_zabrat(10)) = array[:b1::bigint],
  'через час нет напоминания о брошенном счёте');
select pg_temp.ok((select count(*) from public.oplata_napominaniya_zabrat(10)) = 0,
  'напоминание о счёте ушло дважды');
reset role;
select pg_temp.ok((select count(*) from public.events where user_id = :'m1' and event = 'payment_fail'
                     and props ->> 'vid' = 'brosheno' and (props ->> 'inv')::bigint = :b1) = 1,
  'нет события payment_fail о брошенной оплате');

-- Временный сбой почты — повтор позже, событие второй раз не пишется.
set role service_role;
select public.oplata_napominanie_itog(:b1, true);
select pg_temp.ok((select count(*) from public.oplata_napominaniya_zabrat(10)) = 0,
  'повтор раньше 15 минут');
reset role;
update public.platezhi set napominanie_povtor_s = now() - interval '1 second' where id = :b1;
set role service_role;
select pg_temp.ok((select count(*) from public.oplata_napominaniya_zabrat(10)) = 1, 'повтора нет');
reset role;
select pg_temp.ok((select count(*) from public.events where user_id = :'m1' and event = 'payment_fail') = 1,
  'событие брошенной оплаты записано дважды');

-- Второй: два брошенных счёта — напоминание только о последнем; оплатил
-- другой счёт — напоминания нет; неделя — не чаще раза.
set role authenticated;
select pg_temp.as_user(:'m2');
select (public.oplata_sozdat('d30') ->> 'inv')::bigint as c1 \gset
select (public.oplata_sozdat('ege') ->> 'inv')::bigint as c2 \gset
reset role;
update public.platezhi set created_at = now() - interval '3 hours' where id = :c1;
update public.platezhi set created_at = now() - interval '2 hours' where id = :c2;
update public.platezhi set status = 'oplachen', oplachen_at = now() where id = :c2;
set role service_role;
select pg_temp.ok((select count(*) from public.oplata_napominaniya_zabrat(10)) = 0,
  'напоминание после оплаты');
reset role;
update public.platezhi set status = 'sozdan', oplachen_at = null where id = :c2;
set role service_role;
select pg_temp.ok((select array_agg(inv) from public.oplata_napominaniya_zabrat(10)) = array[:c2::bigint],
  'напоминание не о последнем счёте');
reset role;
set role authenticated;
select pg_temp.as_user(:'m2');
select (public.oplata_sozdat('ege') ->> 'inv')::bigint as c3 \gset
reset role;
update public.platezhi set created_at = now() - interval '90 minutes' where id = :c3;
set role service_role;
select pg_temp.ok((select count(*) from public.oplata_napominaniya_zabrat(10)) = 0,
  'второе напоминание за неделю');
reset role;
-- Старше двух суток — не напоминаем.
update public.platezhi set napominanie_at = now() - interval '8 days' where id = :c2;
update public.platezhi set created_at = now() - interval '3 days' where id = :c3;
set role service_role;
select pg_temp.ok((select count(*) from public.oplata_napominaniya_zabrat(10)) = 0,
  'напоминание о счёте трёхдневной давности');
reset role;

/* ── Промокоды и письмо «Оплата получена» (…_promokody.sql) ───── */

-- Один тариф, как на сайте сейчас: флаги выключены.
update public.flagi set vkl = false;

set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.fails('select public.admin_promokod(''ZIMA'', now() + interval ''1 day'', 20)', 'tolko_admin');
select pg_temp.fails('select public.admin_promokody()', 'tolko_admin');
select pg_temp.fails('select * from public.promokody', 'permission denied');
select pg_temp.as_user(:'t1');
select pg_temp.ok(public.admin_promokod(' zima ', now() + interval '1 day', 20) ->> 'kod' = 'ZIMA',
  'код не приведён к заглавным');
select public.admin_promokod('RUB300', now() + interval '1 day', null, 300, 1, array['d30']);
select public.admin_promokod('STARYY', now() - interval '1 minute', 10);
select pg_temp.fails('select public.admin_promokod(''DVA'', now() + interval ''1 day'', 10, 100)',
  'violates check constraint');
select pg_temp.fails('select public.admin_promokod(''x'', now() + interval ''1 day'', 10)',
  'violates check constraint');
select pg_temp.ok((select count(*) from public.admin_promokody()) = 3, 'список кодов администратора');
select pg_temp.as_user(:'s1');
select pg_temp.ok(public.promokod_proverit('zima', 'ege') @> '{"ok": true, "summa": 2792, "bez": 3490}',
  '20% от 3 490');
select pg_temp.ok(public.promokod_proverit('staryy', 'd30') @> '{"ok": false, "prichina": "istek"}', 'срок кода истёк');
select pg_temp.ok(public.promokod_proverit('net-takogo', 'd30') @> '{"ok": false, "prichina": "net"}', 'нет кода');
select pg_temp.ok(public.promokod_proverit('RUB300', 'ege') @> '{"ok": false, "prichina": "srok"}',
  'код только на месяц');
select pg_temp.ok(public.promokod_proverit('RUB300', 'd30') @> '{"ok": true, "summa": 590}', 'минус 300 ₽');
select pg_temp.fails('select public.oplata_sozdat(''d30'', ''staryy'')', 'promokod_istek');
select public.oplata_sozdat('d30', ' rub300 ') as q1 \gset
select pg_temp.ok((:'q1'::jsonb ->> 'summa')::numeric = 590 and :'q1'::jsonb ->> 'promokod' = 'RUB300',
  'счёт по цене со скидкой');
select pg_temp.ok((public.oplata_sozdat('d30', '') ->> 'summa')::numeric = 890, 'пустой код — полная цена');
select pg_temp.ok(public.moy_platezh((:'q1'::jsonb ->> 'inv')::bigint) @> '{"promokod": "RUB300", "bez": 890}',
  'страница оплаты видит скидку');
reset role;
set role service_role;
select pg_temp.fails(format('select public.oplata_provesti(%s, 890)', :'q1'::jsonb ->> 'inv'), 'summa_ne_ta');
select public.oplata_provesti((:'q1'::jsonb ->> 'inv')::bigint, 590);
select public.oplata_provesti((:'q1'::jsonb ->> 'inv')::bigint, 590);
reset role;
select pg_temp.ok((select oplat from public.promokody where kod = 'RUB300') = 1, 'оплата по коду не засчитана один раз');
set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.ok(public.promokod_proverit('RUB300', 'd30') @> '{"ok": false, "prichina": "limit"}', 'лимит оплат');
reset role;

-- Письмо-чек: каждый оплаченный счёт — одно письмо, со скидкой и сроком.
set role authenticated;
select pg_temp.fails('select * from public.oplata_cheki_zabrat(5)', 'permission denied');
reset role;
set role service_role;
create temp table cheki as select * from public.oplata_cheki_zabrat(100);
select pg_temp.ok((select count(*) from cheki where inv = (:'q1'::jsonb ->> 'inv')::bigint
                     and summa = 590 and bez = 890 and promokod = 'RUB300' and email = 's1@x.ru'
                     and konets > now()) = 1, 'письмо о счёте по коду');
select pg_temp.ok((select count(*) from cheki where inv = (:'p1'::jsonb ->> 'inv')::bigint) = 1,
  'письмо об обычной оплате');
select pg_temp.ok((select count(*) from public.oplata_cheki_zabrat(100)) = 0, 'второе письмо о том же счёте');
select public.oplata_chek_itog((:'q1'::jsonb ->> 'inv')::bigint, true);
select pg_temp.ok((select count(*) from public.oplata_cheki_zabrat(100)) = 0, 'повтор раньше 15 минут');
reset role;
update public.platezhi set chek_povtor_s = now() - interval '1 minute' where id = (:'q1'::jsonb ->> 'inv')::bigint;
set role service_role;
select pg_temp.ok((select array_agg(inv) from public.oplata_cheki_zabrat(100)) = array[(:'q1'::jsonb ->> 'inv')::bigint],
  'повтор после сбоя почты');
reset role;


/* ── Сверка оплат с Robokassa (…_oplata_sverka.sql) ─────────────── */

set role authenticated;
select pg_temp.as_user(:'s1');
select public.oplata_sozdat('d30') as sv \gset
select pg_temp.fails('select * from public.oplata_na_sverku()', 'permission denied');
reset role;
select (:'sv'::jsonb ->> 'inv')::bigint as sv_inv \gset
update public.platezhi set status = 'sozdan' where id = :sv_inv;
-- Только что созданный счёт ещё не сверяется.
set role service_role;
select pg_temp.ok(not exists (select 1 from public.oplata_na_sverku(100) where inv = :sv_inv), 'сверка сразу после создания');
reset role;
update public.platezhi set created_at = now() - interval '5 minutes' where id = :sv_inv;
set role service_role;
select pg_temp.ok(exists (select 1 from public.oplata_na_sverku(100) where inv = :sv_inv and summa = 890), 'счёт не попал на сверку');
-- Повторно — не раньше чем через 2 минуты.
select pg_temp.ok(not exists (select 1 from public.oplata_na_sverku(100) where inv = :sv_inv), 'сверка без паузы');
reset role;
update public.platezhi set sverka_at = now() - interval '3 minutes' where id = :sv_inv;
set role service_role;
select pg_temp.ok(exists (select 1 from public.oplata_na_sverku(100) where inv = :sv_inv), 'сверка после паузы');
-- Оплаченный и старше 7 дней — не сверяются.
select public.oplata_provesti(:sv_inv, 890);
reset role;
update public.platezhi set sverka_at = null where id = :sv_inv;
set role service_role;
select pg_temp.ok(not exists (select 1 from public.oplata_na_sverku(100) where inv = :sv_inv), 'оплаченный на сверке');
reset role;
update public.platezhi set status = 'sozdan', created_at = now() - interval '8 days', sverka_at = null where id = :sv_inv;
set role service_role;
select pg_temp.ok(not exists (select 1 from public.oplata_na_sverku(100) where inv = :sv_inv), 'старый счёт на сверке');
reset role;

select 'tarify: всё прошло' as itog;
