-- Базовая математика в новой выдаче ДЗ (docs/kabinet-dz2.md).
--
-- Учитель выдаёт задания базы так же, как задания профиля: задачи банка
-- базы (опорные — набором, тренажёр — запасом с целью) и вариант базы
-- из «Собрать вариант» (набором задач). Отличия базы:
--
--   * у элемента — уровень 'base' и номер задания базы 1–21 (baza_no);
--     раздела профиля (task_no) нет: задания базы — не разделы профиля,
--     в журнал решения задач (этап 1) они не пишутся;
--   * у ключа — тип ответа, как в банке базы (lib/otvet/tipy.ts):
--     chislo — число бланка; cifry — последовательность цифр, порядок
--     важен; nomera — номера утверждений в любом порядке (ключ — цифры по
--     возрастанию); lyuboe — любой из допустимых ответов (dopustimye).
--
-- Флаг dz_baza выключает выдачу базы, не трогая профиль.

insert into public.kabinet_flags (key, value) values ('dz_baza', 'true')
on conflict (key) do nothing;

/* ── Элемент: уровень и номер задания базы ─────────────────────── */

alter table public.homework2_items
  add column uroven text not null default 'profile' check (uroven in ('profile', 'base')),
  -- Номер задания базы; у варианта базы (задачи разных номеров) — пусто.
  add column baza_no smallint check (baza_no between 1 and 21);
alter table public.homework2_items drop constraint homework2_items_task_no_ustnyy;
alter table public.homework2_items add constraint homework2_items_task_no_ustnyy
  check ((task_no is null) = (kind = 'ustnyy' or uroven = 'base'));
alter table public.homework2_items add constraint homework2_items_baza
  check (uroven = 'base' or baza_no is null);
alter table public.homework2_items add constraint homework2_items_baza_kind
  check (uroven = 'profile' or kind in ('opornye', 'trenazher'));

/* ── Ключ: тип ответа ──────────────────────────────────────────── */

alter table public.homework2_keys
  add column tip text not null default 'chislo' check (tip in ('chislo', 'cifry', 'nomera', 'lyuboe')),
  add column dopustimye text[] check (dopustimye is null or cardinality(dopustimye) between 1 and 20);

-- Цифры строки по возрастанию: нормальная запись номеров утверждений.
create or replace function public.dz2_po_vozrastaniyu(p text)
returns text
language sql immutable set search_path = ''
as $$
  select coalesce(string_agg(c, '' order by c), '') from regexp_split_to_table(p, '') as c
$$;

-- Ключ задачи записан правильно для своего типа.
create or replace function public.dz2_klyuch_ok(p_answer text, p_tip text, p_dopustimye text[])
returns boolean
language sql immutable set search_path = ''
as $$
  select case p_tip
    when 'chislo' then p_dopustimye is null and public.normalize_ege_answer(p_answer) is not distinct from p_answer
    when 'cifry' then p_dopustimye is null and coalesce(p_answer ~ '^[0-9]{1,20}$', false)
    when 'nomera' then p_dopustimye is null and coalesce(p_answer ~ '^[1-9]{1,9}$', false)
                       and p_answer = public.dz2_po_vozrastaniyu(p_answer)
                       and char_length(p_answer) = (select count(distinct c) from regexp_split_to_table(p_answer, '') c)
    when 'lyuboe' then p_dopustimye is not null and p_answer = any(p_dopustimye)
                       and not exists (select 1 from unnest(p_dopustimye) d
                                        where public.normalize_ege_answer(d) is distinct from d)
    else false end
$$;

-- Сверить ответ по типу ключа. Ответ — как у dz2_sverit:
--   {kind: 'format'} | {kind: 'fractionRight', decimal} | {kind: 'right' | 'wrong', norm}.
create or replace function public.dz2_sverit_tip(p_answer text, p_key text, p_tip text, p_dopustimye text[])
returns jsonb
language plpgsql immutable set search_path = ''
as $$
declare
  v_sp constant text := E'[[:space:]   ]';
  v text;
  d text;
  r jsonb;
  v_drob jsonb;
