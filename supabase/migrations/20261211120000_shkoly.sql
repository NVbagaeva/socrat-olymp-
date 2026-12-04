-- Этап 5 воронки (docs/shkoly.md): школы и учебные центры.
--
-- 1. Заявка на пилот со страницы /dlya-shkol/ (гость или вошедший):
--    школа, должность, имя, почта, телефон по желанию — с галочкой
--    согласия текущей редакции документов. Письмо о заявке — всем
--    администраторам сайта (shkoly_zayavki_zabrat → рассыльщик), список —
--    в кабинете администратора (admin_shkoly_zayavki).
-- 2. Пилот: администратор сайта открывает школе две недели
--    (admin_shkola_pilot) — автору заявки уходит приглашение стать
--    администратором школы.
-- 3. Школьный доступ: администратор школы приглашает учителей по почте;
--    на время пилота у участников — тариф «Учитель» (tarify_dostup,
--    istochnik = 'shkola'). Администратор школы видит учителей, их классы,
--    выданные ДЗ и результаты классов — только сводные числа, без имён и
--    ответов учеников (moya_shkola).

/* ── Заявки ────────────────────────────────────────────────────── */

create table public.shkoly_zayavki (
  id bigserial primary key,
  shkola text not null check (length(btrim(shkola)) between 2 and 200),
  dolzhnost text not null check (length(btrim(dolzhnost)) between 2 and 100),
  imya text not null check (length(btrim(imya)) between 2 and 100),
  email text not null check (email = lower(email) and length(email) <= 254
                             and email ~ '^[^\s<>@,;:"''()]+@[^\s<>@,;:"''()]+\.[^\s<>@,;:"''()]+$'),
  telefon text check (telefon ~ '^\+?[0-9][0-9 ()-]{5,22}$'),
  kommentariy text check (length(kommentariy) <= 1000),
  -- Ход заявки в кабинете администратора сайта.
  status text not null default 'novaya' check (status in ('novaya', 'v_rabote', 'pilot', 'otkaz')),
  zametka text check (length(zametka) <= 2000),
  -- Согласие: редакция документов, время и полный IP — доказательство.
  soglasie_versiya date not null,
  soglasie_at timestamptz not null default now(),
  ip inet,
  user_id uuid references auth.users (id) on delete set null,
  anon_id text check (anon_id ~ '^[a-z0-9]{16,40}$'),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  -- Письмо администратору сайта: очередь и повтор.
  pismo_nuzhno_s timestamptz default now(),
  pismo_at timestamptz,
  created_at timestamptz not null default now()
);
create index shkoly_zayavki_ochered on public.shkoly_zayavki (pismo_nuzhno_s) where pismo_nuzhno_s is not null;
create index shkoly_zayavki_ip on public.shkoly_zayavki (ip, created_at desc);
comment on table public.shkoly_zayavki is
  'Заявки школ на пилот (/dlya-shkol/): контакт и согласие. Пишут только функции базы, читает администратор.';

/* ── Школы, участники, приглашения ─────────────────────────────── */

