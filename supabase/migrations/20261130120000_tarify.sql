-- Тарифы и доступ (docs/tarify-oplata.md).
--
-- Доступ — строка tarify_dostup: тариф, начало и конец. Строки пишут
-- только функции базы: пробный доступ, оплата (oplata_provesti — только
-- сервер, по уведомлению Robokassa) и выдача администратором.
-- Закончился срок — доступ закрыт сразу (решение владельца 29.11.2026).
-- Ученик, которого ведёт учитель с действующим тарифом «Учитель»,
-- получает доступ за счёт учителя — первые 30 учеников учителя (KLASS_MAKS).
--
-- Цены — tarif_tsena, те же, что в app/src/lib/tarify/config.ts
-- (сверяет scripts/check-tarify-tseny.mjs). Цену платежа считает база,
-- а не браузер.

/* ── Цены ──────────────────────────────────────────────────────── */

-- Конец срока «До ЕГЭ»: 30 июня 2027 включительно, по Москве.
create or replace function public.tarif_do_ege()
returns timestamptz language sql immutable
as $$ select timestamptz '2027-07-01 00:00:00+03' $$;

-- Цена, ₽: тариф (uchenik, repetitor), срок (d30, ege), дата покупки по
-- Москве. null — срок не продаётся.
create or replace function public.tarif_tsena(p_tarif text, p_srok text, p_data date)
returns numeric language sql immutable
as $$
  select case
    when p_srok = 'd30' then case p_tarif when 'uchenik' then 390 when 'repetitor' then 890 end
    when p_srok <> 'ege' or p_data >= date '2027-06-01' then null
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

create or replace function public.segodnya_msk()
returns date language sql stable
as $$ select (now() at time zone 'Europe/Moscow')::date $$;

/* ── Доступ ────────────────────────────────────────────────────── */

create table public.tarify_dostup (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  tarif text not null check (tarif in ('probnyy', 'uchenik', 'repetitor')),
  nachalo timestamptz not null default now(),
  konets timestamptz not null,
  istochnik text not null check (istochnik in ('probnyy', 'oplata', 'admin')),
  platezh_id bigint,
  created_at timestamptz not null default now(),
  check (konets > nachalo)
);
create index tarify_dostup_user_idx on public.tarify_dostup (user_id, konets desc);
-- Пробный доступ — один раз на аккаунт.
create unique index tarify_dostup_probnyy on public.tarify_dostup (user_id) where istochnik = 'probnyy';
comment on table public.tarify_dostup is 'Сроки доступа по тарифам. Пишут только функции базы.';

alter table public.tarify_dostup enable row level security;
create policy tarify_dostup_svoi on public.tarify_dostup for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
revoke all on public.tarify_dostup from anon, authenticated;
grant select on public.tarify_dostup to authenticated;

-- Свой действующий доступ человека: тариф и конец; платный важнее
-- пробного, учитель важнее ученика, при равенстве — позже кончается.
create or replace function public.dostup_svoy(p_user uuid, p_na timestamptz default now())
returns public.tarify_dostup
language sql stable security definer set search_path = ''
as $$
  select d.* from public.tarify_dostup d
   where d.user_id = p_user and d.nachalo <= p_na and d.konets > p_na
   order by case d.tarif when 'repetitor' then 0 when 'uchenik' then 1 else 2 end, d.konets desc
   limit 1
$$;

-- Доступ человека: свой или от учителя с тарифом «Учитель».
--   {"est": false, "probnyy_mozhno": true}
--   {"est": true, "tarif": "uchenik", "do": "…", "cherez": "sam"}
--   {"est": true, "tarif": "repetitor", "do": "…", "cherez": "uchitel", "uchitel": "Имя"}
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
  v_probnyy := not exists (select 1 from public.tarify_dostup where user_id = p_user and istochnik = 'probnyy');
  -- Учитель с действующим тарифом «Учитель» (не пробным), который ведёт
  -- этого ученика; из нескольких — чей срок дольше.
  select ts.tutor_id, p.display_name, d.konets into v_uch
    from public.tutor_students ts
    join public.profiles p on p.user_id = ts.tutor_id
    cross join lateral public.dostup_svoy(ts.tutor_id) d
   where ts.user_id = p_user and ts.ended_at is null and d.tarif = 'repetitor'
     -- Тариф учителя открывает доступ первым 30 его ученикам (по дате связи).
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

create or replace function public.moy_dostup()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    return jsonb_build_object('est', false, 'probnyy_mozhno', false);
  end if;
  return public.dostup_info(auth.uid()) || jsonb_build_object('admin', public.is_admin());
end $$;