begin
  if p_tip = 'chislo' then
    return public.dz2_sverit(p_answer, p_key);
  end if;
  if p_tip = 'lyuboe' then
    foreach d in array p_dopustimye loop
      r := public.dz2_sverit(p_answer, d);
      if r ->> 'kind' in ('format', 'right') then
        return r;
      end if;
      if r ->> 'kind' = 'fractionRight' then
        v_drob := r;
      end if;
    end loop;
    return coalesce(v_drob, r);
  end if;
  -- cifry, nomera: только цифры, без пробелов внутри; у номеров — без повторов.
  v := regexp_replace(coalesce(p_answer, ''), '^' || v_sp || '+|' || v_sp || '+$', '', 'g');
  if char_length(v) > 100 or v !~ '^[0-9]+$' then
    return jsonb_build_object('kind', 'format');
  end if;
  if p_tip = 'nomera' then
    if char_length(v) <> (select count(distinct c) from regexp_split_to_table(v, '') c) then
      return jsonb_build_object('kind', 'format');
    end if;
    v := public.dz2_po_vozrastaniyu(v);
  end if;
  return jsonb_build_object('kind', case when v = p_key then 'right' else 'wrong' end, 'norm', v);
end $$;

/* ── Сохранить черновик: элементы базы и типы ответов ──────────── */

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
  v_tip text;
  v_dop text[];
  v_baza boolean;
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
    v_baza := coalesce(it ->> 'uroven', '') = 'base';
    if v_baza then
      if public.kabinet_flag('dz_baza') is distinct from 'true'::jsonb then
        raise exception 'bad_task_no: задания базы не подключены к ДЗ' using errcode = 'check_violation';
      end if;
      if coalesce(it ->> 'kind', '') not in ('opornye', 'trenazher') then
        raise exception 'bad_task_no: из базы выдаются задачи и тренажёр' using errcode = 'check_violation';
      end if;
      if nullif(it ->> 'baza_no', '') is not null and coalesce(it ->> 'baza_no', '') !~ '^([1-9]|1[0-9]|2[01])$' then
        raise exception 'bad_task_no: задание базы % не существует', it ->> 'baza_no' using errcode = 'check_violation';
      end if;
    elsif it ->> 'kind' = 'ustnyy' then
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
    insert into public.homework2_items (homework_id, position, kind, task_no, uroven, baza_no, title, spec,
                                        goal_kind, goal_n, variant_work_id)
    values (v_id, (it ->> 'position')::smallint, it ->> 'kind',
            case when v_baza or it ->> 'kind' = 'ustnyy' then null else (it ->> 'task_no')::smallint end,
            case when v_baza then 'base' else 'profile' end,
            case when v_baza then nullif(it ->> 'baza_no', '')::smallint end,
            trim(it ->> 'title'),
            coalesce(it -> 'spec', '{}'), coalesce(nullif(it ->> 'goal_kind', ''), 'all'),
            nullif(it ->> 'goal_n', '')::smallint,
            case when it ->> 'kind' = 'variant' then nullif(it ->> 'variant_work_id', '')::uuid end)
    returning id into v_item;
    if jsonb_array_length(coalesce(it -> 'tasks', '[]')) > 600 then
      raise exception 'too_many_tasks' using errcode = 'check_violation';
    end if;
    for t in select * from jsonb_array_elements(coalesce(it -> 'tasks', '[]')) loop
      v_answer := t ->> 'answer';
      v_tip := coalesce(nullif(t ->> 'tip', ''), 'chislo');
      v_dop := case when jsonb_typeof(t -> 'dopustimye') = 'array'
                    then array(select jsonb_array_elements_text(t -> 'dopustimye')) end;
      -- Типы ответа, кроме числа, — только у задач базы.
      if v_answer is null or (v_tip <> 'chislo' and not v_baza)
         or not public.dz2_klyuch_ok(v_answer, v_tip, v_dop) then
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
      insert into public.homework2_keys (task_id, answer, razbor, tip, dopustimye)
      values (v_task, v_answer, case when jsonb_typeof(t -> 'razbor') = 'object' then t -> 'razbor' end,
              v_tip, v_dop);
      v_ntasks := v_ntasks + 1;
    end loop;
  end loop;
  if v_ntasks > 3000 then
    raise exception 'too_many_tasks' using errcode = 'check_violation';
  end if;
  return v_id;
