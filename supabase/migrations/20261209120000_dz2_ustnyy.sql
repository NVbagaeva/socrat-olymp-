-- Устный счёт в домашке (docs/kabinet-dz2.md, вид «ustnyy»).
--
-- Учитель выбирает приёмы устного счёта, уровень и цель: решить верно
-- N примеров или тренироваться M минут. Ученик решает прямо на экране
-- ДЗ, подходов сколько угодно: после каждого подхода база прибавляет
-- верные примеры или секунды (dz2_ustnyy) в homework2_marks.done.
-- У элемента нет раздела ЕГЭ — task_no пустой.
--
-- spec: {priyomy: [id приёма], uroven: 1..3, cel: 'verno'|'vremya',
--        n: 5..300 (верных примеров) | minut: 1..60}

alter table public.homework2_items drop constraint homework2_items_kind_check;
alter table public.homework2_items add constraint homework2_items_kind_check
  check (kind in ('opornye', 'trenazher', 'kartochki', 'variant', 'chast2', 'teoriya', 'ustnyy'));
alter table public.homework2_items alter column task_no drop not null;
alter table public.homework2_items add constraint homework2_items_task_no_ustnyy
  check ((task_no is null) = (kind = 'ustnyy'));

-- Минуты считаются в секундах: 60 минут = 3600.
alter table public.homework2_marks drop constraint homework2_marks_done_check;
alter table public.homework2_marks add constraint homework2_marks_done_check check (done between 0 and 3600);

-- Цель элемента устного счёта: верные примеры или секунды.
create or replace function public.dz2_ustnyy_need(p_spec jsonb)
returns int
language sql immutable set search_path = ''
as $$
  select case when p_spec ->> 'cel' = 'vremya' then coalesce((p_spec ->> 'minut')::int, 1) * 60
              else coalesce((p_spec ->> 'n')::int, 1) end
$$;

