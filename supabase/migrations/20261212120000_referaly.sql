-- Этап 6 воронки: рекомендации (docs/referaly.md).
--
-- У каждого ученика и учителя — личная ссылка budetege.ru/druzyam/?k=<код>.
-- Кто зарегистрировался по ней (код приходит из формы регистрации в
-- raw_user_meta_data.istochnik.ref), тот приглашённый. Когда приглашённый
-- впервые оплачивает тариф, оба получают бонусный срок доступа —
-- referal_bonus_dney() дней своего тарифа (по роли), строкой tarify_dostup
-- с istochnik = 'referal'. Пригласивший — не больше referal_limit()
-- бонусов за всё время; приглашённый получает бонус всегда.
-- Пригласившему уходит письмо «друг оплатил — вам +N дней».
--
-- Защита от приглашения самого себя: ссылка из того же браузера, к
-- которому привязан аккаунт пригласившего (events_identity), не считается.
-- Бонус не срывает оплату: ошибка в нём только пишется в журнал базы.

/* ── Таблицы ───────────────────────────────────────────────────── */

alter table public.tarify_dostup drop constraint tarify_dostup_istochnik_check;
alter table public.tarify_dostup add constraint tarify_dostup_istochnik_check
  check (istochnik in ('probnyy', 'oplata', 'admin', 'shkola', 'referal'));

create or replace function public.referal_bonus_dney()
returns int language sql immutable as $$ select 14 $$;

create or replace function public.referal_limit()
returns int language sql immutable as $$ select 10 $$;

-- Код ссылки: 8 знаков без похожих (0/o, 1/l/i).
create or replace function public.referal_novyy_kod()
returns text
language sql volatile
as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random() * 31)::int, 1), '')
    from generate_series(1, 8)
$$;

create table public.referaly_kody (
  user_id uuid primary key references auth.users (id) on delete cascade,
  kod text not null unique check (kod ~ '^[a-z2-9]{8}$'),
  created_at timestamptz not null default now()
);
comment on table public.referaly_kody is 'Личные ссылки-приглашения. Пишут только функции базы.';

create table public.referaly (
  priglashennyy uuid primary key references auth.users (id) on delete cascade,
  priglasil uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- Первая оплата приглашённого: когда, какой платёж, сколько дней кому.
  bonus_at timestamptz,
  platezh_id bigint references public.platezhi (id) on delete set null,
  dney_priglashennomu int,
  dney_priglasivshemu int,
  -- Письмо пригласившему.
  pismo_nuzhno_s timestamptz,
  pismo_at timestamptz,
  check (priglashennyy <> priglasil)
);
create index referaly_priglasil_idx on public.referaly (priglasil, created_at desc);
create index referaly_pismo_idx on public.referaly (pismo_nuzhno_s) where pismo_nuzhno_s is not null;
comment on table public.referaly is 'Кто кого пригласил и бонус после первой оплаты. Пишут только функции базы.';

alter table public.referaly_kody enable row level security;
alter table public.referaly enable row level security;
revoke all on public.referaly_kody, public.referaly from anon, authenticated;

/* ── Своя ссылка и итоги ───────────────────────────────────────── */

-- Кабинет: своя ссылка (код создаётся при первом обращении) и итоги.
--   {"kod": "…", "dney": 14, "limit": 10, "priglasheno": 3, "oplatili": 1,
--    "bonusov": 1, "dney_polucheno": 14,
--    "menya_priglasili": true, "moy_bonus": false}
-- Ученику и учителю; администратору и без входа — null.
create or replace function public.moya_ssylka()
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_kod text;
  v_ya public.referaly;
begin
  if auth.uid() is null or coalesce(public.my_role()::text, '') not in ('student', 'tutor') then
    return null;
  end if;
  select kod into v_kod from public.referaly_kody where user_id = auth.uid();
  while v_kod is null loop
    begin
      insert into public.referaly_kody (user_id, kod) values (auth.uid(), public.referal_novyy_kod())
      returning kod into v_kod;
    exception when unique_violation then
      -- Код уже занят — другой; или строку только что вставил параллельный вызов.
      select kod into v_kod from public.referaly_kody where user_id = auth.uid();
    end;
  end loop;
  select * into v_ya from public.referaly where priglashennyy = auth.uid();
  return jsonb_build_object(
    'kod', v_kod,
    'dney', public.referal_bonus_dney(),
    'limit', public.referal_limit(),
    'priglasheno', (select count(*) from public.referaly where priglasil = auth.uid()),
    'oplatili', (select count(*) from public.referaly where priglasil = auth.uid() and bonus_at is not null),
    'bonusov', (select count(*) from public.referaly
                 where priglasil = auth.uid() and coalesce(dney_priglasivshemu, 0) > 0),
    'dney_polucheno', (select coalesce(sum(dney_priglasivshemu), 0) from public.referaly
                        where priglasil = auth.uid()),
    'menya_priglasili', v_ya.priglashennyy is not null,
    'moy_bonus', v_ya.bonus_at is not null);