-- Есть ли у человека действующий доступ (для проверок в других функциях).
create or replace function public.est_dostup(p_user uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$ select (public.dostup_info(p_user) ->> 'est')::boolean $$;

-- Пробный доступ: 7 дней, один раз на аккаунт.
create or replace function public.probnyy_nachat()
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = 'insufficient_privilege';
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

-- Тариф по роли: ученик покупает «Ученик», учитель — «Учитель».
create or replace function public.tarif_roli(p_user uuid)
returns text
language sql stable security definer set search_path = ''
as $$
  select case role when 'student' then 'uchenik' when 'tutor' then 'repetitor' end
    from public.profiles where user_id = p_user
$$;

-- Новый срок тарифа: с конца уже купленного того же тарифа (продление)
-- или с сейчас. «До ЕГЭ» — до 30 июня 2027.
create or replace function public.dostup_dobavit(p_user uuid, p_tarif text, p_srok text,
                                                 p_istochnik text, p_platezh bigint default null)
returns public.tarify_dostup
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_s timestamptz;
  v_k timestamptz;
  v_row public.tarify_dostup;
begin
  select greatest(now(), coalesce(max(konets), now())) into v_s
    from public.tarify_dostup
   where user_id = p_user and tarif = p_tarif and konets > now();
  if p_srok = 'd30' then
    v_k := v_s + interval '30 days';
  elsif p_srok = 'ege' then
    v_k := greatest(public.tarif_do_ege(), v_s + interval '1 day');
  else
    raise exception 'srok_neizvesten' using errcode = 'check_violation';
  end if;
  insert into public.tarify_dostup (user_id, tarif, nachalo, konets, istochnik, platezh_id)
  values (p_user, p_tarif, v_s, v_k, p_istochnik, p_platezh)
  returning * into v_row;
  return v_row;
end $$;

-- Администратор выдаёт доступ по почте аккаунта: перевод вручную,
-- подарок, проверка. Тариф — по роли аккаунта.
create or replace function public.admin_vydat_dostup(p_email text, p_srok text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user uuid;
  v_tarif text;
begin
  if not public.is_admin() then
    raise exception 'tolko_admin' using errcode = 'insufficient_privilege';
  end if;
  select id into v_user from auth.users where lower(email) = lower(trim(p_email));
  if v_user is null then
    raise exception 'net_akkaunta' using errcode = 'no_data_found';
  end if;
  v_tarif := public.tarif_roli(v_user);
  if v_tarif is null then
    raise exception 'net_tarifa_dlya_roli' using errcode = 'check_violation';
  end if;
  perform public.dostup_dobavit(v_user, v_tarif, p_srok, 'admin');
  return public.dostup_info(v_user);
end $$;

/* ── Платежи ───────────────────────────────────────────────────── */

-- Номер платежа (InvId Robokassa) — id.
create table public.platezhi (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  tarif text not null check (tarif in ('uchenik', 'repetitor')),
  srok text not null check (srok in ('d30', 'ege')),
  summa numeric(10, 2) not null check (summa > 0),
  status text not null default 'sozdan' check (status in ('sozdan', 'oplachen')),
  created_at timestamptz not null default now(),
  oplachen_at timestamptz,
  dostup_id bigint references public.tarify_dostup (id)
);
create index platezhi_user_idx on public.platezhi (user_id, created_at desc);
comment on table public.platezhi is 'Платежи Robokassa: id — InvId. Пишут только функции базы.';

alter table public.platezhi enable row level security;
create policy platezhi_svoi on public.platezhi for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
revoke all on public.platezhi from anon, authenticated;
grant select on public.platezhi to authenticated;

-- Новый платёж: тариф по роли, цена на сегодня. Вызывает сервер оплаты
-- от имени вошедшего человека (его токен), подписывает и ведёт в Robokassa.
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

-- Robokassa сообщила об оплате (подпись уже проверил сервер оплаты).
-- Повтор того же уведомления ничего не меняет. Сумма должна совпасть.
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
  return jsonb_build_object('ok', true, 'povtor', false);
end $$;

-- Статус своего платежа — для страницы «Оплата прошла».
create or replace function public.moy_platezh(p_inv bigint)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('status', status, 'tarif', tarif, 'srok', srok, 'summa', summa)
    from public.platezhi where id = p_inv and user_id = auth.uid()
$$;

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function public.tarif_do_ege(), public.segodnya_msk(),
  public.tarif_tsena(text, text, date) from public, anon;
revoke execute on function public.dostup_svoy(uuid, timestamptz), public.dostup_info(uuid),
  public.est_dostup(uuid), public.tarif_roli(uuid),
  public.dostup_dobavit(uuid, text, text, text, bigint),
  public.oplata_provesti(bigint, numeric) from public, anon, authenticated;
revoke execute on function public.moy_dostup(), public.probnyy_nachat(), public.admin_vydat_dostup(text, text),
  public.oplata_sozdat(text), public.moy_platezh(bigint) from public, anon;
grant execute on function public.moy_dostup(), public.probnyy_nachat(), public.admin_vydat_dostup(text, text),
  public.oplata_sozdat(text), public.moy_platezh(bigint) to authenticated;
grant execute on function public.oplata_provesti(bigint, numeric), public.dostup_info(uuid) to service_role;
