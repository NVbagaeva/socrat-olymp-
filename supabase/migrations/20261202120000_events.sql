-- Сквозная аналитика воронки (docs/voronka-analitika.md).
--
-- events — свои события сайта: визит, генератор, окно ограничения,
-- регистрация, счёт, оплата. Пишутся всем посетителям с первого визита:
-- данные остаются на своём сервере и никому не передаются. Почты в
-- событиях нет, IP хранится усечённым (IPv4 — без последнего октета,
-- IPv6 — первые 48 бит).
--
-- Человек до регистрации — anon_id (cookie сайта). Вошёл — anon_id
-- связывается с аккаунтом (events_identity): визиты до регистрации
-- склеиваются с оплатой.
--
-- Источник (UTM первого касания) приходит с каждым событием сайта и
-- при регистрации записывается к аккаунту (user_sources). События
-- сервера (регистрация, счёт, оплата, выдача ДЗ) пишут триггеры: они
-- не зависят от того, открыта ли у человека вкладка.

/* ── Таблицы ───────────────────────────────────────────────────── */

create table public.events (
  id bigserial primary key,
  ts timestamptz not null default now(),
  -- Без внешнего ключа: событие переживает удаление аккаунта, но уже без
  -- него — user_id обнуляет триггер profiles_events_udalen.
  user_id uuid,
  anon_id text check (anon_id ~ '^[a-z0-9]{16,40}$'),
  event text not null check (event ~ '^[a-z_]{3,40}$'),
  props jsonb not null default '{}'::jsonb,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  referrer text,
  device text check (device in ('mobile', 'tablet', 'desktop')),
  -- Адрес страницы без домена и без параметров.
  url text,
  -- Усечённый IP: только для защиты от накрутки.
  ip inet
);
create index events_ts_idx on public.events (ts);
create index events_event_ts_idx on public.events (event, ts);
create index events_anon_idx on public.events (anon_id, ts desc);
create index events_user_idx on public.events (user_id, ts desc) where user_id is not null;
create index events_ip_idx on public.events (ip, ts desc) where ip is not null;
comment on table public.events is
  'События воронки. Пишут только функции базы; читает только администратор через admin_voronka.';

