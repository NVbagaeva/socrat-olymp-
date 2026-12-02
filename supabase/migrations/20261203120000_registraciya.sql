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
--   • вход сразу, подтверждение почты не блокирует. Служба входа
--     подтверждает почту сама при регистрации (GOTRUE_MAILER_AUTOCONFIRM)
--     и сразу отдаёт сессию; настоящее подтверждение ведёт база —
--     таблица pochta: письмо со ссылкой шлёт рассыльщик, ссылка ставит
--     отметку. Подтверждённая почта обязательна для оплаты и выдачи ДЗ
--     и вариантов — здесь. (Настройка службы входа
--     GOTRUE_MAILER_ALLOW_UNVERIFIED_EMAIL_SIGN_INS в v2.196.0 ни
--     регистрацию, ни вход не меняет — проверено в CI и по исходникам.)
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

/* ── Подтверждённая почта: своё письмо со ссылкой ─────────────── */

-- Почта аккаунта и её подтверждение. Строка на аккаунт: при регистрации
-- — неподтверждённая и с письмом в очереди; у старых аккаунтов —
-- подтверждённая (служба входа подтверждала их ссылкой сама).
create table public.pochta (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  podtverzhdena_at timestamptz,
  -- sha256 одноразового токена из письма; сам токен не хранится.
  token_hash text,
  letter_sent_at timestamptz,
  -- Письмо нужно отправить не раньше этого времени; null — не нужно.
  pismo_nuzhno_s timestamptz,
  pisem_n smallint not null default 0,
  pisem_den date
);
create unique index pochta_token_idx on public.pochta (token_hash) where token_hash is not null;
comment on table public.pochta is 'Подтверждение почты аккаунта ссылкой из письма. Пишут только функции базы.';
alter table public.pochta enable row level security;
revoke all on public.pochta from anon, authenticated;

insert into public.pochta (user_id, email, podtverzhdena_at)
select id, email, email_confirmed_at from auth.users where email_confirmed_at is not null
on conflict (user_id) do nothing;

-- Новый аккаунт — строка с письмом в очереди.
create or replace function public.pochta_novyy()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.pochta (user_id, email, pismo_nuzhno_s)
  values (new.id, new.email, now())
  on conflict (user_id) do nothing;
  return new;
end $$;

create trigger auth_users_pochta after insert on auth.users
  for each row execute function public.pochta_novyy();

-- Смена почты: новую служба входа подтверждает своей ссылкой, без неё
-- почта аккаунта не меняется — значит, новая уже подтверждена.
create or replace function public.pochta_smena()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    insert into public.pochta (user_id, email, podtverzhdena_at)
    values (new.id, new.email, now())
    on conflict (user_id) do update
      set email = excluded.email, podtverzhdena_at = now(), token_hash = null, pismo_nuzhno_s = null;
  end if;
  return new;
end $$;

create trigger auth_users_pochta_smena after update of email on auth.users
  for each row execute function public.pochta_smena();

-- Подтверждена ли почта аккаунта — та, что у него сейчас.
create or replace function public.pochta_podtverzhdena(p_user uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.pochta p join auth.users u on u.id = p.user_id
     where p.user_id = p_user and p.podtverzhdena_at is not null and lower(p.email) = lower(u.email))
$$;

-- Своя почта — для сайта (плашка, кнопка оплаты).
create or replace function public.moya_pochta_podtverzhdena()
returns boolean
language sql stable security definer set search_path = ''
as $$ select public.pochta_podtverzhdena(auth.uid()) $$;

-- Рассыльщику (infra/lite/notifier): кому пора отправить письмо; выдаёт
-- новый одноразовый токен и отмечает отправку. Не больше 5 писем в сутки.
create or replace function public.pochta_zabrat(p_limit int default 20)
returns table (user_id uuid, email text, token text)
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  v_token text;
  v_den date := (now() at time zone 'Europe/Moscow')::date;
