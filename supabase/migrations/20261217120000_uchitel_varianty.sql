-- Варианты всех своих учеников одним запросом (perf/kabinet.md, № 4).
--
-- Карточка «Статистика учеников» в кабинете учителя показывает под
-- каждым учеником решённые за период варианты. Раньше она вызывала
-- uchitel_uchenik на КАЖДОГО ученика (полная сводка, ради одного поля
-- varianty): 30 учеников — 30 запросов после загрузки классов.
--
-- Здесь — то же поле varianty, что в zhurnal_svodka, сразу по всем
-- ученикам классов учителя. Видимость та же, что у uchitel_uchenik:
-- только ученики, связь с которыми не закончилась (vidit_s), и только
-- с дня связи. Ученика без вариантов за период в ответе нет.
--
-- Ответ: {"<id ученика>": [вариант, …], …}; формат варианта — как в
-- zhurnal_svodka (lib/zhurnal/api.ts, VariantView).

create or replace function public.uchitel_varianty_uchenikov(p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null or public.my_role() is distinct from 'tutor' then
    raise exception 'forbidden' using errcode = 'insufficient_privilege';
  end if;
  return coalesce((
    with st as (
      select distinct m.user_id, public.vidit_s(m.user_id) as s
        from public.class_members m
        join public.classes c on c.id = m.class_id
       where c.tutor_id = auth.uid() and c.archived_at is null
    ), v as (
      select r.*
        from st
        join public.varianty_resheniya r on r.user_id = st.user_id
       where st.s is not null and r.finished_at is not null
         and (r.finished_at at time zone 'Europe/Moscow')::date between greatest(p_from, st.s) and p_to
    )
    select jsonb_object_agg(user_id, varianty)
      from (select user_id,
                   jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                     'id', id, 'source', source, 'title', title, 'set_code', set_code,
                     'variant_no', variant_no, 'finished_at', finished_at,
                     'primary_score', primary_score, 'max_score', max_score,
                     'test_score', test_score, 'active_ms', active_ms, 'total_ms', total_ms))
                     order by finished_at) as varianty
              from v group by user_id) q), '{}'::jsonb);
end $$;

revoke execute on function public.uchitel_varianty_uchenikov(date, date) from public, anon;
grant execute on function public.uchitel_varianty_uchenikov(date, date) to authenticated;
