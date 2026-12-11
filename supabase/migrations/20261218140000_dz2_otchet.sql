-- Отчёт «Посмотреть подробнее»: всё, что ученик делал в одной ДЗ.
--
-- Кто видит (dz2_otchet_dostup):
--   • учитель — владелец ДЗ, про своего получателя этой ДЗ;
--   • сам ученик — свои ответы после сдачи; у контрольной со сроком —
--     ещё и после срока. Верный ответ задачи ученику — по правилу ДЗ
--     «когда показывать решения» (dz2_reshenie_mozhno), как на экране ДЗ.
--   Чужой учитель, другой ученик той же ДЗ, аноним — forbidden.
--   Родительского доступа в проекте нет; когда появится — ветка здесь.
--
-- Отчёт грузится частями, чтобы большой не тормозил:
--   • dz2_otchet — элементы и ответы без условий;
--   • dz2_otchet_usloviya — условия задач элемента (по раскрытию);
--   • dz2_otchet_podhod — примеры одного подхода устного счёта (по раскрытию).

-- Кто смотрит: 'uchitel' или 'uchenik'; иначе — forbidden.
create or replace function public.dz2_otchet_dostup(h public.homework2, p_student uuid)
returns text
language plpgsql stable security definer set search_path = ''
as $$
declare
  r public.homework2_recipients;
begin
  select * into r from public.homework2_recipients where homework_id = h.id and user_id = p_student;
  if auth.uid() is null or h.id is null or r.user_id is null then
    raise exception 'forbidden' using errcode = 'insufficient_privilege';
  end if;
  if h.tutor_id = auth.uid() then
    return 'uchitel';
  end if;
  if p_student = auth.uid() and public.dz2_vidno(h) and r.submitted_at is not null
     and (not h.kontrol or h.due_at is null or h.due_at < now()) then
    return 'uchenik';
  end if;
  raise exception 'forbidden' using errcode = 'insufficient_privilege';
end $$;

create or replace function public.dz2_otchet(p_id uuid, p_student uuid default null)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  h public.homework2;
  r public.homework2_recipients;
  v_u uuid := coalesce(p_student, auth.uid());
  v_kto text;
begin
  select * into h from public.homework2 where id = p_id;
  v_kto := public.dz2_otchet_dostup(h, v_u);
  select * into r from public.homework2_recipients where homework_id = p_id and user_id = v_u;
  return jsonb_strip_nulls(jsonb_build_object(
    'id', h.id, 'title', h.title, 'kontrol', h.kontrol, 'due_at', h.due_at,
    'publish_at', coalesce(h.publish_at, h.published_at), 'kto', v_kto, 'student', v_u,
    'name', case when v_kto = 'uchitel' then
                   (select coalesce(ts.alias, p.display_name) from public.profiles p
                      left join public.tutor_students ts on ts.tutor_id = auth.uid() and ts.user_id = p.user_id
                     where p.user_id = v_u) end,
    'status', public.dz2_status(h, r), 'started_at', r.started_at, 'submitted_at', r.submitted_at,
    'late', r.late, 'comment', r.comment,
    'podrobno_s', jsonb_build_object(
      'ustnyy', (select value from public.kabinet_flags where key = 'dz_ustnyy_podrobno_s'),
      'kartochki', (select value from public.kabinet_flags where key = 'dz_kartochki_podrobno_s')),
    'items', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
               'id', i.id, 'position', i.position, 'kind', i.kind, 'task_no', i.task_no, 'uroven', i.uroven,
               'baza_no', i.baza_no, 'title', i.title,
               'spec', i.spec, 'goal_kind', i.goal_kind, 'goal_n', i.goal_n,
               'progress', public.dz2_progress(i.id, v_u),
               'completed_at', (select m.completed_at from public.homework2_marks m
                                 where m.item_id = i.id and m.user_id = v_u),
               'tasks', case when i.kind in ('opornye', 'trenazher') then coalesce((
                 select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                          'id', t.id, 'position', t.position, 'kind', t.kind,
                          'answer_key', case when v_kto = 'uchitel'
                                               or public.dz2_reshenie_mozhno(h, coalesce(a.state, 'open'))
                                             then k.answer end,
                          'state', coalesce(a.state, 'open'), 'attempts', coalesce(a.attempts, 0),
                          'hint_steps', coalesce(a.hint_steps, 0), 'seconds', coalesce(a.seconds, 0),
                          'answers', a.entries, 'updated_at', a.updated_at))
                        order by t.position)
                   from public.homework2_tasks t
                   join public.homework2_keys k on k.task_id = t.id
                   left join public.homework2_answers a on a.task_id = t.id and a.user_id = v_u
                  where t.item_id = i.id
                    and (case when h.individual then t.student_id = v_u else t.student_id is null end)),
                 '[]'::jsonb) end,
               'popytki', case when i.kind = 'variant' then coalesce((
                 select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                          'id', va.id, 'variant', va.variant, 'started_at', va.started_at,
                          'finished_at', va.finished_at, 'late', va.late, 'primary', va.primary_score,
                          'max', va.max_score, 'seconds', va.seconds,
                          'tasks', (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                                             'position', x.position, 'ege_no', vt.ege_no,
                                             'answer', x.first_answer, 'right', coalesce(x.first_right, false),
                                             'second', x.second_answer, 'second_right', x.second_right,
                                             'hinted', x.hinted, 'seconds', x.seconds,
                                             'key', case when v_kto = 'uchitel'
                                                          or public.dz2_reshenie_mozhno(h, 'right')
                                                        then vk.answer end))
                                           order by vt.position)
                                      from public.variant_work_tasks vt
                                      join public.variant_work_keys vk
                                        on vk.work_id = vt.work_id and vk.variant = vt.variant
                                       and vk.position = vt.position
                                      left join public.variant_answers x
                                        on x.attempt_id = va.id and x.position = vt.position
                                     where vt.work_id = va.work_id and vt.variant = va.variant)))
                        order by va.started_at)
                   from public.variant_attempts va
                  where va.work_id = i.variant_work_id and va.user_id = v_u and va.finished_at is not null),
                 '[]'::jsonb) end,
               'karty', case when i.kind = 'kartochki' then coalesce((
                 select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                          'card_id', kk.card_id, 'tekst', kk.tekst, 'znayu', kk.znayu, 'ne_znayu', kk.ne_znayu,
                          'posledniy', kk.posledniy, 'first_at', kk.first_at, 'last_at', kk.last_at))
                        order by kk.first_at, kk.card_id)
                   from public.homework2_kartochki kk where kk.item_id = i.id and kk.user_id = v_u),
                 '[]'::jsonb) end,
               'podhody', case when i.kind = 'ustnyy' then coalesce((
                 select jsonb_agg(jsonb_build_object(
                          'id', ph.id, 'created_at', ph.created_at, 'rezhim', ph.rezhim, 'sek', ph.sek,
                          'vsego', ph.vsego, 'verno', ph.verno, 'plus', ph.plus)
                        order by ph.created_at)
                   from public.homework2_ustnyy_podhody ph where ph.item_id = i.id and ph.user_id = v_u),
                 '[]'::jsonb) end,
               'priyomy', case when i.kind = 'ustnyy' then coalesce((
                 select jsonb_agg(jsonb_build_object('priyom', q.priyom, 'vsego', q.vsego, 'oshibok', q.oshibok,
                                                     'ms', q.ms)
                        order by q.oshibok desc, q.vsego desc, q.priyom)
                   from (select pr.priyom, count(*) as vsego, count(*) filter (where not pr.verno) as oshibok,
                                round(avg(pr.ms))::int as ms
                           from public.homework2_ustnyy_primery pr
                           join public.homework2_ustnyy_podhody ph on ph.id = pr.podhod_id
                          where ph.item_id = i.id and ph.user_id = v_u
                          group by pr.priyom) q), '[]'::jsonb) end,
               -- Засчитано подходами без подробностей (до миграции или прежним способом).
               'bez_podrobnostey', case when i.kind = 'ustnyy' then greatest(
                 coalesce((select m.done from public.homework2_marks m where m.item_id = i.id and m.user_id = v_u), 0)
                 - coalesce((select sum(ph.plus) from public.homework2_ustnyy_podhody ph
                              where ph.item_id = i.id and ph.user_id = v_u), 0), 0) end))
             order by i.position)
        from public.homework2_items i where i.homework_id = p_id), '[]'::jsonb)));
