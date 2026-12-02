-- Проверка supabase/migrations/20261205120000_pisma.sql (docs/pisma.md):
-- серия писем лиду по дням, повтор после сбоя, отписка и оплата её
-- останавливают; брошенный чекаут через сутки — один раз; письмо о
-- потраченной пробной — только с согласием и один раз; за 3 дня до конца
-- 30 дней — один раз и не после продления; всё — только серверу.
-- Запуск: node app/scripts/check-soglasiya-sql.mjs (своя временная база).

\set ON_ERROR_STOP on
set client_min_messages = notice;
select set_config('pisma.vsegda_den', '1', false);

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

\set t1 'b1000000-0000-0000-0000-000000000000'
\set t2 'b2000000-0000-0000-0000-000000000000'
\set s1 'c1000000-0000-0000-0000-000000000000'

insert into vault.secrets (name, secret) values ('allowed_emails', '*');
insert into auth.users (id, email, raw_user_meta_data) values
  (:'t1', 't1@x.ru', pg_temp.meta('{"name":"Учитель 1"}')),
  (:'t2', 't2@x.ru', pg_temp.meta('{"name":"Учитель 2"}')),
  (:'s1', 's1@x.ru', pg_temp.meta('{"role":"student","name":"Ученик 1"}'));

/* ── 0. Только сервер ─────────────────────────────────────────── */

set role authenticated;
select pg_temp.as_user(:'t1');
select pg_temp.fails('select * from public.lead_seriya_zabrat(5)', 'permission denied');
select pg_temp.fails('select * from public.oplata_napominaniya2_zabrat(5)', 'permission denied');
select pg_temp.fails('select * from public.probnaya_zabrat(5)', 'permission denied');
select pg_temp.fails('select * from public.konets_zabrat(5)', 'permission denied');
select pg_temp.fails('select public.pisma_podpis(''t1@x.ru'')', 'permission denied');
select pg_temp.fails('select count(*) from public.pisma_stop', 'permission denied');
select pg_temp.fails('select count(*) from public.pisma_otpravleny', 'permission denied');
reset role;

/* ── 1. Серия лиду ────────────────────────────────────────────── */

set role anon;
select public.lead_ostavit('lead@x.ru', 'uchitel', true, '02.12.2026');
reset role;
set role service_role;
select count(*) from public.lead_zabrat(10);
reset role;
select pg_temp.ok((select seriya_n = 1 and seriya_sled between seriya_start + interval '1 day' - interval '1 second'
                                              and seriya_start + interval '1 day' + interval '1 second'
                     from public.leads where email = 'lead@x.ru'),
  'после варианта серия не началась или второе письмо не через день');
set role service_role;
select pg_temp.ok((select count(*) from public.lead_seriya_zabrat(10)) = 0, 'второе письмо раньше дня');
reset role;

-- Письма 2–4 (этап 2: цепочка из четырёх): +1, +3, +6 дней, после четвёртого — конец.
do $$
declare
  n int;
  dni int[] := array[null, 1, 3, 6];
  r record;
begin
  for n in 2..4 loop
    update public.leads set seriya_sled = now() - interval '1 second' where email = 'lead@x.ru';
    set local role service_role;
    select * into r from public.lead_seriya_zabrat(10);
    reset role;
    if r.nomer is distinct from n then
      raise exception 'FAIL: ждали письмо %, пришло %', n, r.nomer;
    end if;
    if n < 4 and not exists (select 1 from public.leads where email = 'lead@x.ru'
                               and seriya_sled = seriya_start + make_interval(days => dni[n + 1])) then
      raise exception 'FAIL: письмо % не через % дней', n + 1, dni[n + 1];
    end if;
  end loop;
end $$;
select pg_temp.ok((select seriya_n = 4 and seriya_sled is null from public.leads where email = 'lead@x.ru'),
  'после четвёртого письма цепочка не кончилась');
set role service_role;
select pg_temp.ok((select count(*) from public.lead_seriya_zabrat(10)) = 0, 'пятое письмо');
reset role;

