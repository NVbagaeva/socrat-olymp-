-- Проверка supabase/migrations/20261204120000_lidy.sql (docs/lid-magnit.md):
-- гость оставляет почту с согласием текущей редакции, honeypot и лимит по
-- IP, повтор не засыпает ящик письмами, таблица закрыта, письмо забирает
-- только сервер, ссылка на PDF и отписка, удаление через 30 дней.
-- Запуск: node app/scripts/check-soglasiya-sql.mjs (своя временная база).

\set ON_ERROR_STOP on
set client_min_messages = notice;

insert into public.legal_editions (version) values ('2026-12-02');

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

\set a1 'aaaaaaaaaaaaaaaaaaaa'

/* ── 1. Гость оставляет почту ─────────────────────────────────── */

set role anon;
select set_config('request.headers', '{"x-forwarded-for": "10.0.0.1, 203.0.113.77"}', false);
select pg_temp.ok(public.lead_ostavit(' Masha@Example.RU ', 'uchitel', true, '02.12.2026', '', :'a1',
                    '{"source":"telegram","medium":"channel","campaign":"2026-12-15-start"}', 'dlya-uchitelya')
                  ->> 'ok' = 'true', 'лид не принят');
-- Без согласия, с чужой редакцией, без роли, кривая почта — отказ.
select pg_temp.fails('select public.lead_ostavit(''b@x.ru'', ''uchenik'', false, ''02.12.2026'')', 'consent_required');
select pg_temp.fails('select public.lead_ostavit(''b@x.ru'', ''uchenik'', null, ''02.12.2026'')', 'consent_required');
select pg_temp.fails('select public.lead_ostavit(''b@x.ru'', ''uchenik'', true, ''11.11.2026'')', 'outdated_documents');
select pg_temp.fails('select public.lead_ostavit(''b@x.ru'', ''roditel'', true, ''02.12.2026'')', 'bad_rol');
select pg_temp.fails('select public.lead_ostavit(''ne adres'', ''uchenik'', true, ''02.12.2026'')', 'bad_email');
select pg_temp.fails('select public.lead_ostavit(''a@b.ru\r\nBcc: x@y.z'', ''uchenik'', true, ''02.12.2026'')', 'bad_email');
-- Honeypot: ответ как обычно, но ничего не записано.
select pg_temp.ok(public.lead_ostavit('bot@x.ru', 'uchenik', true, '02.12.2026', 'http://spam') ->> 'ok' = 'true',
  'honeypot выдал себя ошибкой');
-- Таблицы закрыты.
select pg_temp.fails('select count(*) from public.leads', 'permission denied');
select pg_temp.fails('select count(*) from public.leads_popytki', 'permission denied');
select pg_temp.fails('select * from public.lead_zabrat(5)', 'permission denied');
select pg_temp.fails('select public.lead_pdf(repeat(''a'', 64))', 'permission denied');
select pg_temp.fails('select public.lead_otpiska(1, ''x'')', 'permission denied');
reset role;

select pg_temp.ok((select count(*) from public.leads) = 1, 'записалось не то число лидов');
select pg_temp.ok((select email = 'masha@example.ru' and rol = 'uchitel' and mesto = 'dlya-uchitelya'
                          and soglasie_versiya = '2026-12-02' and host(ip) = '203.0.113.77'
                          and utm_source = 'telegram' and pismo_nuzhno_s is not null
                     from public.leads), 'в лиде не те почта, роль, согласие, IP или метки');
select pg_temp.ok((select count(*) from public.events where event = 'lead_submit' and anon_id = :'a1'
                     and props ->> 'rol' = 'uchitel' and props ->> 'mesto' = 'dlya-uchitelya'
                     and utm_source = 'telegram' and host(ip) = '203.0.113.0') = 1,
  'нет события lead_submit с ролью, местом и меткой');

/* ── 2. Письмо: забирает только сервер, повтор не засыпает ящик ── */

set role service_role;
select * from public.lead_zabrat(10) \gset z_
select pg_temp.ok(:'z_email' = 'masha@example.ru' and :'z_rol' = 'uchitel' and length(:'z_token') = 64
                  and length(:'z_otpiska_t') = 32, 'рассыльщик не получил письмо лида');
