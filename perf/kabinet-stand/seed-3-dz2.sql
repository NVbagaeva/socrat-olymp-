\set ON_ERROR_STOP on
set client_min_messages = warning;
create function pg_temp.t(pos int, answer text) returns jsonb language sql as $$
  select jsonb_build_object('position', pos, 'kind', '8.A', 'task_ref', '8.A|s' || pos || '|base',
    'question_html', '<p>Найдите значение выражения $\frac{' || pos || '}{2}$. ' || repeat('Условие задачи. ', 20) || '</p>',
    'answer', answer, 'level', 1,
    'razbor', jsonb_build_object('shagi', jsonb_build_array(
      jsonb_build_object('chto', 'Шаг 1', 'tex', 'a'), jsonb_build_object('chto', 'Шаг 2', 'tex', 'b'))))
$$;
do $$
declare
  h int; s int; tids uuid[]; tpos int[]; iids uuid[]; ikinds text[]; j int; hw uuid; hws uuid[] := '{}'; tasks jsonb; tr jsonb; it record; tk record; sid text;
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', true);
  for h in 1..10 loop
    tasks := '[]'; tr := '[]';
    for s in 1..10 loop tasks := tasks || pg_temp.t(s, s::text); end loop;
    for s in 1..8 loop tr := tr || pg_temp.t(s, s::text); end loop;
    hw := public.dz2_save(jsonb_build_object(
      'title', 'ДЗ № ' || h, 'note', 'Сначала теория', 'attempts_limit', 2,
      'targets', jsonb_build_array(jsonb_build_object('class_id', case when h % 2 = 0 then 'e0000000-0000-0000-0000-00000000000b' else 'e0000000-0000-0000-0000-00000000000a' end)),
      'items', jsonb_build_array(
        jsonb_build_object('position', 1, 'kind', 'teoriya', 'task_no', 8, 'title', 'Глава «Степени»', 'spec', jsonb_build_object('glava', 'stepeni')),
        jsonb_build_object('position', 2, 'kind', 'opornye', 'task_no', 8, 'title', 'Опорные', 'tasks', tasks),
        jsonb_build_object('position', 3, 'kind', 'trenazher', 'task_no', 8, 'title', 'Тренажёр', 'goal_kind', 'streak', 'goal_n', 3, 'tasks', tr),
        jsonb_build_object('position', 4, 'kind', 'kartochki', 'task_no', 5, 'title', 'Карточки', 'spec', jsonb_build_object('kartochek', 10)),
        jsonb_build_object('position', 5, 'kind', 'ustnyy', 'title', 'Устный счёт', 'spec',
          jsonb_build_object('priyomy', jsonb_build_array('kvadraty-11-30'), 'uroven', 2, 'cel', 'verno', 'n', 20)))));
    perform public.dz2_publish(hw);
    hws := hws || hw;
  end loop;
  for s in 1..30 loop
    sid := 'c0000000-0000-0000-0000-' || lpad(s::text, 12, '0');
    perform set_config('request.jwt.claim.sub', sid, true);
    foreach hw in array hws loop
      perform set_config('role', 'postgres', true);
      if not exists (select 1 from public.homework2_recipients r where r.homework_id = hw and r.user_id = sid::uuid) then continue; end if;
      if (s + array_position(hws, hw)) % 4 = 0 then continue; end if;  -- не начинал
      select array_agg(t.id order by t.position), array_agg(t.position order by t.position) into tids, tpos
        from public.homework2_tasks t join public.homework2_items i on i.id = t.item_id where t.homework_id = hw and i.kind = 'opornye';
      select array_agg(id), array_agg(kind) into iids, ikinds from public.homework2_items where homework_id = hw;
      perform set_config('role', 'authenticated', true);
      perform public.dz2_open(hw);
      for j in 1..array_length(tids, 1) loop
        if (s + tpos[j]) % 5 = 0 then perform public.dz2_check(tids[j], '99'); end if;
        perform public.dz2_check(tids[j], tpos[j]::text);
      end loop;
      for j in 1..array_length(iids, 1) loop
        if ikinds[j] = 'kartochki' then perform public.dz2_mark(iids[j], 10);
        elsif ikinds[j] = 'teoriya' then perform public.dz2_mark(iids[j], 1);
        elsif ikinds[j] = 'ustnyy' then perform public.dz2_ustnyy(iids[j], 20, 180);
        end if;
      end loop;
      if (s + array_position(hws, hw)) % 3 <> 0 then perform public.dz2_submit(hw); end if;
    end loop;
  end loop;
end $$;