-- Спецификация задана учителем — проверить, что её можно выполнить.
create or replace function public.dz2_ustnyy_spec_ok(p_spec jsonb)
returns boolean
language sql immutable set search_path = ''
as $$
  select jsonb_typeof(p_spec -> 'priyomy') = 'array'
     and jsonb_array_length(p_spec -> 'priyomy') between 1 and 40
     and not exists (select 1 from jsonb_array_elements(p_spec -> 'priyomy') x
                      where jsonb_typeof(x) <> 'string' or length(x #>> '{}') not between 1 and 40)
     and coalesce(p_spec ->> 'uroven', '') in ('1', '2', '3')
     and case p_spec ->> 'cel'
           when 'verno' then coalesce(p_spec ->> 'n', '') ~ '^[0-9]{1,3}$' and (p_spec ->> 'n')::int between 5 and 300
           when 'vremya' then coalesce(p_spec ->> 'minut', '') ~ '^[0-9]{1,2}$'
                              and (p_spec ->> 'minut')::int between 1 and 60
           else false end
$$;

create or replace function public.dz2_save(p jsonb)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_status text := coalesce(nullif(p ->> 'status', ''), 'draft');
  v_kontrol boolean := coalesce((p ->> 'kontrol')::boolean, false);
  v_hints boolean := coalesce((p ->> 'hints_allowed')::boolean, true) and not v_kontrol;
  v_old public.homework2;
  it jsonb;
  t jsonb;
  tg jsonb;
  v_item uuid;
  v_task uuid;
  v_answer text;
  v_ntasks int := 0;
begin
  if public.my_role() is distinct from 'tutor' then
    raise exception 'forbidden' using errcode = 'insufficient_privilege';
  end if;
  if public.kabinet_flag('dz_novye') is distinct from 'true'::jsonb then
    raise exception 'dz2_off: новая выдача ДЗ выключена' using errcode = 'check_violation';
  end if;
  if v_status not in ('draft', 'template') then
    raise exception 'bad_settings: сохраняется черновик или шаблон' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(coalesce(p -> 'items', '[]')) <> 'array' or jsonb_array_length(coalesce(p -> 'items', '[]')) > 30
     or jsonb_typeof(coalesce(p -> 'targets', '[]')) <> 'array' or jsonb_array_length(coalesce(p -> 'targets', '[]')) > 100 then
    raise exception 'too_big' using errcode = 'check_violation';
  end if;

  if v_id is not null then
    select * into v_old from public.homework2 where id = v_id for update;
    if v_old.id is null or v_old.tutor_id <> auth.uid() then
      raise exception 'forbidden' using errcode = 'insufficient_privilege';
    end if;
    if v_old.status not in ('draft', 'template') then
      raise exception 'not_draft: опубликованное ДЗ меняется функцией dz2_edit' using errcode = 'check_violation';
    end if;
    update public.homework2 set
      status = v_status, title = trim(p ->> 'title'), note = nullif(trim(p ->> 'note'), ''),
      publish_at = nullif(p ->> 'publish_at', '')::timestamptz, due_at = nullif(p ->> 'due_at', '')::timestamptz,
      after_due = coalesce(nullif(p ->> 'after_due', ''), 'late_ok'), hints_allowed = v_hints,
      attempts_limit = nullif(p ->> 'attempts_limit', '')::smallint,
      solutions_when = coalesce(nullif(p ->> 'solutions_when', ''), 'instant'),
      individual = coalesce((p ->> 'individual')::boolean, false), kontrol = v_kontrol
    where id = v_id;
    delete from public.homework2_items where homework_id = v_id;
    delete from public.homework2_targets where homework_id = v_id;
  else
    insert into public.homework2 (tutor_id, status, title, note, publish_at, due_at, after_due, hints_allowed,
                                  attempts_limit, solutions_when, individual, kontrol, copied_from)
    values (auth.uid(), v_status, trim(p ->> 'title'), nullif(trim(p ->> 'note'), ''),
            nullif(p ->> 'publish_at', '')::timestamptz, nullif(p ->> 'due_at', '')::timestamptz,
            coalesce(nullif(p ->> 'after_due', ''), 'late_ok'), v_hints,
            nullif(p ->> 'attempts_limit', '')::smallint, coalesce(nullif(p ->> 'solutions_when', ''), 'instant'),
            coalesce((p ->> 'individual')::boolean, false), v_kontrol,
            case when public.dz2_owns(nullif(p ->> 'copied_from', '')::uuid)
                 then nullif(p ->> 'copied_from', '')::uuid end)
    returning id into v_id;
  end if;

  for tg in select * from jsonb_array_elements(coalesce(p -> 'targets', '[]')) loop
    if tg ? 'class_id' then
      if not public.owns_class((tg ->> 'class_id')::uuid) then
        raise exception 'forbidden: чужой класс' using errcode = 'insufficient_privilege';
      end if;
      insert into public.homework2_targets (homework_id, class_id) values (v_id, (tg ->> 'class_id')::uuid)
      on conflict do nothing;
    else
      if not public.is_my_student((tg ->> 'student_id')::uuid) then
        raise exception 'not_your_student' using errcode = 'insufficient_privilege';
      end if;
      insert into public.homework2_targets (homework_id, student_id) values (v_id, (tg ->> 'student_id')::uuid)
      on conflict do nothing;
    end if;
  end loop;

  for it in select * from jsonb_array_elements(coalesce(p -> 'items', '[]')) loop
    if it ->> 'kind' = 'ustnyy' then
      if not public.dz2_ustnyy_spec_ok(it -> 'spec') then
        raise exception 'bad_ustnyy: приёмы, уровень или цель устного счёта заданы неверно'
          using errcode = 'check_violation';
      end if;
    elsif not public.dz2_razdel_ok((it ->> 'task_no')::int) then
      raise exception 'bad_task_no: раздел % не подключён к ДЗ', it ->> 'task_no' using errcode = 'check_violation';
    end if;
    if it ->> 'kind' = 'variant' and not exists (
      select 1 from public.variant_works where id = nullif(it ->> 'variant_work_id', '')::uuid and tutor_id = auth.uid()) then
      raise exception 'bad_variant: вариант не выдан этим учителем' using errcode = 'check_violation';
    end if;
    insert into public.homework2_items (homework_id, position, kind, task_no, title, spec, goal_kind, goal_n,
                                        variant_work_id)
    values (v_id, (it ->> 'position')::smallint, it ->> 'kind', case when it ->> 'kind' = 'ustnyy' then null else (it ->> 'task_no')::smallint end, trim(it ->> 'title'),
            coalesce(it -> 'spec', '{}'), coalesce(nullif(it ->> 'goal_kind', ''), 'all'),
            nullif(it ->> 'goal_n', '')::smallint,
            case when it ->> 'kind' = 'variant' then nullif(it ->> 'variant_work_id', '')::uuid end)
    returning id into v_item;
    if jsonb_array_length(coalesce(it -> 'tasks', '[]')) > 600 then
      raise exception 'too_many_tasks' using errcode = 'check_violation';
    end if;
    for t in select * from jsonb_array_elements(coalesce(it -> 'tasks', '[]')) loop
      v_answer := t ->> 'answer';
      if v_answer is null or public.normalize_ege_answer(v_answer) is distinct from v_answer then
        raise exception 'bad_answer: ответ не в нормальной записи ЕГЭ (элемент %, задача %)',
          it ->> 'position', t ->> 'position' using errcode = 'check_violation';
      end if;
      if nullif(t ->> 'student_id', '') is not null and not public.is_my_student((t ->> 'student_id')::uuid) then
        raise exception 'not_your_student' using errcode = 'insufficient_privilege';
      end if;
      insert into public.homework2_tasks (homework_id, item_id, student_id, position, kind, task_ref, question_html,
                                          risunok, level)
      values (v_id, v_item, nullif(t ->> 'student_id', '')::uuid, (t ->> 'position')::smallint, t ->> 'kind',
              t ->> 'task_ref', t ->> 'question_html', t ->> 'risunok', (t ->> 'level')::smallint)
      returning id into v_task;
      insert into public.homework2_keys (task_id, answer, razbor)
      values (v_task, v_answer, case when jsonb_typeof(t -> 'razbor') = 'object' then t -> 'razbor' end);
      v_ntasks := v_ntasks + 1;
    end loop;
  end loop;
  if v_ntasks > 3000 then
    raise exception 'too_many_tasks' using errcode = 'check_violation';
  end if;
  return v_id;
end $$;


create or replace function public.dz2_progress(p_item uuid, p_user uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  it public.homework2_items;
  h public.homework2;
  v_total int;
  v_done int;
  v_streak int := 0;
  v_best int := 0;
  a record;
begin
  select * into it from public.homework2_items where id = p_item;
  select * into h from public.homework2 where id = it.homework_id;
  if it.kind in ('kartochki', 'teoriya') then
    return (select jsonb_build_object('done', coalesce(max(done), 0),
                                      'need', case when it.kind = 'teoriya' then 1
                                                   else coalesce((it.spec ->> 'kartochek')::int, 1) end,
                                      'completed', bool_or(completed_at is not null) is true)
              from public.homework2_marks where item_id = p_item and user_id = p_user);
  end if;
  if it.kind = 'ustnyy' then
    return (select jsonb_build_object('done', least(coalesce(max(done), 0), public.dz2_ustnyy_need(it.spec)),
                                      'need', public.dz2_ustnyy_need(it.spec),
                                      'completed', bool_or(completed_at is not null) is true,
                                      'cel', coalesce(it.spec ->> 'cel', 'verno'))
              from public.homework2_marks where item_id = p_item and user_id = p_user);
  end if;
  if it.kind = 'variant' then
    return jsonb_build_object('done', (select count(*) from public.variant_attempts
                                        where work_id = it.variant_work_id and user_id = p_user
                                          and finished_at is not null),
                              'need', 1,
                              'completed', exists (select 1 from public.variant_attempts
                                                    where work_id = it.variant_work_id and user_id = p_user
                                                      and finished_at is not null));
  end if;
  if it.kind = 'chast2' then
    return jsonb_build_object('done', 0, 'need', 1, 'completed', false);
  end if;
  select count(*) into v_total from public.homework2_tasks t
   where t.item_id = p_item and (t.student_id is null or t.student_id = p_user)
     and (not h.individual or t.student_id = p_user);
  select count(*) into v_done from public.homework2_answers a2 join public.homework2_tasks t on t.id = a2.task_id
   where t.item_id = p_item and a2.user_id = p_user and a2.state <> 'open';
  if it.goal_kind = 'streak' then
    for a in select a2.state from public.homework2_answers a2 join public.homework2_tasks t on t.id = a2.task_id
              where t.item_id = p_item and a2.user_id = p_user and a2.state <> 'open'
              order by a2.updated_at loop
      v_streak := case when a.state = 'right' then v_streak + 1 else 0 end;
      v_best := greatest(v_best, v_streak);
    end loop;
    return jsonb_build_object('done', v_streak, 'need', it.goal_n, 'completed', v_best >= it.goal_n,
                              'closed', v_done, 'total', v_total);
  end if;
  return jsonb_build_object('done', v_done, 'need', coalesce(it.goal_n, v_total),
                            'completed', v_done >= coalesce(it.goal_n, v_total) and v_total > 0);
end $$;

-- Подход устного счёта закончен: прибавить верные примеры и секунды.
-- Подход — не дольше часа и не больше 500 примеров; засчитывается то,
-- что идёт в цель элемента (верные или секунды).
create or replace function public.dz2_ustnyy(p_item uuid, p_verno int, p_sek int)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  it public.homework2_items;
  h public.homework2;
  r public.homework2_recipients;
  v_need int;
  v_plus int;
  v_why text;
begin
  select * into it from public.homework2_items where id = p_item;
  select * into h from public.homework2 where id = it.homework_id;
  select * into r from public.homework2_recipients where homework_id = it.homework_id and user_id = v_uid;
  if v_uid is null or it.id is null or r.user_id is null or not public.dz2_vidno(h) or it.kind <> 'ustnyy' then
    raise exception 'not_your_task' using errcode = 'insufficient_privilege';
  end if;
  if not public.can_save_progress(v_uid) then
    raise exception 'progress_not_allowed' using errcode = 'insufficient_privilege';
  end if;
  v_why := public.dz2_mozhno_reshat(h, r);
  if v_why is not null then
    raise exception '%', v_why using errcode = 'check_violation';
  end if;
  v_need := public.dz2_ustnyy_need(it.spec);
  v_plus := case when it.spec ->> 'cel' = 'vremya' then least(greatest(coalesce(p_sek, 0), 0), 3600)
                 else least(greatest(coalesce(p_verno, 0), 0), 500) end;
  insert into public.homework2_marks as m (item_id, user_id, homework_id, done, completed_at)
  values (p_item, v_uid, it.homework_id, least(v_plus, 3600), case when v_plus >= v_need then now() end)
  on conflict (item_id, user_id) do update set
    done = least(m.done + v_plus, 3600),
    completed_at = coalesce(m.completed_at, case when m.done + v_plus >= v_need then now() end);
  update public.homework2_recipients set started_at = coalesce(started_at, now())
   where homework_id = it.homework_id and user_id = v_uid;
  return public.dz2_progress(p_item, v_uid);
end $$;

revoke execute on function public.dz2_ustnyy_need(jsonb), public.dz2_ustnyy_spec_ok(jsonb) from public, anon;
revoke execute on function public.dz2_ustnyy(uuid, int, int) from public, anon;
grant execute on function public.dz2_ustnyy(uuid, int, int) to authenticated;
