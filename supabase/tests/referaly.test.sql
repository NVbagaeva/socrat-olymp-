-- Проверка supabase/migrations/20261212120000_referaly.sql (docs/referaly.md):
-- личная ссылка, регистрация по ней, защита от приглашения себя, бонус
-- обоим после первой оплаты приглашённого (и только первой), лимит
-- бонусов пригласившего, письмо пригласившему, права.
-- Запуск: node app/scripts/check-soglasiya-sql.mjs (своя временная база).

\set ON_ERROR_STOP on
set client_min_messages = notice;

insert into public.legal_editions (version) values ('2026-12-02');

create function pg_temp.meta(extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object('role', 'student', 'name', 'Тест', 'documents_version', '2026-12-02',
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

-- Оплатить тариф от имени человека: счёт — им, проведение — сервером.
create function pg_temp.oplatit(p_user uuid, p_srok text default 'd30') returns void language plpgsql as $$
declare
  v jsonb;
begin
  set local role authenticated;
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  v := public.oplata_sozdat(p_srok);
  set local role service_role;
  perform public.oplata_provesti((v ->> 'inv')::bigint, (v ->> 'summa')::numeric);
  reset role;
end $$;

\set adm 'a1000000-0000-0000-0000-000000000000'
\set k1 'b1000000-0000-0000-0000-000000000000'
\set k2 'b2000000-0000-0000-0000-000000000000'
\set n1 'c1000000-0000-0000-0000-000000000000'
\set n2 'c2000000-0000-0000-0000-000000000000'
\set n3 'c3000000-0000-0000-0000-000000000000'
\set n4 'c4000000-0000-0000-0000-000000000000'
\set n5 'c5000000-0000-0000-0000-000000000000'

insert into vault.secrets (name, secret)
values ('allowed_emails', 'owner@x.ru,k1@x.ru,k2@x.ru,n1@x.ru,n2@x.ru,n3@x.ru,n4@x.ru,n5@x.ru');
insert into auth.users (id, email, raw_user_meta_data) values
  (:'adm', 'owner@x.ru', pg_temp.meta('{"name":"Владелец"}')),
  (:'k1', 'k1@x.ru', pg_temp.meta('{"name":"Катя Первая"}')),
  (:'k2', 'k2@x.ru', pg_temp.meta('{"role":"tutor","name":"Учитель Второй"}'));
update public.profiles set role = 'admin' where user_id = :'adm';
-- Браузер Кати уже привязан к её аккаунту.
insert into public.events_identity (anon_id, user_id) values ('cccccccccccccccccccc', :'k1');

/* ── 1. Своя ссылка ───────────────────────────────────────────── */

set role authenticated;
select pg_temp.as_user(:'k1');
select public.moya_ssylka() ->> 'kod' as kod1 \gset
select pg_temp.ok(:'kod1' ~ '^[a-z2-9]{8}$', 'код из 8 знаков');
select pg_temp.ok(public.moya_ssylka() ->> 'kod' = :'kod1', 'код не меняется');
select pg_temp.ok(public.moya_ssylka() @> '{"dney": 14, "limit": 10, "priglasheno": 0, "oplatili": 0,
  "menya_priglasili": false}', 'итоги пустые');
select pg_temp.as_user(:'k2');
select public.moya_ssylka() ->> 'kod' as kod2 \gset
select pg_temp.ok(:'kod1' <> :'kod2', 'коды разные');
select pg_temp.as_user(:'adm');
select pg_temp.ok(public.moya_ssylka() is null, 'администратору ссылки нет');
-- Таблицы напрямую закрыты.
select pg_temp.fails('select count(*) from public.referaly_kody', 'permission denied');
select pg_temp.fails('select count(*) from public.referaly', 'permission denied');
select pg_temp.fails('select public.referal_bonus(auth.uid(), 1, ''uchenik'')', 'permission denied');
select pg_temp.fails('select public.referaly_pisma_zabrat(10)', 'permission denied');
reset role;
set role anon;
select pg_temp.fails('select public.moya_ssylka()', 'permission denied');
reset role;

/* ── 2. Регистрация по ссылке ─────────────────────────────────── */

insert into auth.users (id, email, raw_user_meta_data) values
  (:'n1', 'n1@x.ru', pg_temp.meta(jsonb_build_object('name', 'Новичок',
     'istochnik', jsonb_build_object('ref', :'kod1', 'anon_id', 'aaaaaaaaaaaaaaaaaaaa')))),
  -- Код заглавными — тот же код.
  (:'n2', 'n2@x.ru', pg_temp.meta(jsonb_build_object('name', 'Второй',
     'istochnik', jsonb_build_object('ref', upper(:'kod1'))))),
  -- Нет такого кода.
  (:'n3', 'n3@x.ru', pg_temp.meta('{"name":"Третий","istochnik":{"ref":"zzzzzzzz"}}')),
  -- Тот же браузер, что у пригласившей: это она сама.
  (:'n4', 'n4@x.ru', pg_temp.meta(jsonb_build_object('name', 'Катя Вторая',
     'istochnik', jsonb_build_object('ref', :'kod1', 'anon_id', 'cccccccccccccccccccc')))),
  -- Учитель по ссылке учителя.
  (:'n5', 'n5@x.ru', pg_temp.meta(jsonb_build_object('role', 'tutor', 'name', 'Учитель Пятый',
     'istochnik', jsonb_build_object('ref', :'kod2'))));

select pg_temp.ok((select count(*) from public.referaly where priglasil = :'k1') = 2, 'Катя пригласила двоих');
select pg_temp.ok(not exists (select 1 from public.referaly where priglashennyy in (:'n3', :'n4')),
  'чужой код или свой браузер засчитаны');
select pg_temp.ok(exists (select 1 from public.referaly where priglashennyy = :'n5' and priglasil = :'k2'),
  'учитель по ссылке учителя');
select pg_temp.ok((select count(*) from public.events where event = 'referral_signup') = 3, 'событие регистрации по ссылке');

set role authenticated;
select pg_temp.as_user(:'k1');
select pg_temp.ok(public.moya_ssylka() @> '{"priglasheno": 2, "oplatili": 0}', 'итоги после регистрации');
select pg_temp.as_user(:'n1');
select pg_temp.ok(public.moya_ssylka() @> '{"menya_priglasili": true, "moy_bonus": false}', 'приглашённый знает');
reset role;

/* ── 3. Первая оплата — бонус обоим ───────────────────────────── */

select pg_temp.oplatit(:'n1');
select pg_temp.ok((select count(*) from public.tarify_dostup where user_id = :'n1' and istochnik = 'referal'
                    and tarif = 'uchenik' and konets - nachalo = interval '14 days') = 1, 'бонус приглашённому');
-- Бонус — после оплаченных 30 дней.
select pg_temp.ok((select max(konets) - min(nachalo) from public.tarify_dostup where user_id = :'n1')
                    = interval '44 days', 'бонус после оплаченного срока');
select pg_temp.ok((select count(*) from public.tarify_dostup where user_id = :'k1' and istochnik = 'referal'
                    and tarif = 'uchenik' and konets - nachalo = interval '14 days') = 1, 'бонус пригласившей');
select pg_temp.ok((select dney_priglashennomu = 14 and dney_priglasivshemu = 14 and pismo_nuzhno_s is not null
                     from public.referaly where priglashennyy = :'n1'), 'бонус записан');
select pg_temp.ok((select count(*) from public.events where event = 'referral_bonus') = 1, 'событие бонуса');

-- Вторая оплата — бонуса больше нет.
select pg_temp.oplatit(:'n1');
select pg_temp.ok((select count(*) from public.tarify_dostup where istochnik = 'referal') = 2, 'бонус за вторую оплату');

-- Без приглашения оплата — без бонуса.
select pg_temp.oplatit(:'n3');
select pg_temp.ok((select count(*) from public.tarify_dostup where istochnik = 'referal') = 2, 'бонус без приглашения');

set role authenticated;
select pg_temp.as_user(:'k1');
select pg_temp.ok(public.moya_ssylka() @> '{"priglasheno": 2, "oplatili": 1, "bonusov": 1, "dney_polucheno": 14}',
  'итоги после оплаты');
select pg_temp.ok(public.moy_dostup() ->> 'tarif' = 'uchenik', 'бонус открывает доступ');
select pg_temp.as_user(:'n1');
select pg_temp.ok(public.moya_ssylka() @> '{"moy_bonus": true}', 'приглашённый видит бонус');
reset role;

/* ── 4. Письмо пригласившей ───────────────────────────────────── */

set role service_role;
create temp table p1 as select * from public.referaly_pisma_zabrat(10);
reset role;
select pg_temp.ok((select count(*) from p1) = 1, 'одно письмо');
select pg_temp.ok((select email = 'k1@x.ru' and imya = 'Катя Первая' and dney = 14 and dostup_do > now() + interval '13 days'
                     from p1), 'письмо: кому, сколько, до какого дня');
set role service_role;
select pg_temp.ok((select count(*) from public.referaly_pisma_zabrat(10)) = 0, 'письмо взято дважды');
-- Сбой почты — повтор через 15 минут.
select public.referal_pismo_itog(:'n1', true);
select pg_temp.ok((select count(*) from public.referaly_pisma_zabrat(10)) = 0, 'повтор раньше срока');
reset role;
update public.referaly set pismo_nuzhno_s = now() - interval '1 minute' where priglashennyy = :'n1';
set role service_role;
select pg_temp.ok((select count(*) from public.referaly_pisma_zabrat(10)) = 1, 'повтор');
select public.referal_pismo_itog(:'n1', false);
reset role;
select pg_temp.ok((select pismo_at is null and pismo_nuzhno_s is null from public.referaly where priglashennyy = :'n1'),
  'окончательный отказ');

/* ── 5. Лимит пригласившего ───────────────────────────────────── */

-- У учителя уже 10 бонусов.
update vault.secrets set secret = secret || ',' || (select string_agg('x' || i || '@x.ru', ',') from generate_series(1, 10) i)
 where name = 'allowed_emails';
insert into auth.users (id, email, raw_user_meta_data)
select ('d0000000-0000-0000-0000-0000000000' || lpad(i::text, 2, '0'))::uuid, 'x' || i || '@x.ru',
       pg_temp.meta('{"name":"Старый"}')
  from generate_series(1, 10) i;
insert into public.referaly (priglashennyy, priglasil, bonus_at, dney_priglashennomu, dney_priglasivshemu)
select ('d0000000-0000-0000-0000-0000000000' || lpad(i::text, 2, '0'))::uuid, :'k2', now(), 14, 14
  from generate_series(1, 10) i;
select pg_temp.oplatit(:'n5');
select pg_temp.ok((select count(*) from public.tarify_dostup where user_id = :'n5' and istochnik = 'referal'
                    and tarif = 'repetitor') = 1, 'приглашённый учитель получил бонус и сверх лимита');
select pg_temp.ok(not exists (select 1 from public.tarify_dostup where user_id = :'k2' and istochnik = 'referal'),
  'пригласивший сверх лимита');
select pg_temp.ok((select dney_priglasivshemu = 0 and pismo_nuzhno_s is null from public.referaly
                    where priglashennyy = :'n5'), 'без бонуса — без письма');

/* ── 6. Удаление аккаунта ─────────────────────────────────────── */

delete from auth.users where id = :'n2';
select pg_temp.ok(not exists (select 1 from public.referaly where priglashennyy = :'n2'), 'приглашение удалённого');
delete from auth.users where id = :'k1';
select pg_temp.ok(not exists (select 1 from public.referaly where priglasil = :'k1'), 'приглашения удалённой');
select pg_temp.ok(not exists (select 1 from public.referaly_kody where user_id = :'k1'), 'код удалённой');

/* ── 7. События с сайта ───────────────────────────────────────── */

select pg_temp.ok(public.events_s_sayta('referral_visit') and public.events_s_sayta('referral_link_copy')
                  and public.events_s_sayta('school_form_open'), 'события рекомендаций с сайта');

select 'referaly: ok' as itog;