select pg_temp.ok((select count(*) from public.lead_zabrat(10)) = 0, 'письмо лиду ушло дважды');
-- Ссылка на PDF.
select pg_temp.ok(public.lead_pdf(:'z_token') = 'uchitel', 'ссылка на PDF не открылась');
select pg_temp.fails('select public.lead_pdf(repeat(''0'', 64))', 'bad_token');
select pg_temp.fails('select public.lead_pdf(''short'')', 'bad_token');
reset role;
select pg_temp.ok((select pdf_at is not null from public.leads), 'открытие PDF не отмечено');

-- Повтор формы через секунду — письма нет (не чаще раза в минуту).
set role anon;
select public.lead_ostavit('masha@example.ru', 'uchenik', true, '2026-12-02');
reset role;
select pg_temp.ok((select pismo_nuzhno_s is null and rol = 'uchenik' from public.leads),
  'повтор раньше минуты поставил письмо или не обновил роль');
-- Через минуту — снова письмо; шестое за сутки — нет.
update public.leads set letter_sent_at = now() - interval '2 minutes', pisem_n = 4;
set role anon;
select public.lead_ostavit('masha@example.ru', 'uchenik', true, '2026-12-02');
reset role;
select pg_temp.ok((select pismo_nuzhno_s is not null from public.leads), 'повтор через минуту без письма');
set role service_role;
select pg_temp.ok((select count(*) from public.lead_zabrat(10)) = 1, 'пятое письмо не ушло');
reset role;
update public.leads set letter_sent_at = now() - interval '2 minutes';
set role anon;
select public.lead_ostavit('masha@example.ru', 'uchenik', true, '2026-12-02');
reset role;
select pg_temp.ok((select pismo_nuzhno_s is null from public.leads), 'шестое письмо за сутки');

-- Временный сбой почты — повтор через 5 минут.
update public.leads set pismo_nuzhno_s = now();
set role service_role;
select id as lid from public.lead_zabrat(10) \gset
select public.lead_itog(:lid, true);
select pg_temp.ok((select count(*) from public.lead_zabrat(10)) = 0, 'повтор раньше 5 минут');
reset role;
select pg_temp.ok((select pismo_nuzhno_s > now() + interval '4 minutes' from public.leads), 'повтор не поставлен');

/* ── 3. Отписка и удаление ────────────────────────────────────── */

set role service_role;
select pg_temp.fails(format('select public.lead_otpiska(%s, ''chuzhoy'')', :lid), 'bad_link');
select pg_temp.ok(public.lead_otpiska(:lid, :'z_otpiska_t'), 'отписка не прошла');
reset role;
select pg_temp.ok((select otpiska_at is not null and pismo_nuzhno_s is null from public.leads),
  'после отписки письмо всё ещё в очереди');
update public.leads set pismo_nuzhno_s = now();
set role service_role;
select pg_temp.ok((select count(*) from public.lead_zabrat(10)) = 0, 'письмо отписавшемуся');
select pg_temp.ok(public.lead_ochistit() = 0, 'удалили раньше 30 дней');
reset role;
update public.leads set otpiska_at = now() - interval '31 days';
set role service_role;
select pg_temp.ok(public.lead_ochistit() = 1, 'почта отписавшегося не удалена через 30 дней');
reset role;

/* ── 4. Лимит по IP ───────────────────────────────────────────── */

set role anon;
select set_config('request.headers', '{"x-forwarded-for": "198.51.100.9"}', false);
select public.lead_ostavit('m' || i || '@x.ru', 'uchenik', true, '02.12.2026') from generate_series(1, 10) i;
select pg_temp.fails('select public.lead_ostavit(''m11@x.ru'', ''uchenik'', true, ''02.12.2026'')', 'too_many');
-- Другой адрес — можно.
select set_config('request.headers', '{"x-forwarded-for": "198.51.100.10"}', false);
select public.lead_ostavit('m11@x.ru', 'uchenik', true, '02.12.2026');
reset role;
select pg_temp.ok((select count(*) from public.leads) = 11, 'лимит по IP посчитал не так');

select 'lidy: всё прошло' as itog;
