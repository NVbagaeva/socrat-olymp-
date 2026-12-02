-- Регистрация в один экран (docs/registraciya.md, шаг 3 воронки).
--
-- Решения владельца от 02.12.2026:
--   • год рождения и почта родителя сняты — вместо них галочка «Мне есть
--     14 лет, либо регистрация согласована с родителем»; она пишется в
--     журнал согласий видом vozrast_14 вместе с двумя документами;
--   • иностранная почта разрешена: запрет доменов снят (данные всё
--     равно хранятся только на своём сервере в РФ). От ботов — скрытое
--     поле формы и предел регистраций с одного IP; проверка MX — мягкая,
--     на сервере рассыльщика до отправки формы;
--   • вход сразу, подтверждение почты не блокирует (служба входа:
--     GOTRUE_MAILER_ALLOW_UNVERIFIED_EMAIL_SIGN_INS). Подтверждённая
--     почта обязательна для оплаты и выдачи ДЗ и вариантов — здесь.
--
-- Старые записи parent_consents не трогаются: ученики, зарегистрированные
-- до этой миграции, живут по прежним правилам.

/* ── Галочки при регистрации ───────────────────────────────────── */

-- То же, что в миграции пробного входа, без года рождения и почты
-- родителя, плюс третья галочка — vozrast_14.
create or replace function public.handle_new_user_consents()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_version date := public.current_documents_version();
  v_ip inet;
begin
  if v_version is null then
    raise exception 'legal_editions пуста: регистрация невозможна без опубликованной редакции документов';
  end if;
  if coalesce(meta ->> 'accept_soglashenie', '') <> 'true'
     or coalesce(meta ->> 'accept_soglasie', '') <> 'true' then
    raise exception 'consents_required: без согласия с соглашением и на обработку ПДн регистрация невозможна'
      using errcode = 'check_violation';
  end if;
  if coalesce(meta ->> 'accept_vozrast_14', '') <> 'true' then
    raise exception 'vozrast_required: регистрация — с 14 лет или с согласия родителя'
      using errcode = 'check_violation';
  end if;
  if coalesce(meta ->> 'documents_version', '') <> v_version::text then
    raise exception 'outdated_documents: пользователь видел редакцию %, текущая %', meta ->> 'documents_version', v_version
      using errcode = 'check_violation';
  end if;

  select ip into v_ip from auth_hooks.signup_ips
   where email = lower(new.email) and seen_at > now() - interval '10 minutes';

  insert into public.consents (user_id, email, kind, version, ip)
  values (new.id, new.email, 'soglashenie', v_version, v_ip),
         (new.id, new.email, 'soglasie', v_version, v_ip),
         (new.id, new.email, 'vozrast_14', v_version, v_ip);
  return new;
end $$;

/* ── Хук регистрации: любые домены, скрытое поле, предел по IP ─── */

-- Регистраций с одного IP за час. Школа за одним адресом регистрирует
-- класс целиком — поэтому не меньше 30.
create or replace function auth_hooks.signup_ip_limit()
returns int language sql immutable as $$ select 30 $$;

create or replace function auth_hooks.before_user_created(event jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_user jsonb := coalesce(event -> 'user', '{}'::jsonb);
  v_meta jsonb := coalesce(v_user -> 'user_metadata', v_user -> 'raw_user_meta_data', '{}'::jsonb);
  v_email text := lower(trim(coalesce(v_user ->> 'email', '')));
  v_code text := coalesce(v_meta ->> 'invite_code', '');
  v_ip inet;
  v_invited boolean;
begin
  -- Скрытое поле формы: человек его не видит и не заполняет.
  if coalesce(v_meta ->> 'hp', '') <> '' then
    return jsonb_build_object('error', jsonb_build_object('http_code', 400, 'message', 'signup_rejected'));
  end if;

  v_invited := v_code <> '' and exists (
    select 1 from public.invitations
     where code_hash = public.invite_hash(v_code)
       and used_at is null and revoked_at is null and expires_at > now());
  if v_email = '' or not (v_invited or public.email_allowed(v_email)) then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'invite_only'));
  end if;

  begin
    v_ip := nullif(event -> 'metadata' ->> 'ip_address', '')::inet;
  exception when others then
    v_ip := null;
  end;
  delete from auth_hooks.signup_ips where seen_at < now() - interval '1 day';
  if v_ip is not null then
    if (select count(*) from auth_hooks.signup_ips
         where ip = v_ip and email <> v_email and seen_at > now() - interval '1 hour')
       >= auth_hooks.signup_ip_limit() then
      return jsonb_build_object('error', jsonb_build_object('http_code', 429, 'message', 'too_many_signups'));
    end if;
    insert into auth_hooks.signup_ips (email, ip) values (v_email, v_ip)
    on conflict (email) do update set ip = excluded.ip, seen_at = now();
  end if;
  return '{}'::jsonb;