end $$;

-- Условия элемента: задачи ДЗ (как видел ученик) или задачи варианта.
create or replace function public.dz2_otchet_usloviya(p_id uuid, p_student uuid, p_item uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  h public.homework2;
  it public.homework2_items;
  v_u uuid := coalesce(p_student, auth.uid());
begin
  select * into h from public.homework2 where id = p_id;
  perform public.dz2_otchet_dostup(h, v_u);
  select * into it from public.homework2_items where id = p_item and homework_id = p_id;
  if it.id is null then
    raise exception 'forbidden' using errcode = 'insufficient_privilege';
  end if;
  if it.kind = 'variant' then
    return coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
               'variant', vt.variant, 'position', vt.position, 'statement', vt.statement, 'figure', vt.figure))
             order by vt.variant, vt.position)
        from public.variant_work_tasks vt
       where vt.work_id = it.variant_work_id
         and vt.variant in (select va.variant from public.variant_attempts va
                             where va.work_id = it.variant_work_id and va.user_id = v_u
                               and va.finished_at is not null)), '[]'::jsonb);
  end if;
  return coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
             'id', t.id, 'question_html', t.question_html, 'risunok', t.risunok)) order by t.position)
      from public.homework2_tasks t
     where t.item_id = p_item
       and (case when h.individual then t.student_id = v_u else t.student_id is null end)), '[]'::jsonb);
end $$;

-- Примеры одного подхода устного счёта.
create or replace function public.dz2_otchet_podhod(p_podhod uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  ph public.homework2_ustnyy_podhody;
  h public.homework2;
begin
  select * into ph from public.homework2_ustnyy_podhody where id = p_podhod;
  if ph.id is null then
    raise exception 'forbidden' using errcode = 'insufficient_privilege';
  end if;
  select * into h from public.homework2 where id = ph.homework_id;
  perform public.dz2_otchet_dostup(h, ph.user_id);
  return coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
             'pos', pr.pos, 'priyom', pr.priyom, 'd', to_jsonb(pr.d), 'v', pr.v, 'expr', pr.expr, 'tekst', pr.tekst,
             'otvet', pr.otvet, 'otvety', to_jsonb(pr.otvety), 'vvod', pr.vvod, 'verno', pr.verno, 'ms', pr.ms))
           order by pr.pos)
      from public.homework2_ustnyy_primery pr where pr.podhod_id = p_podhod), '[]'::jsonb);
end $$;

revoke execute on function public.dz2_otchet_dostup(public.homework2, uuid) from public, anon, authenticated;
revoke execute on function public.dz2_otchet(uuid, uuid), public.dz2_otchet_usloviya(uuid, uuid, uuid),
  public.dz2_otchet_podhod(uuid) from public, anon;
grant execute on function public.dz2_otchet(uuid, uuid), public.dz2_otchet_usloviya(uuid, uuid, uuid),
  public.dz2_otchet_podhod(uuid) to authenticated;