end $$;

/* ── Регистрация по ссылке ─────────────────────────────────────── */

create or replace function public.referal_on_profile()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v jsonb;
  v_kod text;
  v_anon text;
  v_kto uuid;
begin
  begin
    if new.role not in ('student', 'tutor') then return new; end if;
    select coalesce(u.raw_user_meta_data -> 'istochnik', '{}'::jsonb) into v
      from auth.users u where u.id = new.user_id;
    if v is null or jsonb_typeof(v) <> 'object' then return new; end if;
    v_kod := lower(coalesce(v ->> 'ref', ''));
    if v_kod !~ '^[a-z2-9]{8}$' then return new; end if;
    select k.user_id into v_kto
      from public.referaly_kody k join public.profiles p on p.user_id = k.user_id
     where k.kod = v_kod and p.role in ('student', 'tutor');
    if v_kto is null or v_kto = new.user_id then return new; end if;
    -- Тот же браузер, что у пригласившего, — это он сам.
    v_anon := v ->> 'anon_id';
    if v_anon is not null
       and exists (select 1 from public.events_identity where anon_id = v_anon and user_id = v_kto) then
      return new;
    end if;
    insert into public.referaly (priglashennyy, priglasil) values (new.user_id, v_kto)
    on conflict (priglashennyy) do nothing;
    perform public.events_server(new.user_id, 'referral_signup', jsonb_build_object('role', new.role));
  exception when others then
    -- Приглашение не должно срывать регистрацию.
    raise warning 'referal_on_profile: %', sqlerrm;
  end;
  return new;
end $$;

create trigger profiles_referal after insert on public.profiles
  for each row execute function public.referal_on_profile();

/* ── Бонус после первой оплаты ─────────────────────────────────── */

-- Бонусный срок тарифа: с конца действующего того же тарифа или с сейчас.
create or replace function public.referal_dostup(p_user uuid, p_tarif text, p_dney int)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_s timestamptz;
begin
  select greatest(now(), coalesce(max(konets), now())) into v_s
    from public.tarify_dostup
   where user_id = p_user and tarif = p_tarif and konets > now();
  insert into public.tarify_dostup (user_id, tarif, nachalo, konets, istochnik)
  values (p_user, p_tarif, v_s, v_s + make_interval(days => p_dney), 'referal');
end $$;

