-- Рейтинг класса в кабинете ученика: сколько задач одноклассники решили
-- верно за неделю или за всё время (свёртка журнала public.zhurnal_dni).
-- Ученик видит только аватарки одноклассников и места — ни имён, ни
-- фамилий, ни идентификаторов. Учитель класса видит ещё и имена.

create or replace function public.klass_reyting(p_class uuid, p_period text default 'nedelya')
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_uchitel boolean;
  v_from date;
  v_rows jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'insufficient_privilege';
  end if;
  v_from := case p_period
    when 'nedelya' then date_trunc('week', now() at time zone 'Europe/Moscow')::date
    when 'vse' then '-infinity'::date
    else null end;
  if v_from is null then
    raise exception 'bad_period: nedelya или vse' using errcode = 'check_violation';
  end if;
  v_uchitel := public.owns_class(p_class) or public.is_admin();
  if not (v_uchitel or public.in_class(p_class)) then
    raise exception 'not_your_class: чужой класс' using errcode = 'insufficient_privilege';
  end if;

  with ucheniki as (
    select cm.user_id, cm.joined_at, pr.avatar_config, pr.display_name,
           coalesce((select sum(d."right") from public.zhurnal_dni d
                      where d.user_id = cm.user_id and d.day >= v_from), 0)::int as verno
      from public.class_members cm
      join public.profiles pr on pr.user_id = cm.user_id and pr.role = 'student'
     where cm.class_id = p_class
  ), mesta as (
    select u.*, rank() over (order by u.verno desc) as mesto,
           row_number() over (order by u.verno desc, u.joined_at, u.user_id) as poryadok
      from ucheniki u
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'mesto', m.mesto,
           'avatar', m.avatar_config,
           'verno', m.verno,
           'ya', m.user_id = v_uid)
           || case when v_uchitel then jsonb_build_object('imya', m.display_name) else '{}'::jsonb end
           order by m.poryadok), '[]'::jsonb)
    into v_rows
    from mesta m;

  return jsonb_build_object('period', p_period, 'rows', v_rows);
end $$;

comment on function public.klass_reyting(uuid, text) is
  'Рейтинг класса: место, аватарка, верно решённые задачи (журнал). Ученику — без имён.';

revoke execute on function public.klass_reyting(uuid, text) from public, anon;
grant execute on function public.klass_reyting(uuid, text) to authenticated;
