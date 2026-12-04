-- Этап 4 воронки (docs/tarify-oplata.md, «Промокоды» и «Письмо-чек»).
--
-- 1. Промокоды со сроком: скидка в процентах или рублях, до даты и
--    времени, на оба срока или на один, с лимитом оплат или без.
--    Создаёт администратор (admin_promokod). Человек проверяет код на
--    странице оплаты (promokod_proverit), счёт создаётся уже по цене со
--    скидкой (oplata_sozdat с кодом). Срок кода проверяется при создании
--    счёта: счёт, выставленный до конца акции, оплачивается по своей
--    сумме и позже. Использование засчитывается при оплате.
-- 2. Письмо «Оплата получена»: доступ открывается сразу при проведении
--    платежа, письмо с суммой, сроком и номером счёта шлёт рассыльщик
--    (prohodCheki). Кассовый чек по 54-ФЗ приходит от Robokassa отдельно.

/* ── Промокоды ─────────────────────────────────────────────────── */

create table public.promokody (
  kod text primary key check (kod ~ '^[A-Z0-9_-]{3,32}$'),
  skidka_proc int check (skidka_proc between 1 and 90),
  skidka_rub int check (skidka_rub between 1 and 100000),
  sroki text[] not null default array['d30', 'ege']
    check (sroki <@ array['d30', 'ege'] and cardinality(sroki) > 0),
  deystvuet_do timestamptz not null,
  limit_oplat int check (limit_oplat > 0),
  oplat int not null default 0,
  kommentariy text,
  created_at timestamptz not null default now(),
  check ((skidka_proc is null) <> (skidka_rub is null))
);
comment on table public.promokody is
  'Промокоды: скидка до deystvuet_do. Пишут только функции базы (admin_promokod, оплата).';

alter table public.promokody enable row level security;
revoke all on public.promokody from anon, authenticated;

alter table public.platezhi
  add column promokod text references public.promokody (kod),
  add column summa_bez_skidki numeric(10, 2),
  add column chek_at timestamptz,
  add column chek_povtor_s timestamptz;
comment on column public.platezhi.chek_at is
  'Когда письмо «Оплата получена» отдано рассыльщику; null — ещё нет.';

-- Платежи до этой миграции письма не ждут.
update public.platezhi set chek_at = coalesce(oplachen_at, now()) where status = 'oplachen';

create index platezhi_chek on public.platezhi (oplachen_at)
  where status = 'oplachen' and chek_at is null;

-- Код как его вводят: без пробелов по краям, заглавными.
create or replace function public.promokod_norm(p_kod text)
returns text
language sql immutable set search_path = ''
as $$ select nullif(upper(btrim(coalesce(p_kod, ''))), '') $$;

-- Цена по коду. {ok: true, summa, skidka, kod, do} или {ok: false,
-- prichina: net | istek | limit | srok}. Без проверок, кто спрашивает.
create or replace function public.promokod_tsena(p_kod text, p_srok text, p_tsena numeric)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v public.promokody;
  v_summa numeric;
begin
  select * into v from public.promokody where kod = public.promokod_norm(p_kod);
  if v.kod is null then
    return jsonb_build_object('ok', false, 'prichina', 'net');
  end if;
  if v.deystvuet_do <= now() then
    return jsonb_build_object('ok', false, 'prichina', 'istek');
  end if;
  if v.limit_oplat is not null and v.oplat >= v.limit_oplat then
    return jsonb_build_object('ok', false, 'prichina', 'limit');
  end if;
  if not (p_srok = any (v.sroki)) then
    return jsonb_build_object('ok', false, 'prichina', 'srok');
  end if;
  v_summa := case
    when v.skidka_proc is not null then round(p_tsena * (100 - v.skidka_proc) / 100)
    else p_tsena - v.skidka_rub
  end;
  v_summa := greatest(1, v_summa);
  return jsonb_build_object('ok', true, 'kod', v.kod, 'summa', v_summa,
    'skidka', p_tsena - v_summa, 'do', v.deystvuet_do);
end $$;