-- Зовёт oplata_provesti после выдачи оплаченного срока.
create or replace function public.referal_bonus(p_user uuid, p_platezh bigint, p_tarif text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.referaly;
  v_dney int := public.referal_bonus_dney();
  v_tarif_kto text;
  v_kto_dney int := 0;
begin
  select * into v from public.referaly where priglashennyy = p_user for update;
  if v.priglashennyy is null or v.bonus_at is not null then return; end if;
  -- Только первая оплата: других оплаченных счетов нет.
  if exists (select 1 from public.platezhi
              where user_id = p_user and status = 'oplachen' and id <> p_platezh) then
    return;
  end if;
  perform public.referal_dostup(p_user, p_tarif, v_dney);
  v_tarif_kto := public.tarif_roli(v.priglasil);
  if v_tarif_kto is not null
     and (select count(*) from public.referaly
           where priglasil = v.priglasil and coalesce(dney_priglasivshemu, 0) > 0) < public.referal_limit() then
    perform public.referal_dostup(v.priglasil, v_tarif_kto, v_dney);
    v_kto_dney := v_dney;
  end if;
  update public.referaly
     set bonus_at = now(), platezh_id = p_platezh,
         dney_priglashennomu = v_dney, dney_priglasivshemu = v_kto_dney,
         pismo_nuzhno_s = case when v_kto_dney > 0 then now() end
   where priglashennyy = p_user;
  perform public.events_server(p_user, 'referral_bonus',
                               jsonb_build_object('priglasivshemu', v_kto_dney > 0));
end $$;

-- Проведение оплаты — как в …_promokody.sql, плюс бонус за приглашение.
create or replace function public.oplata_provesti(p_inv bigint, p_summa numeric)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.platezhi;
  v_d public.tarify_dostup;
begin
  select * into v from public.platezhi where id = p_inv for update;
  if v.id is null then
    raise exception 'net_platezha' using errcode = 'no_data_found';
  end if;
  if v.summa <> p_summa then
    raise exception 'summa_ne_ta' using errcode = 'check_violation';
  end if;
  if v.status = 'oplachen' then
    return jsonb_build_object('ok', true, 'povtor', true);
  end if;
  v_d := public.dostup_dobavit(v.user_id, v.tarif, v.srok, 'oplata', v.id);
  update public.platezhi set status = 'oplachen', oplachen_at = now(), dostup_id = v_d.id where id = v.id;
  if v.promokod is not null then
    update public.promokody set oplat = oplat + 1 where kod = v.promokod;
  end if;
  begin
    perform public.referal_bonus(v.user_id, v.id, v.tarif);
  exception when others then
    raise warning 'referal_bonus %: %', v.id, sqlerrm;
  end;
  return jsonb_build_object('ok', true, 'povtor', false);
end $$;

/* ── Письмо пригласившему ──────────────────────────────────────── */

-- Рассыльщик: бонусы, о которых пригласивший ещё не знает. Помечает сразу;
-- итог — referal_pismo_itog. Старше недели не досылаются.
create or replace function public.referaly_pisma_zabrat(p_limit int default 20)
returns table (priglashennyy uuid, email text, imya text, dney int, dostup_do timestamptz)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r record;
begin
  update public.referaly set pismo_nuzhno_s = null
   where pismo_nuzhno_s is not null and bonus_at < now() - interval '7 days';
  for r in
    select rf.priglashennyy, rf.priglasil, rf.dney_priglasivshemu, u.email, p.display_name
      from public.referaly rf
      join auth.users u on u.id = rf.priglasil
      join public.profiles p on p.user_id = rf.priglasil
     where rf.pismo_nuzhno_s is not null and rf.pismo_nuzhno_s <= now()
     order by rf.pismo_nuzhno_s
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of rf skip locked
  loop
    update public.referaly set pismo_nuzhno_s = null, pismo_at = now()
     where referaly.priglashennyy = r.priglashennyy;
    priglashennyy := r.priglashennyy;
    email := r.email;
    imya := r.display_name;
    dney := r.dney_priglasivshemu;
    dostup_do := (public.dostup_info(r.priglasil) ->> 'do')::timestamptz;
    return next;
  end loop;
end $$;

create or replace function public.referal_pismo_itog(p_priglashennyy uuid, p_povtor boolean)
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.referaly
     set pismo_nuzhno_s = case when p_povtor then now() + interval '15 minutes' end,
         pismo_at = null
   where priglashennyy = p_priglashennyy
$$;

/* ── События с сайта ───────────────────────────────────────────── */

create or replace function public.events_s_sayta(p_event text)
returns boolean language sql immutable
as $$
  select p_event in ('page_view', 'pricing_view', 'lead_magnet_open', 'lead_telegram', 'signup_start', 'login',
                     'generator_open', 'generation_trial_used', 'generation_done', 'task_solved',
                     'paywall_shown', 'payment_fail', 'school_form_open',
                     'referral_visit', 'referral_link_copy')
$$;
revoke execute on function public.events_s_sayta(text) from public, anon, authenticated;

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function
  public.referal_bonus_dney(), public.referal_limit(), public.referal_novyy_kod(),
  public.moya_ssylka(), public.referal_on_profile(),
  public.referal_dostup(uuid, text, int), public.referal_bonus(uuid, bigint, text),
  public.referaly_pisma_zabrat(int), public.referal_pismo_itog(uuid, boolean)
  from public, anon, authenticated;

grant execute on function public.moya_ssylka() to authenticated;
grant execute on function public.referaly_pisma_zabrat(int), public.referal_pismo_itog(uuid, boolean)
  to service_role;
