-- Воронка, этап 1 (docs/voronka-analitika.md): шаги воронки как в ТЗ.
--
-- 1. Сайт присылает ещё два события:
--    generation_done — генератор собрал лист (любой, не только пробный);
--    task_solved     — задача решена верно (тренажёр, опорные, карточки).
-- 2. «Первый результат» — человек впервые за всё время собрал лист или
--    решил задачу. Считается в отчёте по самому раннему из двух событий.
-- 3. Продление: оплата у аккаунта, который уже платил. payment_success
--    получает prodlenie = true, и пишется отдельное событие renewal.

/* ── События с сайта ───────────────────────────────────────────── */

create or replace function public.events_s_sayta(p_event text)
returns boolean language sql immutable
as $$
  select p_event in ('page_view', 'pricing_view', 'lead_magnet_open', 'signup_start', 'login',
                     'generator_open', 'generation_trial_used', 'generation_done', 'task_solved',
                     'paywall_shown', 'payment_fail')
$$;

/* ── Оплата и продление ────────────────────────────────────────── */

create or replace function public.events_on_platezh()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_props jsonb := jsonb_build_object('inv', new.id, 'tarif', new.tarif, 'srok', new.srok, 'summa', new.summa);
  v_bylo boolean;
begin
  if tg_op = 'INSERT' then
    perform public.events_server(new.user_id, 'checkout_start', v_props);
  elsif new.status = 'oplachen' and old.status is distinct from 'oplachen' then
    v_bylo := exists (select 1 from public.platezhi p
                       where p.user_id = new.user_id and p.id <> new.id and p.status = 'oplachen');
    perform public.events_server(new.user_id, 'payment_success', v_props || jsonb_build_object('prodlenie', v_bylo));
    if v_bylo then
      perform public.events_server(new.user_id, 'renewal', v_props);
    end if;
  end if;
  return new;
end $$;

/* ── Отчёт для /admin/funnel ───────────────────────────────────── */

-- Как в 20261202120000_events.sql, плюс шаг pervyy_rezultat: люди, у
-- которых самое раннее generation_done или task_solved за всё время
-- попало в период. Источник шага — метка этого события.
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

  with admins as (
    select user_id from public.profiles where role = 'admin'
  ), e as (
    select ev.event, ev.props, coalesce(ev.utm_source, '') as utm_source,
           coalesce(ev.user_id, i.user_id) as uid,
           coalesce(coalesce(ev.user_id, i.user_id)::text, ev.anon_id) as kto
      from public.events ev
      left join public.events_identity i on i.anon_id = ev.anon_id
     where ev.ts >= v_s and ev.ts < v_po
  ), f as (
    select * from e
     where kto is not null
       and (uid is null or uid not in (select user_id from admins))
  ), rez as (
    select coalesce(coalesce(ev.user_id, i.user_id)::text, ev.anon_id) as kto,
           coalesce(ev.user_id, i.user_id) as uid,
           coalesce(ev.utm_source, '') as utm_source, ev.ts
      from public.events ev
      left join public.events_identity i on i.anon_id = ev.anon_id
     where ev.event in ('generation_done', 'task_solved') and ev.ts < v_po
  ), pervye as (
    select distinct on (kto) kto, utm_source, ts from rez
     where kto is not null
       and (uid is null or uid not in (select user_id from admins))
     order by kto, ts
  ), pervye_v as (
    select * from pervye where ts >= v_s
  ), shagi as (
    select event, count(*) as sobytiy, count(distinct kto) as lyudi from f group by event
    union all
    select 'pervyy_rezultat', count(*), count(*) from pervye_v having count(*) > 0
  ), utm as (
    select utm_source, event, count(distinct kto) as lyudi from f group by utm_source, event
    union all
    select utm_source, 'pervyy_rezultat', count(*) from pervye_v group by utm_source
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
    select count(*) as oplat, coalesce(sum((props ->> 'summa')::numeric), 0) as summa,
           count(*) filter (where (props ->> 'prodlenie')::boolean) as prodleniy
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
    'summa', (select summa from dengi),
    'prodleniy', (select prodleniy from dengi)
  ) into v;
  return v;
end $$;

create index if not exists events_rezultat_idx on public.events (ts)
  where event in ('generation_done', 'task_solved');

revoke execute on function public.events_s_sayta(text), public.events_on_platezh() from public, anon, authenticated;
revoke execute on function public.admin_voronka(date, date) from public, anon;
grant execute on function public.admin_voronka(date, date) to authenticated;