-- Страница оплаты: что будет с ценой по этому коду (вошедший человек).
create or replace function public.promokod_proverit(p_kod text, p_srok text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_tarif text;
  v_tsena numeric;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = 'insufficient_privilege';
  end if;
  if length(coalesce(p_kod, '')) > 64 then
    return jsonb_build_object('ok', false, 'prichina', 'net');
  end if;
  v_tarif := public.tarif_roli(auth.uid());
  if v_tarif is null then
    raise exception 'net_tarifa_dlya_roli' using errcode = 'check_violation';
  end if;
  v_tsena := public.tarif_tsena(v_tarif, p_srok, public.segodnya_msk());
  if v_tsena is null then
    raise exception 'srok_ne_prodaetsya' using errcode = 'check_violation';
  end if;
  return public.promokod_tsena(p_kod, p_srok, v_tsena) || jsonb_build_object('bez', v_tsena);
end $$;

-- Администратор: завести или поменять код. Скидка — проценты или рубли.
create or replace function public.admin_promokod(
  p_kod text,
  p_deystvuet_do timestamptz,
  p_skidka_proc int default null,
  p_skidka_rub int default null,
  p_limit_oplat int default null,
  p_sroki text[] default array['d30', 'ege'],
  p_kommentariy text default null)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.promokody;
begin
  if not public.is_admin() then
    raise exception 'tolko_admin' using errcode = 'insufficient_privilege';
  end if;
  insert into public.promokody (kod, deystvuet_do, skidka_proc, skidka_rub, limit_oplat, sroki, kommentariy)
  values (public.promokod_norm(p_kod), p_deystvuet_do, p_skidka_proc, p_skidka_rub, p_limit_oplat,
          coalesce(p_sroki, array['d30', 'ege']), p_kommentariy)
  on conflict (kod) do update set
    deystvuet_do = excluded.deystvuet_do,
    skidka_proc = excluded.skidka_proc,
    skidka_rub = excluded.skidka_rub,
    limit_oplat = excluded.limit_oplat,
    sroki = excluded.sroki,
    kommentariy = excluded.kommentariy
  returning * into v;
  return to_jsonb(v);
end $$;

-- Администратор: все коды, свежие сверху.
create or replace function public.admin_promokody()
returns setof public.promokody
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'tolko_admin' using errcode = 'insufficient_privilege';
  end if;
  return query select * from public.promokody order by created_at desc;
end $$;

/* ── Счёт с кодом ──────────────────────────────────────────────── */

-- Прежняя функция с одним параметром уступает место новой: сервер оплаты
-- вызывает её по имени параметра, p_promokod необязателен.
drop function public.oplata_sozdat(text);

create or replace function public.oplata_sozdat(p_srok text, p_promokod text default null)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_tarif text;
  v_tsena numeric;
  v_summa numeric;
  v_kod text;
  v_p jsonb;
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
  v_tsena := public.tarif_tsena(v_tarif, p_srok, public.segodnya_msk());
  if v_tsena is null then
    raise exception 'srok_ne_prodaetsya' using errcode = 'check_violation';
  end if;
  v_summa := v_tsena;
  if public.promokod_norm(p_promokod) is not null then
    v_p := public.promokod_tsena(p_promokod, p_srok, v_tsena);
    if not (v_p ->> 'ok')::boolean then
      raise exception 'promokod_%', v_p ->> 'prichina' using errcode = 'check_violation';
    end if;
    v_kod := v_p ->> 'kod';
    v_summa := (v_p ->> 'summa')::numeric;
  end if;
  -- Не больше 20 неоплаченных счетов за сутки.
  if (select count(*) from public.platezhi
       where user_id = auth.uid() and status = 'sozdan' and created_at > now() - interval '1 day') >= 20 then
    raise exception 'slishkom_mnogo_schetov' using errcode = 'check_violation';
  end if;
  insert into public.platezhi (user_id, tarif, srok, summa, promokod, summa_bez_skidki)
  values (auth.uid(), v_tarif, p_srok, v_summa, v_kod, case when v_kod is null then null else v_tsena end)
  returning id into v_id;
  return jsonb_build_object(
    'inv', v_id, 'summa', v_summa, 'tarif', v_tarif, 'srok', p_srok, 'promokod', v_kod,
    'bez', v_tsena, 'email', (select email from auth.users where id = auth.uid()));
end $$;

-- Проведение — как прежде, плюс оплата по коду засчитывается коду.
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
  return jsonb_build_object('ok', true, 'povtor', false);
end $$;

-- Своя оплата для страницы «Оплата прошла» — теперь и со скидкой.
create or replace function public.moy_platezh(p_inv bigint)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('status', status, 'tarif', tarif, 'srok', srok, 'summa', summa,
                            'promokod', promokod, 'bez', summa_bez_skidki)
    from public.platezhi where id = p_inv and user_id = auth.uid()
$$;

/* ── Письмо «Оплата получена» ──────────────────────────────────── */

-- Рассыльщик: оплаченные за двое суток счета без письма. Помечает сразу.
create or replace function public.oplata_cheki_zabrat(p_limit int default 20)
returns table (inv bigint, user_id uuid, email text, tarif text, srok text, summa numeric,
               bez numeric, promokod text, oplachen_at timestamptz, konets timestamptz)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r record;
begin
  for r in
    select p.id, p.user_id, p.tarif, p.srok, p.summa, p.summa_bez_skidki, p.promokod,
           p.oplachen_at, u.email, d.konets
      from public.platezhi p
      join auth.users u on u.id = p.user_id
      left join public.tarify_dostup d on d.id = p.dostup_id
     where p.status = 'oplachen'
       and p.chek_at is null
       and p.oplachen_at > now() - interval '2 days'
       and (p.chek_povtor_s is null or p.chek_povtor_s <= now())
     order by p.oplachen_at
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of p skip locked
  loop
    update public.platezhi set chek_at = now() where id = r.id;
    inv := r.id;
    user_id := r.user_id;
    email := r.email;
    tarif := r.tarif;
    srok := r.srok;
    summa := r.summa;
    bez := r.summa_bez_skidki;
    promokod := r.promokod;
    oplachen_at := r.oplachen_at;
    konets := r.konets;
    return next;
  end loop;
end $$;

-- Итог отправки: временный сбой почты — повтор через 15 минут.
create or replace function public.oplata_chek_itog(p_inv bigint, p_povtor boolean)
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.platezhi
     set chek_at = null,
         chek_povtor_s = now() + interval '15 minutes'
   where id = p_inv and p_povtor and status = 'oplachen'
$$;

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function public.promokod_norm(text), public.promokod_tsena(text, text, numeric),
  public.oplata_cheki_zabrat(int), public.oplata_chek_itog(bigint, boolean)
  from public, anon, authenticated;
revoke execute on function public.promokod_proverit(text, text), public.admin_promokod(text, timestamptz, int, int, int, text[], text),
  public.admin_promokody(), public.oplata_sozdat(text, text) from public, anon;
grant execute on function public.promokod_proverit(text, text), public.admin_promokod(text, timestamptz, int, int, int, text[], text),
  public.admin_promokody(), public.oplata_sozdat(text, text) to authenticated;
grant execute on function public.oplata_cheki_zabrat(int), public.oplata_chek_itog(bigint, boolean)
  to service_role;