end $$;

create index if not exists signup_ips_ip_idx on auth_hooks.signup_ips (ip, seen_at);

revoke execute on function auth_hooks.before_user_created(jsonb) from public, anon, authenticated;
grant execute on function auth_hooks.before_user_created(jsonb) to supabase_auth_admin;
revoke execute on function auth_hooks.signup_ip_limit() from public, anon, authenticated;

-- Запрет иностранной почты снят: регистрация и смена почты — на любой адрес.
drop trigger if exists auth_users_email_domain on auth.users;

/* ── Подтверждённая почта ──────────────────────────────────────── */

-- Подтвердил ли человек почту (ссылкой из письма).
create or replace function public.pochta_podtverzhdena(p_user uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select email_confirmed_at is not null from auth.users where id = p_user), false) $$;

-- Своя почта подтверждена — для сайта (плашка в кабинете).
create or replace function public.moya_pochta_podtverzhdena()
returns boolean
language sql stable security definer set search_path = ''
as $$ select public.pochta_podtverzhdena(auth.uid()) $$;

-- Выдать ДЗ или вариант можно только с подтверждённой почтой: на неё
-- приходят ответы учеников и уведомления. Триггер, а не правка каждой
-- функции выдачи: ловит и старую выдачу, и новую, и будущие.
create or replace function public.vydacha_trebuet_pochty()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if public.pochta_podtverzhdena(new.tutor_id) then
    return new;
  end if;
  raise exception 'pochta_ne_podtverzhdena: подтвердите почту — ссылка в письме после регистрации'
    using errcode = 'check_violation';
end $$;

create trigger homework_pochta before insert on public.homework
  for each row execute function public.vydacha_trebuet_pochty();
create trigger variant_works_pochta before insert on public.variant_works
  for each row execute function public.vydacha_trebuet_pochty();
-- Новая выдача: черновик и шаблон можно, опубликовать — только с почтой.
create trigger homework2_pochta before insert or update of status on public.homework2
  for each row when (new.status = 'published')
  execute function public.vydacha_trebuet_pochty();

-- Оплата: чек и доступ привязаны к почте аккаунта — она должна быть
-- настоящей. То же, что в миграции тарифов, плюс проверка почты.
create or replace function public.oplata_sozdat(p_srok text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_tarif text;
  v_summa numeric;
  v_id bigint;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = 'insufficient_privilege';
  end if;
  if not public.pochta_podtverzhdena(auth.uid()) then
    raise exception 'pochta_ne_podtverzhdena' using errcode = 'check_violation';
  end if;
  v_tarif := public.tarif_roli(auth.uid());
  if v_tarif is null then
    raise exception 'net_tarifa_dlya_roli' using errcode = 'check_violation';
  end if;
  v_summa := public.tarif_tsena(v_tarif, p_srok, public.segodnya_msk());
  if v_summa is null then
    raise exception 'srok_ne_prodaetsya' using errcode = 'check_violation';
  end if;
  -- Не больше 20 неоплаченных счетов за сутки.
  if (select count(*) from public.platezhi
       where user_id = auth.uid() and status = 'sozdan' and created_at > now() - interval '1 day') >= 20 then
    raise exception 'slishkom_mnogo_schetov' using errcode = 'check_violation';
  end if;
  insert into public.platezhi (user_id, tarif, srok, summa)
  values (auth.uid(), v_tarif, p_srok, v_summa) returning id into v_id;
  return jsonb_build_object(
    'inv', v_id, 'summa', v_summa, 'tarif', v_tarif, 'srok', p_srok,
    'email', (select email from auth.users where id = auth.uid()));
end $$;

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function public.pochta_podtverzhdena(uuid), public.vydacha_trebuet_pochty()
  from public, anon, authenticated;
revoke execute on function public.moya_pochta_podtverzhdena(), public.oplata_sozdat(text) from public, anon;
grant execute on function public.moya_pochta_podtverzhdena(), public.oplata_sozdat(text) to authenticated;
