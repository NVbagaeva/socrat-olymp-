-- Один тариф (шаг 4 воронки, docs/tarify-oplata.md): 890 ₽ за 30 дней и
-- 3 490 ₽ «До ЕГЭ» — одна цена для ученика и учителя. Решение владельца
-- от 02.12.2026.
--
-- Прежние механизмы не удаляются, а прячутся за флагами (таблица
-- flagi), по умолчанию выключенными:
--   price_ladder — цена «До ЕГЭ» по ступеням, как в миграции тарифов;
--   trial_7_days — пробный доступ на 7 дней (probnyy_nachat).
-- Те же флаги на сайте — NEXT_PUBLIC_PRICE_LADDER и
-- NEXT_PUBLIC_TRIAL_7_DAYS (app/src/lib/tarify/config.ts, FLAGI).
-- Включают вместе: переменную сборки и admin_flag в базе.

/* ── Флаги ─────────────────────────────────────────────────────── */

create table public.flagi (
  imya text primary key check (imya ~ '^[a-z0-9_]{3,40}$'),
  vkl boolean not null default false,
  izmenen_at timestamptz not null default now()
);
comment on table public.flagi is 'Флаги механизмов, спрятанных до решения владельца. Меняет admin_flag.';
insert into public.flagi (imya) values ('price_ladder'), ('trial_7_days');

alter table public.flagi enable row level security;
revoke all on public.flagi from anon, authenticated;

create or replace function public.flag(p_imya text)
returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select vkl from public.flagi where imya = p_imya), false) $$;

-- Администратор включает и выключает флаг.
create or replace function public.admin_flag(p_imya text, p_vkl boolean)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'tolko_admin' using errcode = 'insufficient_privilege';
  end if;
  update public.flagi set vkl = p_vkl, izmenen_at = now() where imya = p_imya;
  if not found then
    raise exception 'net_flaga' using errcode = 'no_data_found';
  end if;
  return p_vkl;
end $$;

/* ── Цена ──────────────────────────────────────────────────────── */

-- Цена, ₽: тариф (uchenik, repetitor), срок (d30, ege), дата покупки по
-- Москве. null — срок не продаётся. Без флага price_ladder «До ЕГЭ» —
-- одна цена; с флагом — прежние ступени.
create or replace function public.tarif_tsena(p_tarif text, p_srok text, p_data date)
returns numeric language sql stable set search_path = ''
as $$
  select case
    when p_tarif not in ('uchenik', 'repetitor') then null
    when p_srok = 'd30' then 890
    when p_srok <> 'ege' or p_data >= date '2027-06-01' then null
    when not public.flag('price_ladder') then 3490
    when p_tarif = 'uchenik' then case
      when p_data >= date '2027-05-01' then 690
      when p_data >= date '2027-04-01' then 990
      when p_data >= date '2027-03-01' then 1290
      when p_data >= date '2027-02-01' then 1590
      else 1990 end
    when p_tarif = 'repetitor' then case
      when p_data >= date '2027-05-01' then 1590
      when p_data >= date '2027-04-01' then 2290
      when p_data >= date '2027-03-01' then 2990
      when p_data >= date '2027-02-01' then 3990
      else 4990 end
  end::numeric
$$;

/* ── Пробный доступ — только с флагом trial_7_days ─────────────── */

create or replace function public.probnyy_nachat()
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = 'insufficient_privilege';
  end if;
  if not public.flag('trial_7_days') then
    raise exception 'probnyy_vyklyuchen: пробный доступ сейчас не предоставляется' using errcode = 'check_violation';
  end if;
  if public.my_role() not in ('student', 'tutor') then
    raise exception 'probnyy_tolko_uchenik_uchitel' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.tarify_dostup where user_id = auth.uid() and istochnik = 'probnyy') then
    raise exception 'probnyy_uzhe_byl' using errcode = 'check_violation';
  end if;
  insert into public.tarify_dostup (user_id, tarif, nachalo, konets, istochnik)
  values (auth.uid(), 'probnyy', now(), now() + interval '7 days', 'probnyy');
  return public.dostup_info(auth.uid());
end $$;

