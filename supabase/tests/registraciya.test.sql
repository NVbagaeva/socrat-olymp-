-- Проверка supabase/migrations/20261203120000_registraciya.sql
-- (docs/registraciya.md): регистрация без года рождения и почты
-- родителя, с галочкой 14+; вход до подтверждения почты разрешён, но
-- оплата и выдача ДЗ и вариантов — только с подтверждённой почтой.
-- Запуск: node app/scripts/check-soglasiya-sql.mjs (своя временная база).

\set ON_ERROR_STOP on
set client_min_messages = notice;

insert into public.legal_editions (version) values ('2026-12-02');
insert into vault.secrets (name, secret) values ('allowed_emails', '*');

create function pg_temp.meta(extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object('role', 'tutor', 'documents_version', '2026-12-02',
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

/* ── 1. Регистрация: почта, роль и три галочки ─────────────────── */

-- Без галочки 14+ — нет.
select pg_temp.fails($q$insert into auth.users (email, raw_user_meta_data)
  values ('a@gmail.com', pg_temp.meta('{"accept_vozrast_14":false}'))$q$, 'vozrast_required');
select pg_temp.fails($q$insert into auth.users (email, raw_user_meta_data)
  values ('a@gmail.com', pg_temp.meta('{}') - 'accept_vozrast_14')$q$, 'vozrast_required');
select pg_temp.fails($q$insert into auth.users (email, raw_user_meta_data)
  values ('a@gmail.com', pg_temp.meta('{"accept_soglasie":false}'))$q$, 'consents_required');

-- Новые аккаунты. Служба входа подтверждает почту сама
-- (GOTRUE_MAILER_AUTOCONFIRM) — настоящее подтверждение ведёт база.
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  (:'t1', 'masha.uchitel@gmail.com', pg_temp.meta('{}'), now()),
  (:'t2', 't2@mail.ru', pg_temp.meta('{}'), now()),
  -- Ученик без года рождения и без почты родителя.
  (:'s1', 'petya@yandex.ru', pg_temp.meta('{"role":"student"}'), now());

select pg_temp.ok((select display_name from public.profiles where user_id = :'t1') = 'masha.uchitel',
  'имя без поля формы — не из почты');
select pg_temp.ok((select role from public.profiles where user_id = :'s1') = 'student', 'роль ученика');
select pg_temp.ok((select count(*) from public.parent_consents) = 0, 'новому ученику заведено согласие родителя');
select pg_temp.ok(public.can_save_progress(:'s1'), 'новый ученик не может сохранять прогресс');
select pg_temp.ok((select count(*) = 3 and bool_or(kind = 'soglashenie') and bool_or(kind = 'soglasie')
                          and bool_or(kind = 'vozrast_14')
                     from public.consents where user_id = :'s1'), 'в журнале не три согласия');

select pg_temp.ok((select count(*) = 3 and bool_and(podtverzhdena_at is null and pismo_nuzhno_s is not null)
                     from public.pochta where user_id in (:'t1', :'t2', :'s1')),
  'новым аккаунтам не поставлено письмо в очередь');

/* ── 2. Без подтверждения почты: работать можно, платить и выдавать — нет ── */

set role authenticated;
select pg_temp.as_user(:'t1');
select pg_temp.ok(public.moya_pochta_podtverzhdena() = false, 'почта считается подтверждённой');
select pg_temp.ok((public.moy_dostup() ->> 'est')::boolean = false, 'кабинет без подтверждения не открылся');
select pg_temp.fails($q$select public.oplata_sozdat('d30')$q$, 'pochta_ne_podtverzhdena');
select pg_temp.fails('select public.pochta_podtverzhdena(auth.uid())', 'permission denied');
reset role;

-- Выдача ДЗ (старая и новая) и варианта — только с подтверждённой почтой.
select pg_temp.fails($q$insert into public.homework (tutor_id, title)
  values ('b1000000-0000-0000-0000-000000000000', 'ДЗ')$q$, 'pochta_ne_podtverzhdena');
select pg_temp.fails($q$insert into public.homework2 (tutor_id, title, status, published_at)
  values ('b1000000-0000-0000-0000-000000000000', 'ДЗ', 'published', now())$q$, 'pochta_ne_podtverzhdena');
-- Черновик — можно; опубликовать его — нет.
insert into public.homework2 (id, tutor_id, title)
values ('e1000000-0000-0000-0000-000000000000', :'t1', 'Черновик');
select pg_temp.fails($q$update public.homework2 set status = 'published', published_at = now()
  where id = 'e1000000-0000-0000-0000-000000000000'$q$, 'pochta_ne_podtverzhdena');
select pg_temp.fails($q$insert into public.variant_works (tutor_id, title, set_code, variants, set_variants, mode)
  values ('b1000000-0000-0000-0000-000000000000', 'Вариант', 'ABCDEF', 1, '{1}', 'trening')$q$,
  'pochta_ne_podtverzhdena');

/* ── 3. Письмо, повтор, ссылка ─────────────────────────────────── */

-- Рассыльщик забирает письма: токен выдаётся, в базе — только его хеш.
set role service_role;
create temp table pisma as select * from public.pochta_zabrat(10);
reset role;
select pg_temp.ok((select count(*) from pisma) = 3, 'рассыльщик не получил три письма');
select pg_temp.ok((select token ~ '^[0-9a-f]{64}$' from pisma where user_id = :'t1'), 'токен не той формы');
select pg_temp.ok((select token_hash <> (select token from pisma where user_id = :'t1')
                     from public.pochta where user_id = :'t1'), 'токен хранится как есть');
set role service_role;
select pg_temp.ok((select count(*) from public.pochta_zabrat(10)) = 0, 'письмо ушло дважды');
reset role;

-- «Отправить ещё раз» — не раньше чем через минуту.
set role authenticated;
select pg_temp.as_user(:'t1');
select pg_temp.fails('select public.pochta_snova()', 'too_soon');
select pg_temp.fails('select public.pochta_podtverdit(''x'')', 'permission denied');
select pg_temp.fails('select public.pochta_zabrat(1)', 'permission denied');
reset role;
update public.pochta set letter_sent_at = now() - interval '2 minutes' where user_id = :'t1';
set role authenticated;
select pg_temp.as_user(:'t1');
select pg_temp.ok((public.pochta_snova() ->> 'ok')::boolean, 'повтор не встал в очередь');
reset role;
set role service_role;
create temp table pisma2 as select * from public.pochta_zabrat(10);
-- Старая ссылка после нового письма не действует, новая — да.
select pg_temp.fails(format('select public.pochta_podtverdit(%L)', (select token from pisma where user_id = :'t1')),
  'bad_token');
select pg_temp.ok(public.pochta_podtverdit((select token from pisma2 where user_id = :'t1')) = :'t1',
  'ссылка из письма не подтвердила почту');
select pg_temp.fails(format('select public.pochta_podtverdit(%L)', (select token from pisma2 where user_id = :'t1')),
  'bad_token');
reset role;
set role authenticated;
select pg_temp.as_user(:'t1');
select pg_temp.ok(public.moya_pochta_podtverzhdena(), 'подтверждённая почта не видна');
select pg_temp.fails('select public.pochta_snova()', 'already_confirmed');
select pg_temp.ok((public.oplata_sozdat('d30') ->> 'summa')::numeric > 0, 'счёт с подтверждённой почтой');
reset role;
update public.homework2 set status = 'published', published_at = now()
 where id = 'e1000000-0000-0000-0000-000000000000';
insert into public.homework (tutor_id, title) values (:'t1', 'ДЗ');
insert into public.variant_works (tutor_id, title, set_code, variants, set_variants, mode)
values (:'t1', 'Вариант', 'ABCDEF', 1, '{1}', 'trening');
select pg_temp.ok((select count(*) from public.variant_works where tutor_id = :'t1') = 1, 'вариант не выдан');

/* ── 3а. Код из письма вместо ссылки (…_pochta_kod.sql) ─────────── */

set role service_role;
select kod as s1kod, token as s1token from pisma where user_id = :'s1' \gset
select kod as t2kod from pisma where user_id = :'t2' \gset
reset role;

select pg_temp.ok(:'s1kod' ~ '^[0-9]{6}$', 'кода нет в письме или он не из 6 цифр');
select pg_temp.ok((select kod_hash <> :'s1kod' from public.pochta where user_id = :'s1'), 'код хранится как есть');
set role anon;
select pg_temp.fails('select public.pochta_kod(''123456'')', 'permission denied');
reset role;
set role authenticated;
select pg_temp.as_user(:'s1');
-- Неверный код: попытка засчитана, почта не подтверждена.
select pg_temp.ok(not (public.pochta_kod(
  case when :'s1kod' = '000000' then '111111' else '000000' end) ->> 'ok')::boolean,
  'неверный код подошёл');
select pg_temp.ok(not public.moya_pochta_podtverzhdena(), 'неверный код подтвердил почту');
reset role;
select pg_temp.ok((select kod_popytok from public.pochta where user_id = :'s1') = 1, 'попытка не засчитана');
-- Чужой код не подходит: у t2 свой.
set role authenticated;
select pg_temp.as_user(:'t2');
select pg_temp.ok(not coalesce((public.pochta_kod(:'s1kod') ->> 'ok')::boolean, false)
  or :'s1kod' = :'t2kod',
  'чужой код подтвердил почту');
reset role;
-- Пятая неверная попытка — дальше только новое письмо.
update public.pochta set kod_popytok = 5 where user_id = :'s1';
set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.fails(format('select public.pochta_kod(%L)', :'s1kod'), 'too_many_kod');
reset role;
update public.pochta set kod_popytok = 0 where user_id = :'s1';
-- Код старше суток не действует.
update public.pochta set letter_sent_at = now() - interval '25 hours' where user_id = :'s1';
set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.fails(format('select public.pochta_kod(%L)', :'s1kod'), 'kod_ustarel');
reset role;
update public.pochta set letter_sent_at = now() where user_id = :'s1';
-- Верный код (с пробелом посередине — как вставляют из письма) подтверждает.
set role authenticated;
select pg_temp.as_user(:'s1');
select pg_temp.ok((public.pochta_kod(
  substr(:'s1kod', 1, 3) || ' ' || substr(:'s1kod', 4))
  ->> 'ok')::boolean, 'верный код не подошёл');
select pg_temp.ok(public.moya_pochta_podtverzhdena(), 'код не подтвердил почту');
reset role;
select pg_temp.ok((select token_hash is null and kod_hash is null from public.pochta where user_id = :'s1'),
  'после подтверждения остались токен или код');
-- Ссылка того же письма после кода уже не действует.
set role service_role;
select pg_temp.fails(format('select public.pochta_podtverdit(%L)', :'s1token'),
  'bad_token');
reset role;

/* ── 4. Смена почты: новую подтверждает служба входа своей ссылкой ── */

update auth.users set email = 'masha.new@gmail.com' where id = :'t1';
select pg_temp.ok(public.pochta_podtverzhdena(:'t1'), 'после смены почты подтверждение пропало');
-- Почта в строке подтверждения отстала от аккаунта — не подтверждена.
update public.pochta set email = 'staraya@mail.ru' where user_id = :'t2';
update public.pochta set podtverzhdena_at = now() where user_id = :'t2';
select pg_temp.ok(not public.pochta_podtverzhdena(:'t2'), 'подтверждена чужая почта');

/* ── 5. Старый ученик младше 18 живёт по прежним правилам ──────── */

insert into public.parent_consents (user_id, birth_year, parent_email) values (:'s1', 2012, 'mama@mail.ru');
select pg_temp.ok(not public.can_save_progress(:'s1'), 'старая строка согласия родителя перестала действовать');

/* ── Третья галочка: согласие на письма (…_pisma_soglasie.sql) ── */

insert into auth_hooks.signup_ips (email, ip) values ('pisma@mail.ru', '203.0.113.9');
insert into auth.users (email, raw_user_meta_data) values
  ('Pisma@mail.ru', pg_temp.meta('{"role":"student","accept_pisma":true}')),
  ('bez-pisem@mail.ru', pg_temp.meta('{}')),
  ('net-pisem@mail.ru', pg_temp.meta('{"accept_pisma":false}'));
select pg_temp.ok((select rol = 'uchenik' and mesto = 'registraciya' and host(ip) = '203.0.113.9'
                          and soglasie_versiya = public.current_documents_version()
                          and pismo_nuzhno_s is null and letter_sent_at is null and otpiska_at is null
                     from public.leads where email = 'pisma@mail.ru'),
  'галочка «письма» не записала согласие (роль, место, IP, редакция) или поставила письмо с вариантом');
select pg_temp.ok((select count(*) from public.leads where email in ('bez-pisem@mail.ru', 'net-pisem@mail.ru')) = 0,
  'согласие на письма записано без галочки');
-- Отписавшийся раньше и снова отметивший галочку — согласие новое.
insert into public.pisma_stop (email) values ('snova@mail.ru');
insert into public.leads (email, rol, soglasie_versiya, otpiska_at) values
  ('snova@mail.ru', 'uchitel', public.current_documents_version(), now() - interval '1 day');
insert into auth.users (email, raw_user_meta_data) values
  ('snova@mail.ru', pg_temp.meta('{"accept_pisma":true}'));
select pg_temp.ok((select otpiska_at is null and mesto = 'registraciya' from public.leads where email = 'snova@mail.ru')
                  and not exists (select 1 from public.pisma_stop where email = 'snova@mail.ru'),
  'новая галочка не сняла прежнюю отписку');

do $$ begin raise notice 'registraciya.test.sql: все проверки прошли'; end $$;