end $$;

/* ── Копия: уровень элемента и тип ключа переходят в копию ─────── */

create or replace function public.dz2_copy(p_id uuid, p_status text default 'draft')
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  h public.homework2;
  v_new uuid;
  it public.homework2_items;
  v_item uuid;
begin
  select * into h from public.homework2 where id = p_id;
  if h.id is null or h.tutor_id <> auth.uid() or public.my_role() is distinct from 'tutor' then
    raise exception 'forbidden' using errcode = 'insufficient_privilege';
  end if;
  if p_status not in ('draft', 'template') then
    raise exception 'bad_settings' using errcode = 'check_violation';
  end if;
  insert into public.homework2 (tutor_id, status, title, note, after_due, hints_allowed, attempts_limit,
                                solutions_when, individual, kontrol, copied_from, chernovik)
  values (auth.uid(), p_status, h.title, h.note, h.after_due, h.hints_allowed, h.attempts_limit, h.solutions_when,
          h.individual, h.kontrol, h.id, h.chernovik)
  returning id into v_new;
  for it in select * from public.homework2_items where homework_id = p_id order by position loop
    insert into public.homework2_items (homework_id, position, kind, task_no, uroven, baza_no, title, spec,
                                        goal_kind, goal_n, variant_work_id)
    values (v_new, it.position, it.kind, it.task_no, it.uroven, it.baza_no, it.title, it.spec, it.goal_kind,
            it.goal_n, it.variant_work_id)
    returning id into v_item;
    with src as (
      select t.*, k.answer, k.razbor, k.tip, k.dopustimye
        from public.homework2_tasks t join public.homework2_keys k on k.task_id = t.id
       where t.item_id = it.id and t.student_id is null
    ), ins as (
      insert into public.homework2_tasks (homework_id, item_id, position, kind, task_ref, question_html, risunok, level)
      select v_new, v_item, position, kind, task_ref, question_html, risunok, level from src
      returning id, position
    )
    insert into public.homework2_keys (task_id, answer, razbor, tip, dopustimye)
    select ins.id, src.answer, src.razbor, src.tip, src.dopustimye from ins join src on src.position = ins.position;
  end loop;
  return v_new;
end $$;

/* ── Открыть ДЗ: уровень элемента и тип ответа задачи ──────────── */