-- Связь посетителя с аккаунтом: первый вошедший с этим anon_id.
create table public.events_identity (
  anon_id text primary key check (anon_id ~ '^[a-z0-9]{16,40}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  linked_at timestamptz not null default now()
);
create index events_identity_user_idx on public.events_identity (user_id);

-- Источник аккаунта: UTM первого касания на момент регистрации.
create table public.user_sources (
  user_id uuid primary key references auth.users (id) on delete cascade,
  anon_id text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  referrer text,
  created_at timestamptz not null default now()
);
comment on table public.user_sources is 'Откуда пришёл аккаунт: первое касание, записано при регистрации.';

alter table public.events enable row level security;
alter table public.events_identity enable row level security;
alter table public.user_sources enable row level security;
revoke all on public.events, public.events_identity, public.user_sources from anon, authenticated;
revoke all on sequence public.events_id_seq from anon, authenticated;

/* ── Служебное ─────────────────────────────────────────────────── */

-- Строка не длиннее n; пустая — null.
create or replace function public.events_str(p text, n int)
returns text language sql immutable
as $$ select nullif(left(trim(p), n), '') $$;

-- Усечённый IP запроса (заголовок X-Forwarded-For ставит Caddy).
create or replace function public.events_ip()
returns inet
language plpgsql stable set search_path = ''
as $$
declare
  v_raw text;
  v_ip inet;
begin
  v_raw := current_setting('request.headers', true)::jsonb ->> 'x-forwarded-for';
  if v_raw is null then return null; end if;
  -- Последний адрес в списке — тот, что видел свой прокси.
  v_ip := trim(split_part(v_raw, ',', array_length(string_to_array(v_raw, ','), 1)))::inet;
  return host(network(set_masklen(v_ip, case family(v_ip) when 4 then 24 else 48 end)))::inet;
exception when others then
  return null;
end $$;

-- События, которые присылает сайт. Остальные пишет только сервер.
create or replace function public.events_s_sayta(p_event text)
returns boolean language sql immutable
as $$
  select p_event in ('page_view', 'pricing_view', 'lead_magnet_open', 'signup_start', 'login',
                     'generator_open', 'generation_trial_used', 'paywall_shown', 'payment_fail')
$$;

/* ── Событие с сайта ───────────────────────────────────────────── */

-- Вызывает сайт: и гость, и вошедший. Ошибок наружу не отдаёт —
-- аналитика не должна ломать страницу. Лишнее молча отбрасывается.
create or replace function public.track(
  p_event text,
  p_anon text,
  p_props jsonb default '{}'::jsonb,
  p_utm jsonb default '{}'::jsonb,
  p_referrer text default null,
  p_device text default null,
  p_url text default null
)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_ip inet := public.events_ip();
  v_props jsonb := coalesce(p_props, '{}'::jsonb);
  v_utm jsonb := coalesce(p_utm, '{}'::jsonb);
begin
  if not public.events_s_sayta(p_event) then return; end if;
  if p_anon is null or p_anon !~ '^[a-z0-9]{16,40}$' then return; end if;
  if jsonb_typeof(v_props) <> 'object' or length(v_props::text) > 1000 then v_props := '{}'::jsonb; end if;
  if jsonb_typeof(v_utm) <> 'object' then v_utm := '{}'::jsonb; end if;
  -- Защита от накрутки: 300 событий в час с одного посетителя,
  -- 3000 — с одной подсети.
  if (select count(*) from public.events
       where anon_id = p_anon and ts > now() - interval '1 hour') >= 300 then
    return;
  end if;
  if v_ip is not null and (select count(*) from public.events
       where ip = v_ip and ts > now() - interval '1 hour') >= 3000 then
    return;
  end if;

  insert into public.events (user_id, anon_id, event, props, utm_source, utm_medium, utm_campaign,
                             utm_content, referrer, device, url, ip)
  values (v_user, p_anon, p_event, v_props,
          public.events_str(v_utm ->> 'source', 80), public.events_str(v_utm ->> 'medium', 80),
          public.events_str(v_utm ->> 'campaign', 120), public.events_str(v_utm ->> 'content', 120),
          public.events_str(p_referrer, 200),
          case when p_device in ('mobile', 'tablet', 'desktop') then p_device end,
          public.events_str(p_url, 200), v_ip);

  if v_user is not null then
    insert into public.events_identity (anon_id, user_id) values (p_anon, v_user)
    on conflict (anon_id) do nothing;
  end if;
exception when others then
  return;
end $$;

/* ── События сервера ───────────────────────────────────────────── */

-- Событие от имени аккаунта: источник — из user_sources, а если аккаунт
-- старше аналитики — из самого раннего события его посетителя.
create or replace function public.events_server(p_user uuid, p_event text, p_props jsonb default '{}'::jsonb)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.user_sources;
  v_e public.events;
begin
  select * into v from public.user_sources where user_id = p_user;
  if v.user_id is null or v.utm_source is null then
    select e.* into v_e from public.events e
     where (e.user_id = p_user
            or e.anon_id in (select i.anon_id from public.events_identity i where i.user_id = p_user))
       and e.utm_source is not null
     order by e.ts limit 1;
    if v_e.id is not null then
      v.anon_id := coalesce(v.anon_id, v_e.anon_id);
      v.utm_source := v_e.utm_source;
      v.utm_medium := v_e.utm_medium;
      v.utm_campaign := v_e.utm_campaign;
      v.utm_content := v_e.utm_content;
      v.referrer := coalesce(v.referrer, v_e.referrer);
    end if;
  end if;
  if v.anon_id is null then
    select i.anon_id into v.anon_id from public.events_identity i
     where i.user_id = p_user order by i.linked_at limit 1;
  end if;
  insert into public.events (user_id, anon_id, event, props, utm_source, utm_medium, utm_campaign,
                             utm_content, referrer)
  values (p_user, v.anon_id, p_event, coalesce(p_props, '{}'::jsonb), v.utm_source, v.utm_medium,
          v.utm_campaign, v.utm_content, v.referrer);
exception when others then
  -- Аналитика не должна срывать регистрацию и оплату.
  return;
end $$;

-- Регистрация: источник из формы (raw_user_meta_data.istochnik) — к
-- аккаунту, посетитель — к аккаунту, событие signup_done.
create or replace function public.events_on_profile()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v jsonb;
  v_anon text;
begin
  begin
    select coalesce(u.raw_user_meta_data -> 'istochnik', '{}'::jsonb) into v
      from auth.users u where u.id = new.user_id;
    if v is null or jsonb_typeof(v) <> 'object' then v := '{}'::jsonb; end if;
    v_anon := v ->> 'anon_id';
    if v_anon is null or v_anon !~ '^[a-z0-9]{16,40}$' then v_anon := null; end if;
    insert into public.user_sources (user_id, anon_id, utm_source, utm_medium, utm_campaign, utm_content, referrer)
    values (new.user_id, v_anon,
            public.events_str(v ->> 'source', 80), public.events_str(v ->> 'medium', 80),
            public.events_str(v ->> 'campaign', 120), public.events_str(v ->> 'content', 120),
            public.events_str(v ->> 'referrer', 200))
    on conflict (user_id) do nothing;
    if v_anon is not null then
      insert into public.events_identity (anon_id, user_id) values (v_anon, new.user_id)
      on conflict (anon_id) do nothing;
    end if;
    perform public.events_server(new.user_id, 'signup_done', jsonb_build_object('role', new.role));
  exception when others then
    null;
  end;
  return new;
end $$;

create trigger profiles_events after insert on public.profiles
  for each row execute function public.events_on_profile();

-- Аккаунт удалён — его события остаются в статистике без аккаунта.
create or replace function public.events_on_profile_udalen()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.events set user_id = null where user_id = old.user_id;
  return old;
end $$;

create trigger profiles_events_udalen after delete on public.profiles
  for each row execute function public.events_on_profile_udalen();

-- Счёт создан — checkout_start; платёж проведён — payment_success.
-- Оплату записывает база по уведомлению Robokassa, а не страница
-- «Оплата прошла»: закрытая вкладка её не теряет.
create or replace function public.events_on_platezh()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_props jsonb := jsonb_build_object('inv', new.id, 'tarif', new.tarif, 'srok', new.srok, 'summa', new.summa);
begin
  if tg_op = 'INSERT' then
    perform public.events_server(new.user_id, 'checkout_start', v_props);
  elsif new.status = 'oplachen' and old.status is distinct from 'oplachen' then
    perform public.events_server(new.user_id, 'payment_success', v_props);
  end if;
  return new;
end $$;

create trigger platezhi_events after insert or update of status on public.platezhi
  for each row execute function public.events_on_platezh();

-- ДЗ выдано: новая система (публикация) и прежняя (создание).
create or replace function public.events_on_homework2()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    perform public.events_server(new.tutor_id, 'homework_assigned',
      jsonb_build_object('individual', new.individual, 'kontrol', new.kontrol));
  end if;
  return new;
end $$;

create trigger homework2_events_voronka after insert or update of status on public.homework2
  for each row execute function public.events_on_homework2();

create or replace function public.events_on_homework()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.events_server(new.tutor_id, 'homework_assigned', jsonb_build_object('staroe', true));
  return new;
end $$;

create trigger homework_events_voronka after insert on public.homework
  for each row execute function public.events_on_homework();

/* ── Отчёт для /admin/funnel ───────────────────────────────────── */

-- Воронка за период (даты по Москве, обе включительно). «Люди» —
-- разные посетители: аккаунт, а до входа — anon_id (связанный с
-- аккаунтом считается этим аккаунтом). События администратора не
-- считаются.
create or replace function public.admin_voronka(p_s date, p_po date)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_s timestamptz := (p_s::timestamp at time zone 'Europe/Moscow');
  v_po timestamptz := ((p_po + 1)::timestamp at time zone 'Europe/Moscow');
  v jsonb;
begin
  if not public.is_admin() then
    raise exception 'tolko_admin' using errcode = 'insufficient_privilege';
  end if;
  if p_s is null or p_po is null or p_po < p_s or p_po - p_s > 400 then
    raise exception 'period_ne_tot' using errcode = 'check_violation';
  end if;

  with e as (
    select ev.event, ev.props, coalesce(ev.utm_source, '') as utm_source,
           coalesce(ev.user_id, i.user_id) as uid,
           coalesce(coalesce(ev.user_id, i.user_id)::text, ev.anon_id) as kto
      from public.events ev
      left join public.events_identity i on i.anon_id = ev.anon_id
     where ev.ts >= v_s and ev.ts < v_po
  ), f as (
    select * from e
     where kto is not null
       and (uid is null or uid not in (select user_id from public.profiles where role = 'admin'))
  ), shagi as (
    select event, count(*) as sobytiy, count(distinct kto) as lyudi from f group by event
  ), utm as (
    select utm_source, event, count(distinct kto) as lyudi from f group by utm_source, event
  ), utm2 as (
    select utm_source, jsonb_object_agg(event, lyudi) as shagi,
           coalesce(max(lyudi) filter (where event = 'page_view'), 0) as vizity
      from utm group by utm_source
  ), nomera as (
    select props ->> 'nomer' as nomer,
           count(distinct kto) filter (where event = 'generator_open') as otkryli,
           count(distinct kto) filter (where event = 'generation_trial_used') as probnaya,
           count(*) filter (where event = 'paywall_shown') as pokazov,
           count(distinct kto) filter (where event = 'paywall_shown') as lyudi
      from f
     where event in ('generator_open', 'generation_trial_used', 'paywall_shown') and props ? 'nomer'
     group by 1
  ), dengi as (
    select count(*) as oplat, coalesce(sum((props ->> 'summa')::numeric), 0) as summa
      from f where event = 'payment_success'
  ), dengi_utm as (
    select utm_source, count(*) as oplat, sum((props ->> 'summa')::numeric) as summa
      from f where event = 'payment_success' group by utm_source
  )
  select jsonb_build_object(
    's', p_s, 'po', p_po,
    'shagi', coalesce((select jsonb_object_agg(event, jsonb_build_object('lyudi', lyudi, 'sobytiy', sobytiy))
                         from shagi), '{}'::jsonb),
    'utm', coalesce((select jsonb_agg(jsonb_build_object(
                         'utm_source', u.utm_source, 'shagi', u.shagi,
                         'oplat', coalesce(d.oplat, 0), 'summa', coalesce(d.summa, 0))
                       order by u.vizity desc, u.utm_source)
                       from utm2 u left join dengi_utm d using (utm_source)), '[]'::jsonb),
    'nomera', coalesce((select jsonb_agg(jsonb_build_object(
                         'nomer', nomer, 'otkryli', otkryli, 'probnaya', probnaya,
                         'pokazov', pokazov, 'lyudi', lyudi)
                       order by pokazov desc, otkryli desc, nomer)
                       from nomera), '[]'::jsonb),
    'oplat', (select oplat from dengi),
    'summa', (select summa from dengi)
  ) into v;
  return v;
end $$;

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function public.events_str(text, int), public.events_ip(),
  public.events_s_sayta(text), public.events_server(uuid, text, jsonb),
  public.events_on_profile(), public.events_on_profile_udalen(), public.events_on_platezh(), public.events_on_homework2(),
  public.events_on_homework() from public, anon, authenticated;
revoke execute on function public.track(text, text, jsonb, jsonb, text, text, text) from public;
grant execute on function public.track(text, text, jsonb, jsonb, text, text, text) to anon, authenticated;
revoke execute on function public.admin_voronka(date, date) from public, anon;
grant execute on function public.admin_voronka(date, date) to authenticated;
