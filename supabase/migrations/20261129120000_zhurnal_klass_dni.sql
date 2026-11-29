-- Журнал класса по датам (кабинет v2, docs/kabinet-zhurnal.md): ученики ×
-- дни — сколько задач закрыто, сколько верно, активное время. Из свёртки
-- zhurnal_dni, с тем же правом, что карта класса: класс свой, день не
-- раньше связи ученика с учителем (vidit_s). Фильтр по разделу — как у
-- остальных экранов прогресса.

create or replace function public.uchitel_klass_dni(p_class uuid, p_from date, p_to date,
                                                    p_task_no int default null)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if public.my_role() is distinct from 'tutor' or not public.owns_class(p_class) then
    raise exception 'forbidden' using errcode = 'insufficient_privilege';
  end if;
  if p_to < p_from or p_to - p_from > 400 then
    raise exception 'bad_period' using errcode = 'invalid_parameter_value';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', q.user_id, 'day', q.day, 'solved', q.s,
                                        'right', q.r, 'active_ms', q.a)
                     order by q.user_id, q.day)
      from (select d.user_id, d.day, sum(d.solved) s, sum(d."right") r, sum(d.active_ms) a
              from public.zhurnal_dni d
              join (select m.user_id, public.vidit_s(m.user_id) as s
                      from public.class_members m
                     where m.class_id = p_class) vis
                on vis.user_id = d.user_id and vis.s is not null
             where d.day between greatest(p_from, vis.s) and p_to
               and (p_task_no is null or d.task_no = p_task_no)
             group by d.user_id, d.day) q), '[]'::jsonb);
end $$;

revoke execute on function public.uchitel_klass_dni(uuid, date, date, int) from public, anon;
grant execute on function public.uchitel_klass_dni(uuid, date, date, int) to authenticated;