-- «Можно ли начать пробный» — тоже с учётом флага. Остальное — как в
-- миграции тарифов.
create or replace function public.dostup_info(p_user uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_svoy public.tarify_dostup;
  v_uch record;
  v_probnyy boolean;
begin
  v_svoy := public.dostup_svoy(p_user);
  v_probnyy := public.flag('trial_7_days')
    and not exists (select 1 from public.tarify_dostup where user_id = p_user and istochnik = 'probnyy');
  select ts.tutor_id, p.display_name, d.konets into v_uch
    from public.tutor_students ts
    join public.profiles p on p.user_id = ts.tutor_id
    cross join lateral public.dostup_svoy(ts.tutor_id) d
   where ts.user_id = p_user and ts.ended_at is null and d.tarif = 'repetitor'
     and ts.user_id in (select t2.user_id from public.tutor_students t2
                         where t2.tutor_id = ts.tutor_id and t2.ended_at is null
                         order by t2.linked_at, t2.user_id
                         limit 30)
   order by d.konets desc
   limit 1;

  if v_svoy.id is not null and v_svoy.tarif <> 'probnyy'
     and (v_uch.tutor_id is null or v_svoy.konets >= v_uch.konets) then
    return jsonb_build_object('est', true, 'tarif', v_svoy.tarif, 'do', v_svoy.konets,
                              'cherez', 'sam', 'probnyy_mozhno', v_probnyy);
  end if;
  if v_uch.tutor_id is not null then
    return jsonb_build_object('est', true, 'tarif', 'repetitor', 'do', v_uch.konets,
                              'cherez', 'uchitel', 'uchitel', v_uch.display_name,
                              'probnyy_mozhno', v_probnyy);
  end if;
  if v_svoy.id is not null then
    return jsonb_build_object('est', true, 'tarif', 'probnyy', 'do', v_svoy.konets,
                              'cherez', 'sam', 'probnyy_mozhno', false);
  end if;
  return jsonb_build_object('est', false, 'probnyy_mozhno', v_probnyy);
end $$;

/* ── Акцепт оферты при оплате ─────────────────────────────────── */

-- Кто, когда, с какого IP и какую редакцию оферты принял, отмечая
-- галочку перед оплатой (оферта, пункт 3.2). Пишет только сервер оплаты
-- (infra/lite/notifier/oplata.mjs) сразу после создания счёта; IP — из
-- заголовка, который ставит Caddy, а не из браузера. Без внешнего ключа
-- на аккаунт и платёж: запись переживает удаление аккаунта — ею
-- закрывают спор о возврате (решение владельца от 02.12.2026).
create table public.offer_acceptances (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  email text not null,
  platezh_id bigint not null,
  tarif text not null,
  srok text not null,
  summa numeric(10, 2) not null,
  -- Дата редакции оферты, как на странице: ДД.ММ.ГГГГ.
  versiya text not null check (versiya ~ '^[0-9]{2}\.[0-9]{2}\.[0-9]{4}$'),
  accepted_at timestamptz not null default now(),
  ip inet
);
create unique index offer_acceptances_platezh on public.offer_acceptances (platezh_id);
create index offer_acceptances_user on public.offer_acceptances (user_id, accepted_at desc);
comment on table public.offer_acceptances is
  'Акцепт оферты при оплате: редакция, время, IP. Пишет только сервер оплаты; переживает удаление аккаунта.';

alter table public.offer_acceptances enable row level security;
revoke all on public.offer_acceptances from anon, authenticated;
create policy offer_acceptances_svoi on public.offer_acceptances for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
grant select on public.offer_acceptances to authenticated;

-- Сервер оплаты: счёт создан от имени человека — записать акцепт.
create or replace function public.oferta_akcept(p_inv bigint, p_versiya text, p_ip inet)
returns bigint
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.platezhi;
  v_id bigint;
begin
  select * into v from public.platezhi where id = p_inv;
  if v.id is null then
    raise exception 'net_platezha' using errcode = 'no_data_found';
  end if;
  insert into public.offer_acceptances (user_id, email, platezh_id, tarif, srok, summa, versiya, ip)
  values (v.user_id, (select email from auth.users where id = v.user_id), v.id, v.tarif, v.srok,
          v.summa, p_versiya, p_ip)
  on conflict (platezh_id) do nothing
  returning id into v_id;
  return v_id;
end $$;

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function public.flag(text), public.tarif_tsena(text, text, date)
  from public, anon, authenticated;
revoke execute on function public.oferta_akcept(bigint, text, inet) from public, anon, authenticated;
grant execute on function public.oferta_akcept(bigint, text, inet) to service_role;
revoke execute on function public.admin_flag(text, boolean) from public, anon;
grant execute on function public.admin_flag(text, boolean) to authenticated;