-- Тип ответа задачи ученику можно знать (подсказка у поля), сам ключ — нет.
create or replace function public.dz2_open(p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  h public.homework2 := public.dz2_moe(p_id);
  r public.homework2_recipients;
begin
  select * into r from public.homework2_recipients where homework_id = p_id and user_id = auth.uid();
  return jsonb_strip_nulls(jsonb_build_object(
    'id', h.id, 'title', h.title, 'note', h.note, 'due_at', h.due_at, 'after_due', h.after_due,
    'hints_allowed', h.hints_allowed, 'attempts_limit', h.attempts_limit, 'solutions_when', h.solutions_when,
    'kontrol', h.kontrol, 'status', public.dz2_status(h, r), 'zakryto', public.dz2_mozhno_reshat(h, r),
    'return_comment', r.return_comment, 'comment', r.comment,
    'items', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
               'id', i.id, 'position', i.position, 'kind', i.kind, 'task_no', i.task_no,
               'uroven', i.uroven, 'baza_no', i.baza_no, 'title', i.title,
               'spec', i.spec, 'goal_kind', i.goal_kind, 'goal_n', i.goal_n, 'variant_work_id', i.variant_work_id,
               'progress', public.dz2_progress(i.id, auth.uid()),
               'tasks', (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                                  'id', t.id, 'position', t.position, 'kind', t.kind, 'task_ref', t.task_ref,
                                  'question_html', t.question_html, 'risunok', t.risunok,
                                  'tip', (select nullif(k.tip, 'chislo') from public.homework2_keys k
                                           where k.task_id = t.id),
                                  'state', coalesce(a.state, 'open'), 'attempts', coalesce(a.attempts, 0),
                                  'hint_steps', coalesce(a.hint_steps, 0),
                                  'answers', a.entries,
                                  'solution', case when public.dz2_reshenie_mozhno(h, a.state)
                                                   then (select jsonb_build_object('answer', k.answer, 'razbor', k.razbor)
                                                           from public.homework2_keys k where k.task_id = t.id) end))
                                order by t.position)
                           from public.homework2_tasks t
                           left join public.homework2_answers a on a.task_id = t.id and a.user_id = auth.uid()
                          where t.item_id = i.id
                            and (case when h.individual then t.student_id = auth.uid() else t.student_id is null end))))
             order by i.position)
        from public.homework2_items i where i.homework_id = p_id), '[]'::jsonb)));
end $$;

/* ── Проверить ответ: по типу ключа; база в журнал не пишется ──── */

create or replace function public.dz2_check(p_task uuid, p_answer text, p_seconds int default 0)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  t public.homework2_tasks;
  h public.homework2;
  r public.homework2_recipients;
  k public.homework2_keys;
  a public.homework2_answers;
  v_res jsonb;
  v_right boolean;
  v_why text;
  v_task_no int;
begin
  select * into t from public.homework2_tasks where id = p_task;
  select * into h from public.homework2 where id = t.homework_id;
  select * into r from public.homework2_recipients where homework_id = t.homework_id and user_id = v_uid for update;
  if v_uid is null or t.id is null or r.user_id is null or not public.dz2_vidno(h)
     or (case when h.individual then t.student_id is distinct from v_uid else t.student_id is not null end) then
    raise exception 'not_your_task' using errcode = 'insufficient_privilege';
  end if;
  if not public.can_save_progress(v_uid) then
    raise exception 'progress_not_allowed' using errcode = 'insufficient_privilege';
  end if;
  v_why := public.dz2_mozhno_reshat(h, r);
  if v_why is not null then
    raise exception '%', v_why using errcode = 'check_violation';
  end if;
  update public.homework2_recipients set started_at = coalesce(started_at, now())
   where homework_id = t.homework_id and user_id = v_uid;
  insert into public.homework2_answers (task_id, user_id, homework_id) values (t.id, v_uid, t.homework_id)
  on conflict do nothing;
  select * into a from public.homework2_answers where task_id = t.id and user_id = v_uid for update;
  if a.state <> 'open' then
    return jsonb_build_object('kind', 'closed', 'state', a.state);
  end if;
  select * into k from public.homework2_keys where task_id = t.id;
  v_res := public.dz2_sverit_tip(p_answer, k.answer, k.tip, k.dopustimye);
  if v_res ->> 'kind' in ('format', 'fractionRight') then
    update public.homework2_answers
       set entries = case when jsonb_array_length(entries) < 20 then entries || jsonb_build_array(jsonb_build_object(
                            'a', left(coalesce(p_answer, ''), 40), 'ok', false,
                            'vid', case when v_res ->> 'kind' = 'format' then 'format' else 'fraction' end, 'at', now()))
                          else entries end,
           updated_at = now()
     where task_id = t.id and user_id = v_uid;
    return v_res;
  end if;
  v_right := v_res ->> 'kind' = 'right';
  update public.homework2_answers
     set attempts = attempts + 1,
         entries = case when jsonb_array_length(entries) < 20 then entries || jsonb_build_array(jsonb_build_object(
                          'a', left(coalesce(p_answer, ''), 40), 'ok', v_right, 'vid', 'answer', 'at', now()))
                        else entries end,
         seconds = least(seconds + least(greatest(coalesce(p_seconds, 0), 0), 3600), 604800),
         state = case when v_right then 'right'
                      when h.attempts_limit is not null and attempts + 1 >= h.attempts_limit then 'wrong'
                      else 'open' end,
         updated_at = now()
   where task_id = t.id and user_id = v_uid
  returning * into a;
  select task_no into v_task_no from public.homework2_items where id = t.item_id;
  -- Журнал ведётся по разделам профиля: у задач базы раздела нет.
  if v_task_no is not null then
    perform public.dz2_v_zhurnal(t, a, v_task_no);
  end if;
  return jsonb_build_object(
    'kind', case when v_right then 'right' else 'wrong' end, 'state', a.state, 'attempts', a.attempts,
    'left', case when h.attempts_limit is null then null else greatest(h.attempts_limit - a.attempts, 0) end,
    'solution', case when public.dz2_reshenie_mozhno(h, a.state)
                     then jsonb_build_object('answer', k.answer, 'razbor', k.razbor) end);
