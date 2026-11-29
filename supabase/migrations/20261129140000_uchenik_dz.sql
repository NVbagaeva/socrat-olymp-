-- Вкладка «ДЗ» карточки ученика (кабинет v2): домашние задания этого
-- учителя, выданные ученику, — статус, срок, сколько элементов выполнено,
-- задачи с ответом и верные, время. Права — как у карточки ученика:
-- свой ученик (uchitel_dostup); только ДЗ вызвавшего учителя.

create or replace function public.uchitel_uchenik_dz(p_student uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.uchitel_dostup(p_student);
  return coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
             'id', h.id, 'title', h.title, 'kontrol', h.kontrol,
             'publish_at', coalesce(h.publish_at, h.created_at), 'due_at', h.due_at,
             'status', public.dz2_status(h, r),
             'started_at', r.started_at, 'submitted_at', r.submitted_at, 'returned_at', r.returned_at,
             'elementov', (select count(*) from public.homework2_items i where i.homework_id = h.id),
             'vypolneno', (select count(*) from public.homework2_items i
                            where i.homework_id = h.id
                              and (public.dz2_progress(i.id, p_student) ->> 'completed')::boolean),
             'otvecheno', (select count(*) from public.homework2_answers a
                            where a.homework_id = h.id and a.user_id = p_student and a.state <> 'open'),
             'verno', (select count(*) from public.homework2_answers a
                        where a.homework_id = h.id and a.user_id = p_student and a.state = 'right'),
             'seconds', (select coalesce(sum(a.seconds), 0) from public.homework2_answers a
                          where a.homework_id = h.id and a.user_id = p_student)))
           order by coalesce(h.publish_at, h.created_at) desc)
      from public.homework2 h
      join public.homework2_recipients r on r.homework_id = h.id and r.user_id = p_student
     where h.tutor_id = auth.uid() and h.status in ('published', 'closed')), '[]'::jsonb);
end $$;

revoke execute on function public.uchitel_uchenik_dz(uuid) from public, anon;
grant execute on function public.uchitel_uchenik_dz(uuid) to authenticated;
