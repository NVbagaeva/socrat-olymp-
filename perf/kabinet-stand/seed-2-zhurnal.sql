\set ON_ERROR_STOP on
set client_min_messages = warning;
-- Журнал: 30 учеников × 30 дней × 8 задач, варианты.
create function pg_temp.z(id uuid, task_no int, kind text, outcome text, active_ms int, ago interval, place text, place_ref text)
returns jsonb language sql as $$
  select jsonb_build_object(
    'id', id, 'task_no', task_no, 'kind', kind, 'task_ref', kind || '|' || (abs(hashtext(id::text)) % 90) || '|base', 'level', 1,
    'place', place, 'place_ref', place_ref, 'outcome', outcome, 'answer_key', '0.5',
    'attempts_n', case when outcome = 'right' then 1 else 2 end, 'hint_steps', 0, 'active_ms', active_ms, 'total_ms', active_ms + 1000,
    'started_at', now() - ago, 'closed_at', now() - ago + interval '1 minute',
    'popytki', jsonb_build_array(jsonb_build_object('n', 1, 'answer', '0,5', 'ok', outcome = 'right', 'at', now() - ago)))
$$;
do $$
declare
  s int; d int; k int; batch jsonb; nos int[] := array[1,3,5,7,8,12,13,14,18,19]; no int; v uuid;
begin
  for s in 1..30 loop
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claim.sub', ('c0000000-0000-0000-0000-' || lpad(s::text, 12, '0')), true);
    for d in 0..29 loop
      batch := '[]';
      for k in 1..8 loop
        no := nos[1 + (s + d + k) % 10];
        batch := batch || pg_temp.z(gen_random_uuid(), no, no || '.A', case when (s * 7 + d * 3 + k) % 5 = 0 then 'wrong' else 'right' end,
          30000 + ((s * d * k) % 120) * 1000, make_interval(days => d, hours => k), 'trenazher', 'sessiya-' || s || '-' || d);
      end loop;
      perform public.zhurnal_push(jsonb_build_object('zadachi', batch));
    end loop;
    for d in 1..4 loop
      v := gen_random_uuid();
      perform public.zhurnal_push(jsonb_build_object('varianty', jsonb_build_array(jsonb_build_object(
        'id', v, 'source', 'sobrat', 'set_code', 'ABC' || d, 'variant_no', d, 'started_at', now() - make_interval(days => d * 6),
        'finished_at', now() - make_interval(days => d * 6) + interval '2 hours', 'primary_score', 8 + d + s % 5, 'max_score', 32,
        'test_score', 50 + d * 3, 'active_ms', 5000000, 'total_ms', 7000000))));
    end loop;
    -- Обходим предел 600 записей за 10 минут, как будто это было давно.
    perform set_config('role', 'postgres', true);
    update public.zhurnal_zadachi set updated_at = updated_at - interval '1 hour'
     where user_id = ('c0000000-0000-0000-0000-' || lpad(s::text, 12, '0'))::uuid;
  end loop;
end $$;