create table public.shkoly (
  id uuid primary key default gen_random_uuid(),
  nazvanie text not null check (length(btrim(nazvanie)) between 2 and 200),
  -- Конец пилота: до него у участников — тариф «Учитель».
  pilot_do timestamptz not null,
  zayavka_id bigint unique references public.shkoly_zayavki (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.shkola_chleny (
  shkola_id uuid not null references public.shkoly (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rol text not null check (rol in ('admin', 'uchitel')),
  joined_at timestamptz not null default now(),
  primary key (shkola_id, user_id)
);
-- Человек — участник не больше чем одной школы.
create unique index shkola_chleny_user on public.shkola_chleny (user_id);

create table public.shkola_priglasheniya (
  id uuid primary key default gen_random_uuid(),
  shkola_id uuid not null references public.shkoly (id) on delete cascade,
  rol text not null check (rol in ('admin', 'uchitel')),
  email text not null check (email = lower(email) and length(email) <= 254
                             and email ~ '^[^\s<>@,;:"''()]+@[^\s<>@,;:"''()]+\.[^\s<>@,;:"''()]+$'),
  -- Код ссылки из письма. Таблица закрыта: читают только функции базы.
  kod text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_at timestamptz,
  used_by uuid references auth.users (id) on delete set null,
  otozvano_at timestamptz,
  pismo_nuzhno_s timestamptz default now(),
  pismo_at timestamptz
);
create index shkola_priglasheniya_shkola on public.shkola_priglasheniya (shkola_id, created_at desc);
create index shkola_priglasheniya_ochered on public.shkola_priglasheniya (pismo_nuzhno_s)
  where pismo_nuzhno_s is not null;

-- Доступ на время пилота — строка в tarify_dostup с источником «школа».
alter table public.tarify_dostup drop constraint tarify_dostup_istochnik_check;
alter table public.tarify_dostup add constraint tarify_dostup_istochnik_check
  check (istochnik in ('probnyy', 'oplata', 'admin', 'shkola'));
alter table public.tarify_dostup add column shkola_id uuid references public.shkoly (id) on delete cascade;
create index tarify_dostup_shkola on public.tarify_dostup (shkola_id) where shkola_id is not null;

alter table public.shkoly_zayavki enable row level security;
alter table public.shkoly enable row level security;
alter table public.shkola_chleny enable row level security;
alter table public.shkola_priglasheniya enable row level security;
revoke all on public.shkoly_zayavki, public.shkoly, public.shkola_chleny, public.shkola_priglasheniya
  from anon, authenticated;
revoke all on sequence public.shkoly_zayavki_id_seq from anon, authenticated;

/* ── Заявка ────────────────────────────────────────────────────── */

-- Сайт: заявка на пилот. Ответ {ok: true} и для honeypot.
create or replace function public.shkola_zayavka(
  p_shkola text,
  p_dolzhnost text,
  p_imya text,
  p_email text,
  p_telefon text,
  p_kommentariy text,
  p_soglasie boolean,
  p_versiya text,
  p_hp text default null,
  p_anon text default null,
  p_utm jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_tel text := nullif(regexp_replace(btrim(coalesce(p_telefon, '')), '\s+', ' ', 'g'), '');
  v_ip inet := public.lead_ip();
  v_versiya date := public.current_documents_version();
  v_videl date;
  v_utm jsonb := case when jsonb_typeof(p_utm) = 'object' then p_utm else '{}'::jsonb end;
  v_anon text := case when p_anon ~ '^[a-z0-9]{16,40}$' then p_anon end;
begin
  if coalesce(p_hp, '') <> '' then
    return jsonb_build_object('ok', true);
  end if;
  if v_ip is not null and (select count(*) from public.shkoly_zayavki
                            where ip = v_ip and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'too_many: слишком много заявок с этого адреса, попробуйте через час'
      using errcode = 'check_violation';
  end if;
  if length(btrim(coalesce(p_shkola, ''))) not between 2 and 200 then
    raise exception 'bad_shkola: укажите школу или учебный центр' using errcode = 'check_violation';
  end if;
  if length(btrim(coalesce(p_dolzhnost, ''))) not between 2 and 100 then
    raise exception 'bad_dolzhnost: укажите должность' using errcode = 'check_violation';
  end if;
  if length(btrim(coalesce(p_imya, ''))) not between 2 and 100 then
    raise exception 'bad_imya: укажите, как к вам обращаться' using errcode = 'check_violation';
  end if;
  if length(v_email) > 254
     or v_email !~ '^[^\s<>@,;:"''()]+@[^\s<>@,;:"''()]+\.[^\s<>@,;:"''()]+$' then
    raise exception 'bad_email: проверьте адрес почты' using errcode = 'check_violation';
  end if;
  if v_tel is not null and v_tel !~ '^\+?[0-9][0-9 ()-]{5,22}$' then
    raise exception 'bad_telefon: проверьте номер телефона' using errcode = 'check_violation';
  end if;
  if length(coalesce(p_kommentariy, '')) > 1000 then
    raise exception 'bad_kommentariy: комментарий длиннее 1000 знаков' using errcode = 'check_violation';
  end if;
  if p_soglasie is not true then
    raise exception 'consent_required: без согласия заявку не отправить' using errcode = 'check_violation';
  end if;
  begin
    v_videl := case when p_versiya ~ '^\d{2}\.\d{2}\.\d{4}$' then to_date(p_versiya, 'DD.MM.YYYY')
                    else p_versiya::date end;
  exception when others then
    v_videl := null;
  end;
  if v_versiya is null or v_videl is distinct from v_versiya then
    raise exception 'outdated_documents: обновите страницу — документы изменились'
      using errcode = 'check_violation';
  end if;

  insert into public.shkoly_zayavki (shkola, dolzhnost, imya, email, telefon, kommentariy,
                                     soglasie_versiya, ip, user_id, anon_id,
                                     utm_source, utm_medium, utm_campaign)
  values (btrim(p_shkola), btrim(p_dolzhnost), btrim(p_imya), v_email, v_tel,
          nullif(btrim(coalesce(p_kommentariy, '')), ''), v_versiya, v_ip, auth.uid(), v_anon,
          public.events_str(v_utm ->> 'source', 80), public.events_str(v_utm ->> 'medium', 80),
          public.events_str(v_utm ->> 'campaign', 120));

  if v_anon is not null then
    begin
      insert into public.events (user_id, anon_id, event, props, utm_source, utm_medium, utm_campaign, ip)
      values (auth.uid(), v_anon, 'school_lead', '{}'::jsonb,
              public.events_str(v_utm ->> 'source', 80), public.events_str(v_utm ->> 'medium', 80),
              public.events_str(v_utm ->> 'campaign', 120), public.events_ip());
    exception when others then
      null;
    end;
  end if;
  return jsonb_build_object('ok', true);
end $$;

/* ── Рассыльщик: письма о заявках и приглашения ────────────────── */

-- Новые заявки — письмом всем администраторам сайта (их адреса — из аккаунтов).
create or replace function public.shkoly_zayavki_zabrat(p_limit int default 20)
returns table (id bigint, shkola text, dolzhnost text, imya text, email text, telefon text,
               kommentariy text, utm_source text, created_at timestamptz, komu text[])
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_komu text[];
  r record;
begin
  select array_agg(distinct lower(u.email)) into v_komu
    from public.profiles p join auth.users u on u.id = p.user_id
   where p.role = 'admin' and u.email is not null;
  if v_komu is null then
    return;
  end if;
  for r in
    select z.* from public.shkoly_zayavki z
     where z.pismo_nuzhno_s is not null and z.pismo_nuzhno_s <= now()
       and z.created_at > now() - interval '7 days'
     order by z.pismo_nuzhno_s
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of z skip locked
  loop
    update public.shkoly_zayavki set pismo_nuzhno_s = null, pismo_at = now() where shkoly_zayavki.id = r.id;
    id := r.id; shkola := r.shkola; dolzhnost := r.dolzhnost; imya := r.imya; email := r.email;
    telefon := r.telefon; kommentariy := r.kommentariy; utm_source := r.utm_source;
    created_at := r.created_at; komu := v_komu;
    return next;
  end loop;
end $$;

create or replace function public.shkoly_zayavka_itog(p_id bigint, p_povtor boolean)
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.shkoly_zayavki
     set pismo_nuzhno_s = case when p_povtor then now() + interval '15 minutes' end,
         pismo_at = null
   where id = p_id
$$;

-- Приглашения: письмо со ссылкой /shkola/priglashenie/?k=…
create or replace function public.shkola_priglasheniya_zabrat(p_limit int default 20)
returns table (id uuid, email text, rol text, kod text, shkola text, kto text, expires_at timestamptz)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r record;
begin
  for r in
    select pr.id, pr.email, pr.rol, pr.kod, s.nazvanie, pr.expires_at,
           (select display_name from public.profiles where user_id = pr.created_by) as kto
      from public.shkola_priglasheniya pr
      join public.shkoly s on s.id = pr.shkola_id
     where pr.pismo_nuzhno_s is not null and pr.pismo_nuzhno_s <= now()
       and pr.used_at is null and pr.otozvano_at is null and pr.expires_at > now()
     order by pr.pismo_nuzhno_s
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of pr skip locked
  loop
    update public.shkola_priglasheniya set pismo_nuzhno_s = null, pismo_at = now()
     where shkola_priglasheniya.id = r.id;
    id := r.id; email := r.email; rol := r.rol; kod := r.kod; shkola := r.nazvanie;
    kto := r.kto; expires_at := r.expires_at;
    return next;
  end loop;
end $$;

create or replace function public.shkola_priglashenie_itog(p_id uuid, p_povtor boolean)
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.shkola_priglasheniya
     set pismo_nuzhno_s = case when p_povtor then now() + interval '15 minutes' end,
         pismo_at = null
   where id = p_id
$$;

-- Сроки хранения (Политика, п. 6.7): заявка — год с даты подачи, а
-- если по ней идёт пилот — до его конца; почта в непринятом приглашении —
-- 30 дней после того, как оно истекло или его отозвали. Зовёт рассыльщик.
create or replace function public.shkoly_ochistit()
returns int
language sql volatile security definer set search_path = ''
as $$
  with pr as (
    delete from public.shkola_priglasheniya
     where used_at is null
       and (expires_at < now() - interval '30 days' or otozvano_at < now() - interval '30 days')
    returning 1
  ), z as (
    delete from public.shkoly_zayavki z
     where z.created_at < now() - interval '1 year'
       and not exists (select 1 from public.shkoly s where s.zayavka_id = z.id and s.pilot_do > now())
    returning 1
  )
  select ((select count(*) from pr) + (select count(*) from z))::int
$$;

/* ── Пилот: администратор сайта ────────────────────────────────── */

create or replace function public.admin_shkoly_zayavki()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'tolko_admin' using errcode = 'insufficient_privilege';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
             'id', z.id, 'shkola', z.shkola, 'dolzhnost', z.dolzhnost, 'imya', z.imya,
             'email', z.email, 'telefon', z.telefon, 'kommentariy', z.kommentariy,
             'status', z.status, 'zametka', z.zametka, 'utm_source', z.utm_source,
             'created_at', z.created_at, 'pismo_at', z.pismo_at,
             'pilot', (select jsonb_build_object(
                         'id', s.id, 'nazvanie', s.nazvanie, 'pilot_do', s.pilot_do,
                         'uchastnikov', (select count(*) from public.shkola_chleny where shkola_id = s.id),
                         'priglasheno', (select count(*) from public.shkola_priglasheniya
                                          where shkola_id = s.id and used_at is null
                                            and otozvano_at is null and expires_at > now()))
                         from public.shkoly s where s.zayavka_id = z.id)))
           order by z.created_at desc)
      from public.shkoly_zayavki z), '[]'::jsonb);
