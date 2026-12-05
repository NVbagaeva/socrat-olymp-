-- «Работа над ошибками» после ДЗ (docs/kabinet-dz2.md): сначала ученик
-- разбирается, в чём ошибка, — подсказками-вопросами раздела, потом
-- решает похожие задачи (их собирает браузер, база здесь не нужна).
--
-- Подсказки-вопросы сохраняются при выдаче в ключе задачи
-- (homework2_keys.razbor -> 'voprosy', lib/dz2/zadachi.ts razborZadachi).
-- Ключи ученику закрыты, поэтому вопросы отдаёт эта функция — только:
--   • своей задачи (как dz2_hint);
--   • после сдачи ДЗ (до сдачи — подсказки по правилам учителя, dz2_hint);
--   • задачи с ошибкой: неверный ответ или показанный ответ;
--   • не контрольной работы.
-- Решения (шаги разбора) функция не отдаёт: их показ — по настройке
-- учителя «решения» (dz2_open). Вопросы ведут к ответу, но не дают его
-- готовым. У ДЗ, выданных раньше, и у разделов без своих подсказок
-- вопросов нет — ответ { voprosy: null }, экран тогда подсказку не
-- предлагает.

create or replace function public.dz2_voprosy(p_task uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  t public.homework2_tasks;
  h public.homework2;
  r public.homework2_recipients;
  v_state text;
  v_voprosy jsonb;
begin
  select * into t from public.homework2_tasks where id = p_task;
  select * into h from public.homework2 where id = t.homework_id;
  select * into r from public.homework2_recipients where homework_id = t.homework_id and user_id = v_uid;
  if v_uid is null or t.id is null or r.user_id is null or not public.dz2_vidno(h)
     or (case when h.individual then t.student_id is distinct from v_uid else t.student_id is not null end) then
    raise exception 'not_your_task' using errcode = 'insufficient_privilege';
  end if;
  if h.kontrol then
    raise exception 'not_allowed: в контрольной работе разбора ошибок нет' using errcode = 'check_violation';
  end if;
  if r.submitted_at is null then
    raise exception 'not_submitted: разбор ошибок — после сдачи' using errcode = 'check_violation';
  end if;
  select a.state into v_state from public.homework2_answers a where a.task_id = t.id and a.user_id = v_uid;
  if v_state is distinct from 'wrong' and v_state is distinct from 'revealed' then
    raise exception 'not_a_mistake' using errcode = 'check_violation';
  end if;
  select k.razbor -> 'voprosy' into v_voprosy from public.homework2_keys k where k.task_id = t.id;
  if jsonb_typeof(v_voprosy) is distinct from 'array' or jsonb_array_length(v_voprosy) = 0 then
    v_voprosy := null;
  end if;
  return jsonb_build_object('voprosy', v_voprosy);
end $$;

revoke execute on function public.dz2_voprosy(uuid) from public, anon;
grant execute on function public.dz2_voprosy(uuid) to authenticated;