-- Текста третьего письма ещё нет (p_do = 2): человек ждёт на нём, а не
-- теряет письмо; текст появился — письмо уходит.
set role anon;
select public.lead_ostavit('lead3@x.ru', 'uchenik', true, '02.12.2026');
reset role;
set role service_role;
select count(*) from public.lead_zabrat(10);
reset role;
update public.leads set seriya_sled = now() - interval '1 second' where email = 'lead3@x.ru';
set role service_role;
select pg_temp.ok((select count(*) from public.lead_seriya_zabrat(10, 2)) = 1, 'второе письмо при p_do = 2');
reset role;
update public.leads set seriya_sled = now() - interval '1 second' where email = 'lead3@x.ru';
set role service_role;
select pg_temp.ok((select count(*) from public.lead_seriya_zabrat(10, 2)) = 0, 'письмо без текста ушло');
reset role;
select pg_temp.ok((select seriya_n = 2 and seriya_sled is not null from public.leads where email = 'lead3@x.ru'),
  'без текста цепочка не ждёт');
set role service_role;
select pg_temp.ok((select nomer = 3 from public.lead_seriya_zabrat(10, 4)), 'текст появился — третье письмо');
reset role;

-- Повтор после сбоя — то же письмо через 15 минут.
set role anon;
select public.lead_ostavit('lead2@x.ru', 'uchenik', true, '02.12.2026');
reset role;
set role service_role;
select count(*) from public.lead_zabrat(10);
reset role;
update public.leads set seriya_sled = now() - interval '1 second' where email = 'lead2@x.ru';
set role service_role;
select id as l2, nomer as n2 from public.lead_seriya_zabrat(10) \gset
select pg_temp.ok(:n2 = 2, 'второе письмо не пришло');
select public.lead_seriya_itog(:l2, 2, true);
select pg_temp.ok((select count(*) from public.lead_seriya_zabrat(10)) = 0, 'повтор раньше 15 минут');
reset role;
select pg_temp.ok((select seriya_n = 1 and seriya_sled > now() + interval '14 minutes' from public.leads
                    where email = 'lead2@x.ru'), 'повтор не поставлен');
-- Отписка по ссылке письма аккаунта останавливает и серию.
set role service_role;
select pg_temp.fails('select public.pisma_otpiska(''lead2@x.ru'', ''chuzhaya'')', 'bad_link');
select pg_temp.ok(public.pisma_otpiska('Lead2@x.ru', public.pisma_podpis('lead2@x.ru')), 'отписка не прошла');
reset role;
update public.leads set seriya_sled = now() - interval '1 second' where email = 'lead2@x.ru';
set role service_role;
select pg_temp.ok((select count(*) from public.lead_seriya_zabrat(10)) = 0, 'серия отписавшемуся');
reset role;
select pg_temp.ok((select otpiska_at is not null from public.leads where email = 'lead2@x.ru')
                  and exists (select 1 from public.pisma_stop where email = 'lead2@x.ru'),
  'отписка не записалась');

-- Оплатил — серия кончается.
set role anon;
select public.lead_ostavit('t2@x.ru', 'uchitel', true, '02.12.2026');
reset role;
set role service_role;
select count(*) from public.lead_zabrat(10);
reset role;
insert into public.tarify_dostup (user_id, tarif, konets, istochnik)
values (:'t2', 'repetitor', now() + interval '30 days', 'admin');
update public.leads set seriya_sled = now() - interval '1 second' where email = 't2@x.ru';
set role service_role;
select pg_temp.ok((select count(*) from public.lead_seriya_zabrat(10)) = 0, 'серия тому, кто уже платит');
reset role;
select pg_temp.ok((select seriya_n = 7 from public.leads where email = 't2@x.ru'), 'серия оплатившего не закрыта');

/* ── 2. Брошенный чекаут через сутки ──────────────────────────── */

set role authenticated;
select pg_temp.as_user(:'t1');
select (public.oplata_sozdat('ege') ->> 'inv')::bigint as b1 \gset
reset role;
update public.platezhi set created_at = now() - interval '2 hours' where id = :b1;
set role service_role;
select pg_temp.ok((select count(*) from public.oplata_napominaniya_zabrat(10)) = 1, 'нет письма через час');
select pg_temp.ok((select count(*) from public.oplata_napominaniya2_zabrat(10)) = 0, 'второе письмо раньше суток');
reset role;
update public.platezhi set created_at = now() - interval '25 hours' where id = :b1;
set role service_role;
select pg_temp.ok((select array_agg(inv) from public.oplata_napominaniya2_zabrat(10)) = array[:b1::bigint],
  'нет второго письма через сутки');