end $$;

create or replace function public.admin_shkola_zayavka(p_id bigint, p_status text, p_zametka text default null)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'tolko_admin' using errcode = 'insufficient_privilege';
  end if;
  if p_status not in ('novaya', 'v_rabote', 'pilot', 'otkaz') then
    raise exception 'bad_status' using errcode = 'check_violation';
  end if;
  update public.shkoly_zayavki
     set status = p_status, zametka = nullif(btrim(coalesce(p_zametka, '')), '')
   where id = p_id;
  if not found then
    raise exception 'net_zayavki' using errcode = 'no_data_found';
  end if;
end $$;

-- Открыть пилот по заявке (или продлить): школа, срок, приглашение
-- автору заявки стать администратором школы. Доступ участников
-- продлевается вместе со сроком.
create or replace function public.admin_shkola_pilot(p_zayavka bigint, p_dney int default 14,
                                                     p_nazvanie text default null)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  z public.shkoly_zayavki;
  s public.shkoly;
  v_do timestamptz;
begin
  if not public.is_admin() then
    raise exception 'tolko_admin' using errcode = 'insufficient_privilege';
  end if;
  if p_dney is null or p_dney not between 1 and 90 then
    raise exception 'bad_dney: срок пилота — от 1 до 90 дней' using errcode = 'check_violation';
  end if;
  select * into z from public.shkoly_zayavki where id = p_zayavka for update;
  if z.id is null then
    raise exception 'net_zayavki' using errcode = 'no_data_found';
  end if;
  select * into s from public.shkoly where zayavka_id = z.id for update;
  if s.id is null then
    -- Конец пилота — конец дня по Москве.
    v_do := ((((now() at time zone 'Europe/Moscow')::date + p_dney)::timestamp) at time zone 'Europe/Moscow');
    insert into public.shkoly (nazvanie, pilot_do, zayavka_id)
    values (coalesce(nullif(btrim(coalesce(p_nazvanie, '')), ''), z.shkola), v_do, z.id)
    returning * into s;
    insert into public.shkola_priglasheniya (shkola_id, rol, email, created_by)
    values (s.id, 'admin', z.email, auth.uid());
  else
    v_do := ((((greatest(s.pilot_do, now()) at time zone 'Europe/Moscow')::date + p_dney)::timestamp)
             at time zone 'Europe/Moscow');
    update public.shkoly set pilot_do = v_do,
           nazvanie = coalesce(nullif(btrim(coalesce(p_nazvanie, '')), ''), nazvanie)
     where id = s.id returning * into s;
    -- Срок участников — до нового конца пилота (и после конца прежнего);
    -- убранных из школы не возвращаем.
    update public.tarify_dostup d set konets = v_do
     where d.shkola_id = s.id
       and d.id = (select max(d2.id) from public.tarify_dostup d2
                    where d2.user_id = d.user_id and d2.shkola_id = s.id)
       and exists (select 1 from public.shkola_chleny c where c.shkola_id = s.id and c.user_id = d.user_id);
  end if;
  update public.shkoly_zayavki set status = 'pilot' where id = z.id;
  return jsonb_build_object('shkola_id', s.id, 'nazvanie', s.nazvanie, 'pilot_do', s.pilot_do);
