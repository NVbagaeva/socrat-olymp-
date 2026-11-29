-- Карточка ученика (кабинет v2, docs/kabinet-zhurnal.md): посещения и
-- разбивка по местам решения. Права — как у остальных экранов ученика:
-- свой ученик (uchitel_dostup), записи не раньше дня связи.
--
-- Посещение — подряд идущие задачи без перерыва больше 30 минут между
-- концом одной (начало + общее время) и началом следующей. Последние 100.
-- По местам — тренажёр по типам, опорные по блокам, карточки, ДЗ и
-- варианты по разделам: сколько закрыто, верно, время, когда последний раз.

create or replace function public.uchitel_uchenik_mesta(p_student uuid, p_from date, p_to date,
                                                        p_task_no int default null)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_min date := public.uchitel_dostup(p_student);
begin
  if p_to < p_from or p_to - p_from > 400 then
    raise exception 'bad_period' using errcode = 'invalid_parameter_value';
  end if;
  return (
    with z as (
      select z.*, z.started_at + make_interval(secs => z.total_ms / 1000.0) as konets,
             z.outcome in ('right', 'hinted', 'wrong', 'revealed') as zakryta
        from public.zhurnal_zadachi z
       where z.user_id = p_student
         and (z.started_at at time zone 'Europe/Moscow')::date between greatest(p_from, v_min) and p_to
         and (p_task_no is null or z.task_no = p_task_no)
    ), s as (
      select z.*,
             case when z.started_at - lag(z.konets) over (order by z.started_at) <= interval '30 minutes'
                  then 0 else 1 end as novoe
        from z
    ), g as (
      select s.*, sum(s.novoe) over (order by s.started_at) as n from s
    ), pos as (
      select min(started_at) as nachalo, max(konets) as konets,
             sum(active_ms) as active_ms, count(*) as zadach,
             count(*) filter (where zakryta) as solved,
             count(*) filter (where outcome = 'right') as "right",
             array_agg(distinct task_no order by task_no) as razdely,
             array_agg(distinct place order by place) as mesta
        from g group by n
    )
    select jsonb_build_object(
      'poseshcheniya', coalesce((
        select jsonb_agg(to_jsonb(p) order by p.nachalo desc)
          from (select * from pos order by nachalo desc limit 100) p), '[]'::jsonb),
      'mesta', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'place', q.place, 'task_no', q.task_no, 'gruppa', q.gruppa,
                 'zadach', q.zadach, 'solved', q.solved, 'right', q."right",
                 'hinted', q.hinted, 'active_ms', q.active_ms, 'last', q.last)
                 order by q.place, q.task_no, q.gruppa)
          from (select place, task_no,
                       case when place = 'trenazher' then kind else coalesce(place_ref, '') end as gruppa,
                       count(*) as zadach,
                       count(*) filter (where zakryta) as solved,
                       count(*) filter (where outcome = 'right') as "right",
                       count(*) filter (where outcome in ('hinted', 'revealed')) as hinted,
                       sum(active_ms) as active_ms, max(started_at) as last
                  from z
                 group by place, task_no, 3) q), '[]'::jsonb)));
end $$;

revoke execute on function public.uchitel_uchenik_mesta(uuid, date, date, int) from public, anon;
grant execute on function public.uchitel_uchenik_mesta(uuid, date, date, int) to authenticated;