begin
  for r in
    select p.user_id, p.email
      from public.pochta p
     where p.podtverzhdena_at is null
       and p.pismo_nuzhno_s is not null and p.pismo_nuzhno_s <= now()
       and not (p.pisem_den = v_den and p.pisem_n >= 5)
     order by p.pismo_nuzhno_s
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of p skip locked
  loop
    v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    update public.pochta p
       set token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex'),
           letter_sent_at = now(),
           pismo_nuzhno_s = null,
           pisem_n = case when p.pisem_den = v_den then p.pisem_n + 1 else 1 end,
           pisem_den = v_den
     where p.user_id = r.user_id;
    user_id := r.user_id;
    email := r.email;
    token := v_token;
    return next;
  end loop;
end $$;

-- Итог отправки: временный сбой — повтор через 5 минут.
create or replace function public.pochta_itog(p_user uuid, p_povtor boolean)
returns void
language sql security definer set search_path = ''
as $$
  update public.pochta
     set pismo_nuzhno_s = case when p_povtor then now() + interval '5 minutes' end
   where user_id = p_user and podtverzhdena_at is null
$$;

-- Кнопка «Отправить письмо ещё раз»: не чаще раза в минуту, 5 в сутки.
create or replace function public.pochta_snova()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v public.pochta;
  v_den date := (now() at time zone 'Europe/Moscow')::date;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = 'insufficient_privilege';
  end if;
  select * into v from public.pochta where user_id = auth.uid() for update;
  if not found then
    insert into public.pochta (user_id, email, pismo_nuzhno_s)
    select id, email, now() from auth.users where id = auth.uid();
    return jsonb_build_object('ok', true);
  end if;
  if public.pochta_podtverzhdena(auth.uid()) then
    raise exception 'already_confirmed: почта уже подтверждена' using errcode = 'check_violation';
  end if;
  if v.pismo_nuzhno_s is not null then
    return jsonb_build_object('ok', true, 'uzhe', true);
  end if;
  if v.letter_sent_at is not null and v.letter_sent_at > now() - interval '1 minute' then
    raise exception 'too_soon: письмо можно отправить ещё раз через минуту' using errcode = 'check_violation';
  end if;
  if v.pisem_den = v_den and v.pisem_n >= 5 then
    raise exception 'too_many: сегодня уже 5 писем, попробуйте завтра' using errcode = 'check_violation';
  end if;
  update public.pochta
     set pismo_nuzhno_s = now(), email = (select email from auth.users where id = auth.uid())
   where user_id = auth.uid();
  return jsonb_build_object('ok', true);
end $$;

-- Ссылка из письма: одноразовая, 7 дней. Вызывает рассыльщик.
create or replace function public.pochta_podtverdit(p_token text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v public.pochta;
begin
  select * into v from public.pochta
   where token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
     and letter_sent_at > now() - interval '7 days'
   for update;
  if not found then
    raise exception 'bad_token: ссылка устарела или уже использована' using errcode = 'check_violation';
  end if;
  update public.pochta
     set podtverzhdena_at = now(), token_hash = null, pismo_nuzhno_s = null
   where user_id = v.user_id;
  return v.user_id;
end $$;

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

revoke execute on function public.pochta_podtverzhdena(uuid), public.vydacha_trebuet_pochty(),
  public.pochta_novyy(), public.pochta_smena(), public.pochta_zabrat(int),
  public.pochta_itog(uuid, boolean), public.pochta_podtverdit(text)
  from public, anon, authenticated;
grant execute on function public.pochta_zabrat(int), public.pochta_itog(uuid, boolean),
  public.pochta_podtverdit(text) to service_role;
revoke execute on function public.moya_pochta_podtverzhdena(), public.oplata_sozdat(text),
  public.pochta_snova() from public, anon;
grant execute on function public.moya_pochta_podtverzhdena(), public.oplata_sozdat(text),
  public.pochta_snova() to authenticated;