select pg_temp.ok((select count(*) from public.oplata_napominaniya2_zabrat(10)) = 0, 'второе письмо дважды');
-- Сбой почты — отметка снимается, письмо уйдёт на следующем проходе.
select public.pisma_razovoe_itog('chekaut24', :'b1', true);
select pg_temp.ok((select count(*) from public.oplata_napominaniya2_zabrat(10)) = 1, 'после сбоя письмо не повторилось');
reset role;
-- Оплатил — второго письма нет.
set role authenticated;
select pg_temp.as_user(:'s1');
select (public.oplata_sozdat('d30') ->> 'inv')::bigint as b2 \gset
reset role;
update public.platezhi set created_at = now() - interval '25 hours', napominanie_at = now() - interval '24 hours',
                           status = 'oplachen', oplachen_at = now() where id = :b2;
set role service_role;
select pg_temp.ok((select count(*) from public.oplata_napominaniya2_zabrat(10)) = 0, 'второе письмо после оплаты');
reset role;

/* ── 3. Пробная генерация потрачена ───────────────────────────── */

insert into public.events (user_id, anon_id, event, props, ts)
values (:'t1', 'aaaaaaaaaaaaaaaaaaaa', 'generation_trial_used', '{"nomer":"7"}', now() - interval '40 minutes');
-- Без согласия на письма — нет.
set role service_role;
select pg_temp.ok((select count(*) from public.probnaya_zabrat(10)) = 0, 'письмо о пробной без согласия');
reset role;
set role anon;
select public.lead_ostavit('t1@x.ru', 'uchitel', true, '02.12.2026');
reset role;
set role service_role;
select user_id as p_user, nomer as p_nomer, rol as p_rol, podpis as p_podpis from public.probnaya_zabrat(10) \gset
select pg_temp.ok(:'p_user' = :'t1' and :'p_nomer' = '7' and :'p_rol' = 'uchitel'
                  and :'p_podpis' = public.pisma_podpis('t1@x.ru'), 'нет письма о потраченной пробной');
select pg_temp.ok((select count(*) from public.probnaya_zabrat(10)) = 0, 'письмо о пробной дважды');
reset role;
-- Свежее событие (меньше 30 минут) и вчерашнее — нет.
insert into public.events (user_id, anon_id, event, props, ts) values
  (:'s1', 'bbbbbbbbbbbbbbbbbbbb', 'generation_trial_used', '{"nomer":"9"}', now() - interval '5 minutes');
set role anon;
select public.lead_ostavit('s1@x.ru', 'uchenik', true, '02.12.2026');
reset role;
set role service_role;
select pg_temp.ok((select count(*) from public.probnaya_zabrat(10)) = 0, 'письмо о пробной раньше 30 минут');
reset role;

/* ── 4. За 3 дня до конца 30 дней ─────────────────────────────── */

set role authenticated;
select pg_temp.as_user(:'s1');
select (public.oplata_sozdat('d30') ->> 'inv')::bigint as b3 \gset
reset role;
insert into public.tarify_dostup (user_id, tarif, nachalo, konets, istochnik, platezh_id)
values (:'s1', 'uchenik', now() - interval '27 days', now() + interval '2 days 12 hours', 'oplata', :b3)
returning id as d1 \gset
set role service_role;
select dostup_id as k_id, tarif as k_tarif from public.konets_zabrat(10) \gset
select pg_temp.ok(:k_id = :d1 and :'k_tarif' = 'uchenik', 'нет письма за 3 дня до конца');
select pg_temp.ok((select count(*) from public.konets_zabrat(10)) = 0, 'письмо о конце дважды');
reset role;
-- Продлил — письма нет.
delete from public.pisma_otpravleny where vid = 'konets3';
insert into public.tarify_dostup (user_id, tarif, nachalo, konets, istochnik)
values (:'s1', 'uchenik', now() + interval '2 days 12 hours', now() + interval '32 days', 'admin');
set role service_role;
select pg_temp.ok((select count(*) from public.konets_zabrat(10)) = 0, 'письмо о конце после продления');
reset role;
-- Отписался — нет.
delete from public.tarify_dostup where istochnik = 'admin' and user_id = :'s1';
insert into public.pisma_stop (email) values ('s1@x.ru');
set role service_role;
select pg_temp.ok((select count(*) from public.konets_zabrat(10)) = 0, 'письмо о конце отписавшемуся');
reset role;

-- Страница /besplatnyy-variant/: место формы — stranica.
set role anon;
select public.lead_ostavit('lead-str@x.ru', 'uchenik', true, '02.12.2026', null, null, '{}'::jsonb, 'stranica');
reset role;
select pg_temp.ok((select mesto from public.leads where email = 'lead-str@x.ru') = 'stranica',
  'лид со страницы варианта записан без места stranica');

select 'pisma: всё прошло' as itog;
