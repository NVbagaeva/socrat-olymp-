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

-- Новый учитель: подтверждения почты ещё нет (так создаёт служба входа).
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  (:'t1', 'masha.uchitel@gmail.com', pg_temp.meta('{}'), null),
  (:'t2', 't2@mail.ru', pg_temp.meta('{}'), now()),
  -- Ученик без года рождения и без почты родителя.
  (:'s1', 'petya@yandex.ru', pg_temp.meta('{"role":"student"}'), null);

select pg_temp.ok((select display_name from public.profiles where user_id = :'t1') = 'masha.uchitel',
  'имя без поля формы — не из почты');
select pg_temp.ok((select role from public.profiles where user_id = :'s1') = 'student', 'роль ученика');
select pg_temp.ok((select count(*) from public.parent_consents) = 0, 'новому ученику заведено согласие родителя');
select pg_temp.ok(public.can_save_progress(:'s1'), 'новый ученик не может сохранять прогресс');
select pg_temp.ok((select count(*) = 3 and bool_or(kind = 'soglashenie') and bool_or(kind = 'soglasie')
                          and bool_or(kind = 'vozrast_14')
                     from public.consents where user_id = :'s1'), 'в журнале не три согласия');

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

/* ── 3. Подтвердил почту — всё открылось ───────────────────────── */

update auth.users set email_confirmed_at = now() where id = :'t1';
set role authenticated;
select pg_temp.as_user(:'t1');
select pg_temp.ok(public.moya_pochta_podtverzhdena(), 'подтверждённая почта не видна');
select pg_temp.ok((public.oplata_sozdat('d30') ->> 'summa')::numeric > 0, 'счёт с подтверждённой почтой');
reset role;
update public.homework2 set status = 'published', published_at = now()
 where id = 'e1000000-0000-0000-0000-000000000000';
insert into public.homework (tutor_id, title) values (:'t1', 'ДЗ');
insert into public.variant_works (tutor_id, title, set_code, variants, set_variants, mode)
values (:'t1', 'Вариант', 'ABCDEF', 1, '{1}', 'trening');
select pg_temp.ok((select count(*) from public.variant_works where tutor_id = :'t1') = 1, 'вариант не выдан');

/* ── 4. Старый ученик младше 18 живёт по прежним правилам ──────── */

insert into public.parent_consents (user_id, birth_year, parent_email) values (:'s1', 2012, 'mama@mail.ru');
select pg_temp.ok(not public.can_save_progress(:'s1'), 'старая строка согласия родителя перестала действовать');

do $$ begin raise notice 'registraciya.test.sql: все проверки прошли'; end $$;