end $$;

/* ── Школа: участники ──────────────────────────────────────────── */

create or replace function public.shkola_moya(p_user uuid)
returns public.shkola_chleny
language sql stable security definer set search_path = ''
as $$ select * from public.shkola_chleny where user_id = p_user $$;

-- Администратор школы приглашает учителя (или второго администратора).
create or replace function public.shkola_priglasit(p_email text, p_rol text default 'uchitel')
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  m public.shkola_chleny := public.shkola_moya(auth.uid());
  s public.shkoly;
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_id uuid;
begin
  if m.rol is distinct from 'admin' then
    raise exception 'tolko_admin_shkoly' using errcode = 'insufficient_privilege';
  end if;
  select * into s from public.shkoly where id = m.shkola_id;
  if s.pilot_do <= now() then
    raise exception 'pilot_zakonchilsya: срок пилота закончился' using errcode = 'check_violation';
  end if;
  if p_rol not in ('admin', 'uchitel') then
    raise exception 'bad_rol' using errcode = 'check_violation';
  end if;
  if length(v_email) > 254
     or v_email !~ '^[^\s<>@,;:"''()]+@[^\s<>@,;:"''()]+\.[^\s<>@,;:"''()]+$' then
    raise exception 'bad_email: проверьте адрес почты' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.shkola_chleny c join auth.users u on u.id = c.user_id
              where c.shkola_id = s.id and lower(u.email) = v_email) then
    raise exception 'uzhe_v_shkole: этот учитель уже в школе' using errcode = 'unique_violation';
  end if;
  if (select count(*) from public.shkola_priglasheniya
       where shkola_id = s.id and created_at > now() - interval '1 day') >= 50 then
    raise exception 'too_many: не больше 50 приглашений в сутки' using errcode = 'check_violation';
  end if;
  -- Повторное приглашение на тот же адрес заменяет прежнее.
  update public.shkola_priglasheniya set otozvano_at = now()
   where shkola_id = s.id and email = v_email and used_at is null and otozvano_at is null;
  insert into public.shkola_priglasheniya (shkola_id, rol, email, created_by)
  values (s.id, p_rol, v_email, auth.uid())
  returning id into v_id;
  return jsonb_build_object('id', v_id);
