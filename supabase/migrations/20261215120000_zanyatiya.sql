-- Напоминание позаниматься (docs/kabinet-uvedomleniya.md): ученику,
-- который занимался, но 2 дня не решал задач, — раз в день, вечером
-- (17:00 в его поясе), с планом на сегодня и одной мотивирующей фразой.
-- Тексты — на сайте (lib/uvedomleniya/model.ts) и в рассыльщике
-- (infra/lite/notifier/pisma.mjs); здесь только данные плана.
--
-- План — из журнала задач (zhurnal_zadachi), не больше двух пунктов:
--   • oshibki — раздел, где за 2 недели больше всего ошибок в ДЗ;
--   • davno — раздел, который решался, но не открывался 3 недели.
-- Нет ни того ни другого — напоминание без плана («пять минут сегодня»).
-- Номер раздела — номер хранения (task_no); номер ЕГЭ показывают сайт и
-- рассыльщик.
--
-- Каналы — как у остальных событий: колокольчик всегда, письмо и push —
-- по флагу каналов и настройкам ученика; тихие часы уважаются.
-- Ученикам младше 14 лет (по году рождения из согласия родителя, если он
-- есть) письмо не ставится — только колокольчик и push.
-- Выключить — в настройках уведомлений («Пора позаниматься») или ссылкой
-- «Отписаться» в письме.

/* ── Событие ───────────────────────────────────────────────────── */

do $$
declare
  c text;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'public.notifications'::regclass and contype = 'c'
       and pg_get_constraintdef(oid) like '%event%'
  loop
    execute format('alter table public.notifications drop constraint %I', c);
  end loop;
end $$;
alter table public.notifications add constraint notifications_event_check
  check (event in ('dz_novoe', 'dz_izmeneno', 'dz_vozvrat', 'dz_kommentariy', 'dz_sdano',
                   'dz_napominanie', 'dz_srok', 'dz_ne_sdali', 'zanyatiya'));

create or replace function public.notify_sobytiya(p_role text)
returns text[]
language sql immutable set search_path = ''
as $$
  select case p_role
    when 'tutor' then array['dz_sdano', 'dz_ne_sdali']
    when 'student' then array['dz_novoe', 'dz_izmeneno', 'dz_vozvrat', 'dz_kommentariy', 'dz_napominanie', 'dz_srok',
                              'zanyatiya']
    else array[]::text[] end
$$;

/* ── План на сегодня ───────────────────────────────────────────── */

create or replace function public.zanyatiya_plan(p_user uuid, p_now timestamptz)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(x.punkt order by x.poryadok), '[]'::jsonb)
    from (
      (select 1 as poryadok,
              jsonb_build_object('n', z.task_no, 'k', least(3, greatest(2, count(*)))::int, 'why', 'oshibki',
                                 'kogda', (max(z.started_at) at time zone 'Europe/Moscow')::date) as punkt
         from public.zhurnal_zadachi z
        where z.user_id = p_user and z.place = 'dz' and z.outcome in ('wrong', 'revealed')
          and z.started_at > p_now - interval '14 days'
        group by z.task_no
        order by count(*) desc, max(z.started_at) desc
        limit 1)
      union all
      (select 2,
              jsonb_build_object('n', z.task_no, 'k', 2, 'why', 'davno',
                                 'nedel', floor(extract(epoch from p_now - max(z.started_at)) / 604800)::int)
         from public.zhurnal_zadachi z
        where z.user_id = p_user
        group by z.task_no
       having max(z.started_at) < p_now - interval '21 days'
        order by max(z.started_at)
        limit 1)
    ) x
$$;

/* ── Напоминания: раз в день, в 17 часов по поясу ученика ─────── */

create or replace function public.notify_zanyatiya(p_now timestamptz default now())
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  t record;
  v_local timestamp;
  v_plan jsonb;
  v_key text;
  v_n int := 0;
begin
  if not public.notify_vkl() then
    return 0;
  end if;
  for t in
    select p.user_id, coalesce(np.tz, 'Europe/Moscow') as tz, max(z.started_at) as posl
      from public.profiles p
      join public.zhurnal_zadachi z on z.user_id = p.user_id
      left join public.notify_prefs np on np.user_id = p.user_id
     where p.role = 'student'
     group by p.user_id, np.tz
    having max(z.started_at) between p_now - interval '60 days' and p_now - interval '2 days'
  loop
    v_local := p_now at time zone t.tz;
    continue when extract(hour from v_local) < 17;
    v_key := 'zan:' || t.user_id || ':' || v_local::date;
    continue when exists (select 1 from public.notifications where dedupe_key = v_key);
    v_plan := public.zanyatiya_plan(t.user_id, p_now);
    if public.notify_sozdat(t.user_id, 'zanyatiya', null,
         jsonb_build_object('plan', v_plan,
                            'dney', floor(extract(epoch from p_now - t.posl) / 86400)::int,
                            -- Номер мотивирующей фразы: свой на каждый день.
                            'motiv', (extract(doy from v_local)::int % 4)),
         v_key, p_now) then
      v_n := v_n + 1;
      -- Младше 14 (по согласию родителя) — без писем.
      delete from public.notify_outbox o
       where o.dedupe_key = v_key || ':pochta'
         and exists (select 1 from public.parent_consents c
                      where c.user_id = t.user_id
                        and extract(year from v_local)::int - c.birth_year < 14);
    end if;
  end loop;
  return v_n;
end $$;

create or replace function public.notify_tick_pochta(p_now timestamptz default now())
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v jsonb := public.notify_tick(p_now);
begin
  if v ? 'off' then
    return v;
  end if;
  return v || jsonb_build_object('svodki', public.notify_svodki(p_now),
                                 'zanyatiya', public.notify_zanyatiya(p_now));
end $$;

revoke all on function public.zanyatiya_plan(uuid, timestamptz), public.notify_zanyatiya(timestamptz)
  from public, anon, authenticated;
grant execute on function public.notify_zanyatiya(timestamptz) to service_role;
