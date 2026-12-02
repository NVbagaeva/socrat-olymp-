-- Регистрация на любую почту (миграция 20261203120000_registraciya.sql,
-- до неё — 20261113120000_pochtovye_domeny.sql с запретом иностранной
-- почты): хук службы входа, смена почты, скрытое поле формы, предел
-- регистраций с одного IP, открытая регистрация «*».
-- Запуск: node app/scripts/check-soglasiya-sql.mjs (своя временная база).

\set ON_ERROR_STOP on
set client_min_messages = notice;

insert into public.legal_editions (version) values ('2026-10-11');

create function pg_temp.meta(extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object('role', 'tutor', 'name', 'Тест', 'documents_version', '2026-10-11',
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

-- Хук службы входа: адрес, данные формы, IP запроса.
create function pg_temp.hook(email text, meta jsonb default '{}', ip text default null) returns text
language sql as $$
  select coalesce(auth_hooks.before_user_created(jsonb_build_object(
    'user', jsonb_build_object('email', email, 'user_metadata', meta),
    'metadata', jsonb_build_object('ip_address', ip))) -> 'error' ->> 'message', 'ok')
$$;

/* ── 1. Иностранная почта: можно ───────────────────────────────── */

insert into vault.secrets (name, secret)
values ('allowed_emails', 'anna@mail.ru, boris@gmail.com, kate@outlook.com');

select pg_temp.ok(pg_temp.hook('boris@gmail.com') = 'ok', 'хук не пропустил gmail.com из списка');
select pg_temp.ok(pg_temp.hook('BORIS@GMAIL.COM') = 'ok', 'хук не пропустил GMAIL.COM заглавными');
select pg_temp.ok(pg_temp.hook('anna@mail.ru') = 'ok', 'хук не пропустил mail.ru из списка');
select pg_temp.ok(pg_temp.hook('gleb@gmail.com') = 'invite_only',
  'адрес не из списка приглашённых должен получать invite_only, как раньше');

insert into auth.users (id, email, raw_user_meta_data)
values ('d1000000-0000-0000-0000-000000000000', 'boris@gmail.com', pg_temp.meta('{"name":"Борис"}'));
select pg_temp.ok((select count(*) from public.profiles where user_id = 'd1000000-0000-0000-0000-000000000000') = 1,
  'gmail.com не зарегистрировался');

-- Смена почты — на любую.
update auth.users set email_change = 'boris@outlook.com' where id = 'd1000000-0000-0000-0000-000000000000';
update auth.users set email = 'boris@outlook.com', email_change = ''
 where id = 'd1000000-0000-0000-0000-000000000000';
select pg_temp.ok((select email from auth.users where id = 'd1000000-0000-0000-0000-000000000000') = 'boris@outlook.com',
  'смена почты на иностранную не прошла');

/* ── 2. Скрытое поле формы ─────────────────────────────────────── */

select pg_temp.ok(pg_temp.hook('anna@mail.ru', '{"hp":"http://spam"}') = 'signup_rejected',
  'заполненное скрытое поле пропущено');
select pg_temp.ok(pg_temp.hook('anna@mail.ru', '{"hp":""}') = 'ok', 'пустое скрытое поле не пропущено');

/* ── 3. Предел регистраций с одного IP ─────────────────────────── */

update vault.secrets set secret = '*' where name = 'allowed_emails';
do $$
declare
  i int;
begin
  for i in 1 .. auth_hooks.signup_ip_limit() loop
    perform pg_temp.ok(pg_temp.hook(format('uchenik%s@school.ru', i), '{}', '198.51.100.7') = 'ok',
      format('регистрация %s с одного IP не прошла', i));
  end loop;
  perform pg_temp.ok(pg_temp.hook('lishniy@school.ru', '{}', '198.51.100.7') = 'too_many_signups',
    'сверх предела с одного IP пропущено');
  -- Повтор с тем же адресом (письмо не дошло, человек нажал ещё раз) — не новая регистрация.
  perform pg_temp.ok(pg_temp.hook('uchenik1@school.ru', '{}', '198.51.100.7') = 'ok',
    'повтор того же адреса упёрся в предел');
  -- С другого адреса — можно.
  perform pg_temp.ok(pg_temp.hook('lishniy@school.ru', '{}', '198.51.100.8') = 'ok', 'другой IP упёрся в предел');
  -- Через час предел снова свободен.
  update auth_hooks.signup_ips set seen_at = now() - interval '61 minutes' where ip = '198.51.100.7';
  perform pg_temp.ok(pg_temp.hook('cherez-chas@school.ru', '{}', '198.51.100.7') = 'ok', 'через час предел не снят');
end $$;

/* ── 4. Снаружи не видно ───────────────────────────────────────── */

set role anon;
select pg_temp.fails('select * from auth_hooks.signup_ips', 'permission denied');
select pg_temp.fails($q$select auth_hooks.before_user_created('{}')$q$, 'permission denied');
reset role;

/* ── 5. Открытая регистрация: «*» в списке приглашённых ─────────── */

select pg_temp.ok(pg_temp.hook('neznakomets@gmail.com') = 'ok',
  'со «*» в списке любой адрес без приглашения должен проходить');
select pg_temp.ok(public.email_allowed('kto-ugodno@yandex.ru'),
  'email_allowed со «*» должен пропускать любой адрес');
select pg_temp.ok(not public.email_allowed(''),
  'email_allowed со «*» не пропускает пустой адрес');
update vault.secrets set secret = 'anna@mail.ru' where name = 'allowed_emails';
select pg_temp.ok(pg_temp.hook('neznakomets@mail.ru') = 'invite_only',
  'список вернули — регистрация снова по приглашению');

do $$ begin raise notice 'Почтовые домены: всё сходится'; end $$;