end $$;

create or replace function public.shkola_priglashenie_otozvat(p_id uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  m public.shkola_chleny := public.shkola_moya(auth.uid());
begin
  if m.rol is distinct from 'admin' then
    raise exception 'tolko_admin_shkoly' using errcode = 'insufficient_privilege';
  end if;
  update public.shkola_priglasheniya set otozvano_at = now(), pismo_nuzhno_s = null
   where id = p_id and shkola_id = m.shkola_id and used_at is null and otozvano_at is null;
end $$;

-- Убрать участника: из школы и без пилотного доступа. Себя — нельзя.
create or replace function public.shkola_ubrat(p_user uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  m public.shkola_chleny := public.shkola_moya(auth.uid());
begin
  if m.rol is distinct from 'admin' then
    raise exception 'tolko_admin_shkoly' using errcode = 'insufficient_privilege';
  end if;
  if p_user = auth.uid() then
    raise exception 'sebya_nelzya: себя убрать нельзя' using errcode = 'check_violation';
  end if;
  delete from public.shkola_chleny where shkola_id = m.shkola_id and user_id = p_user;
  if not found then
    raise exception 'net_uchastnika' using errcode = 'no_data_found';
  end if;
  update public.tarify_dostup set nachalo = least(nachalo, now() - interval '1 second'), konets = now()
   where user_id = p_user and shkola_id = m.shkola_id and konets > now();
end $$;

-- Страница приглашения: что за школа (без входа — только название).
create or replace function public.shkola_priglashenie(p_kod text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  pr public.shkola_priglasheniya;
  s public.shkoly;
begin
  if p_kod is null or p_kod !~ '^[a-f0-9]{64}$' then
    return jsonb_build_object('ok', false, 'prichina', 'net');
  end if;
  select * into pr from public.shkola_priglasheniya where kod = p_kod;
  if pr.id is null or pr.otozvano_at is not null then
    return jsonb_build_object('ok', false, 'prichina', 'net');
  end if;
  select * into s from public.shkoly where id = pr.shkola_id;
  if pr.used_at is not null then
    return jsonb_build_object('ok', false, 'prichina', 'ispolzovano', 'shkola', s.nazvanie);
  end if;
  if pr.expires_at <= now() or s.pilot_do <= now() then
    return jsonb_build_object('ok', false, 'prichina', 'istek', 'shkola', s.nazvanie);
  end if;
  return jsonb_build_object('ok', true, 'shkola', s.nazvanie, 'rol', pr.rol, 'pilot_do', s.pilot_do);
end $$;

-- Принять приглашение: вошедший учитель становится участником школы и
-- получает тариф «Учитель» до конца пилота.
create or replace function public.shkola_prinyat(p_kod text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  pr public.shkola_priglasheniya;
  s public.shkoly;
  m public.shkola_chleny;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = 'insufficient_privilege';
  end if;
  if public.my_role() not in ('tutor', 'admin') then
    raise exception 'nuzhen_uchitel: приглашение — для аккаунта учителя' using errcode = 'check_violation';
  end if;
  select * into pr from public.shkola_priglasheniya
   where kod = p_kod and p_kod ~ '^[a-f0-9]{64}$' for update;
  if pr.id is null or pr.otozvano_at is not null then
    raise exception 'net_priglasheniya' using errcode = 'no_data_found';
  end if;
  select * into s from public.shkoly where id = pr.shkola_id;
  if pr.used_at is not null then
    if pr.used_by = auth.uid() then
      return jsonb_build_object('shkola_id', s.id, 'shkola', s.nazvanie, 'rol', pr.rol);
    end if;
    raise exception 'ispolzovano: приглашение уже приняли' using errcode = 'check_violation';
  end if;
  if pr.expires_at <= now() or s.pilot_do <= now() then
    raise exception 'istek: приглашение больше не действует' using errcode = 'check_violation';
  end if;
  m := public.shkola_moya(auth.uid());
  if m.shkola_id is not null and m.shkola_id <> s.id then
    raise exception 'drugaya_shkola: вы уже участник другой школы' using errcode = 'check_violation';
  end if;
  if m.shkola_id is null then
    insert into public.shkola_chleny (shkola_id, user_id, rol) values (s.id, auth.uid(), pr.rol);
  elsif pr.rol = 'admin' and m.rol <> 'admin' then
    update public.shkola_chleny set rol = 'admin' where shkola_id = s.id and user_id = auth.uid();
  end if;
  update public.shkola_priglasheniya set used_at = now(), used_by = auth.uid(), pismo_nuzhno_s = null
   where id = pr.id;
  if not exists (select 1 from public.tarify_dostup
                  where user_id = auth.uid() and shkola_id = s.id and konets > now()) then
    insert into public.tarify_dostup (user_id, tarif, konets, istochnik, shkola_id)
    values (auth.uid(), 'repetitor', s.pilot_do, 'shkola', s.id);
  end if;
  perform public.events_server(auth.uid(), 'school_join', jsonb_build_object('rol', pr.rol));
  return jsonb_build_object('shkola_id', s.id, 'shkola', s.nazvanie, 'rol', pr.rol);
end $$;

/* ── Кабинет школы ─────────────────────────────────────────────── */

-- Доля верных ответов по набору ответов ДЗ, 0–100; нет ответов — null.
create or replace function public.shkola_verno(p_hw uuid[], p_users uuid[] default null)
returns int
language sql stable security definer set search_path = ''
as $$
  select case when count(*) filter (where state <> 'open') = 0 then null
              else round(100.0 * count(*) filter (where state = 'right')
                         / count(*) filter (where state <> 'open'))::int end
    from public.homework2_answers
   where homework_id = any (p_hw) and (p_users is null or user_id = any (p_users))
$$;

-- Школа вошедшего. Учителю — название, срок, кто администратор;
-- администратору школы — ещё учителя, приглашения, классы и выданные ДЗ
-- со сводными результатами (без имён и ответов учеников).
create or replace function public.moya_shkola()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  m public.shkola_chleny := public.shkola_moya(auth.uid());
  s public.shkoly;
  v jsonb;
  v_uchitelya uuid[];
begin
  if m.shkola_id is null then
    return null;
  end if;
  select * into s from public.shkoly where id = m.shkola_id;
  v := jsonb_build_object(
    'id', s.id, 'nazvanie', s.nazvanie, 'pilot_do', s.pilot_do, 'rol', m.rol,
    'admin', (select jsonb_agg(p.display_name order by c.joined_at)
                from public.shkola_chleny c join public.profiles p on p.user_id = c.user_id
               where c.shkola_id = s.id and c.rol = 'admin'));
  if m.rol <> 'admin' then
    return v;
  end if;

  select array_agg(user_id) into v_uchitelya from public.shkola_chleny where shkola_id = s.id;

  return v || jsonb_build_object(
    'uchitelya', coalesce((
      select jsonb_agg(jsonb_build_object(
               'user_id', c.user_id, 'imya', p.display_name, 'email', u.email, 'rol', c.rol,
               'joined_at', c.joined_at, 'ya', c.user_id = auth.uid(),
               'klassov', (select count(*) from public.classes k
                            where k.tutor_id = c.user_id and k.archived_at is null),
               'uchenikov', (select count(distinct cm.user_id) from public.classes k
                               join public.class_members cm on cm.class_id = k.id
                              where k.tutor_id = c.user_id and k.archived_at is null),
               'rabot', (select count(*) from public.homework2 h
                          where h.tutor_id = c.user_id and h.status in ('published', 'closed')))
             order by c.rol, c.joined_at)
        from public.shkola_chleny c
        join public.profiles p on p.user_id = c.user_id
        join auth.users u on u.id = c.user_id
       where c.shkola_id = s.id), '[]'::jsonb),
    'priglasheniya', coalesce((
      select jsonb_agg(jsonb_build_object('id', pr.id, 'email', pr.email, 'rol', pr.rol,
                                          'created_at', pr.created_at, 'expires_at', pr.expires_at,
                                          'otpravleno', pr.pismo_at is not null)
             order by pr.created_at desc)
        from public.shkola_priglasheniya pr
       where pr.shkola_id = s.id and pr.used_at is null and pr.otozvano_at is null
         and pr.expires_at > now()), '[]'::jsonb),
    'klassy', coalesce((
      select jsonb_agg(x order by x ->> 'uchitel', x ->> 'klass')
        from (
          select jsonb_build_object(
                   'id', k.id, 'klass', k.name, 'uchitel', p.display_name,
                   'uchenikov', (select count(*) from public.class_members where class_id = k.id),
                   'rabot', cardinality(hw.ids),
                   'sdano', case when coalesce(hw.vydano, 0) = 0 then null
                                 else round(100.0 * hw.sdano / hw.vydano)::int end,
                   'verno', public.shkola_verno(hw.ids, mem.ids)) as x
            from public.classes k
            join public.profiles p on p.user_id = k.tutor_id
            cross join lateral (select coalesce(array_agg(user_id), '{}') as ids
                                  from public.class_members where class_id = k.id) mem
            cross join lateral (
              select coalesce(array_agg(distinct h.id), '{}') as ids,
                     (select count(*) from public.homework2_recipients r
                       where r.homework_id = any (array_agg(distinct h.id)) and r.user_id = any (mem.ids)) as vydano,
                     (select count(*) from public.homework2_recipients r
                       where r.homework_id = any (array_agg(distinct h.id)) and r.user_id = any (mem.ids)
                         and r.submitted_at is not null) as sdano
                from public.homework2_targets t
                join public.homework2 h on h.id = t.homework_id
               where t.class_id = k.id and h.status in ('published', 'closed')) hw
           where k.tutor_id = any (v_uchitelya) and k.archived_at is null) q), '[]'::jsonb),
    'raboty', coalesce((
      select jsonb_agg(x order by (x ->> 'vydano_at') desc)
        from (
          select jsonb_strip_nulls(jsonb_build_object(
                   'id', h.id, 'nazvanie', h.title, 'uchitel', p.display_name,
                   'klassy', (select jsonb_agg(k.name order by k.name)
                                from public.homework2_targets t join public.classes k on k.id = t.class_id
                               where t.homework_id = h.id),
                   'vydano_at', coalesce(h.publish_at, h.created_at), 'srok', h.due_at,
                   'zadaniy', (select count(*) from public.homework2_tasks where homework_id = h.id),
                   'poluchateley', (select count(*) from public.homework2_recipients where homework_id = h.id),
                   'sdali', (select count(*) from public.homework2_recipients
                              where homework_id = h.id and submitted_at is not null),
                   'verno', public.shkola_verno(array[h.id]))) as x
            from public.homework2 h
            join public.profiles p on p.user_id = h.tutor_id
           where h.tutor_id = any (v_uchitelya) and h.status in ('published', 'closed')
           order by coalesce(h.publish_at, h.created_at) desc
           limit 100) q), '[]'::jsonb));
end $$;

/* ── Воронка: событие с сайта school_form_open ─────────────────── */

-- Форму пилота увидели (/admin/funnel, «Подробно»); заявка — school_lead,
-- принятое приглашение — school_join: их пишет база.
create or replace function public.events_s_sayta(p_event text)
returns boolean language sql immutable
as $$
  select p_event in ('page_view', 'pricing_view', 'lead_magnet_open', 'lead_telegram', 'signup_start', 'login',
                     'generator_open', 'generation_trial_used', 'generation_done', 'task_solved',
                     'paywall_shown', 'payment_fail', 'school_form_open')
$$;
revoke execute on function public.events_s_sayta(text) from public, anon, authenticated;

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function
  public.shkola_zayavka(text, text, text, text, text, text, boolean, text, text, text, jsonb),
  public.shkoly_zayavki_zabrat(int), public.shkoly_zayavka_itog(bigint, boolean),
  public.shkola_priglasheniya_zabrat(int), public.shkola_priglashenie_itog(uuid, boolean),
  public.shkoly_ochistit(),
  public.admin_shkoly_zayavki(), public.admin_shkola_zayavka(bigint, text, text),
  public.admin_shkola_pilot(bigint, int, text), public.shkola_moya(uuid),
  public.shkola_priglasit(text, text), public.shkola_priglashenie_otozvat(uuid), public.shkola_ubrat(uuid),
  public.shkola_priglashenie(text), public.shkola_prinyat(text),
  public.shkola_verno(uuid[], uuid[]), public.moya_shkola()
  from public, anon, authenticated;

grant execute on function
  public.shkola_zayavka(text, text, text, text, text, text, boolean, text, text, text, jsonb),
  public.shkola_priglashenie(text)
  to anon, authenticated;
grant execute on function
  public.admin_shkoly_zayavki(), public.admin_shkola_zayavka(bigint, text, text),
  public.admin_shkola_pilot(bigint, int, text),
  public.shkola_priglasit(text, text), public.shkola_priglashenie_otozvat(uuid), public.shkola_ubrat(uuid),
  public.shkola_prinyat(text), public.moya_shkola()
  to authenticated;
grant execute on function
  public.shkoly_zayavki_zabrat(int), public.shkoly_zayavka_itog(bigint, boolean),
  public.shkola_priglasheniya_zabrat(int), public.shkola_priglashenie_itog(uuid, boolean),
  public.shkoly_ochistit()
  to service_role;
