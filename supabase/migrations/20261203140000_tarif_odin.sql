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

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function public.flag(text), public.tarif_tsena(text, text, date)
  from public, anon, authenticated;
revoke execute on function public.admin_flag(text, boolean) from public, anon;
grant execute on function public.admin_flag(text, boolean) to authenticated;