end $$;

/* ── Итоги учителя: уровень элемента ───────────────────────────── */

create or replace function public.dz2_itogi(p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  h public.homework2;
begin
  select * into h from public.homework2 where id = p_id;
  if h.id is null or h.tutor_id <> auth.uid() then
    raise exception 'forbidden' using errcode = 'insufficient_privilege';
  end if;
  return jsonb_build_object(
    'id', h.id, 'title', h.title, 'status', h.status, 'due_at', h.due_at, 'publish_at', h.publish_at,
    'items', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                                                           'id', i.id, 'position', i.position, 'kind', i.kind,
                                                           'task_no', i.task_no, 'uroven', i.uroven,
                                                           'baza_no', i.baza_no, 'title', i.title,
                                                           'goal_kind', i.goal_kind, 'goal_n', i.goal_n))
                                         order by i.position)
                         from public.homework2_items i where i.homework_id = p_id), '[]'::jsonb),
    'ucheniki', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
               'id', r.user_id,
               'name', (select coalesce(ts.alias, p.display_name) from public.profiles p
                          left join public.tutor_students ts on ts.tutor_id = auth.uid() and ts.user_id = p.user_id
                         where p.user_id = r.user_id),
               'status', public.dz2_status(h, r), 'submitted_at', r.submitted_at, 'returned_at', r.returned_at,
               'comment', r.comment,
               'seconds', (select coalesce(sum(seconds), 0) from public.homework2_answers
                            where homework_id = p_id and user_id = r.user_id),
               'progress', (select jsonb_object_agg(i.id, public.dz2_progress(i.id, r.user_id))
                              from public.homework2_items i where i.homework_id = p_id)))
             order by r.assigned_at, r.user_id)
        from public.homework2_recipients r where r.homework_id = p_id), '[]'::jsonb));
end $$;

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function public.dz2_po_vozrastaniyu(text), public.dz2_klyuch_ok(text, text, text[]),
  public.dz2_sverit_tip(text, text, text, text[])
  from public, anon, authenticated;
revoke execute on function public.dz2_save(jsonb), public.dz2_copy(uuid, text), public.dz2_open(uuid),
  public.dz2_check(uuid, text, int), public.dz2_itogi(uuid)
  from public, anon;
grant execute on function public.dz2_save(jsonb), public.dz2_copy(uuid, text), public.dz2_open(uuid),
  public.dz2_check(uuid, text, int), public.dz2_itogi(uuid)
  to authenticated;
