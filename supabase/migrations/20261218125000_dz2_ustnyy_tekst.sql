-- Устный счёт в ДЗ: пример хранится так, как его видел ученик.
--
-- У части приёмов запись для ученика не совпадает с выражением для
-- проверки («15 % от 360», уравнение у Виета). Браузер присылает её в поле
-- tekst (до 160 знаков); она нужна только отчёту учителю
-- (dz2_otchet_podhod) и в счёте верных не участвует. Старые подходы и
-- браузеры без поля — tekst пустой, отчёт показывает выражение.

alter table public.homework2_ustnyy_primery
  add column tekst text check (length(tekst) <= 160);
comment on column public.homework2_ustnyy_primery.tekst is
  'Как пример видел ученик, если запись не совпадает с expr; только для показа в отчёте.';

-- Та же функция, что в 20261218120000_dz2_ustnyy_podhody.sql, плюс tekst.
-- p: {id, rezhim: 'seriya'|'vremya', sek, primery: [{priyom, d, v?, expr,
--     tekst?, otvety?, vvod, ms}]}. Верные считает база; в done идут верные по её
-- счёту (цель «верно») или секунды (цель «время») — как в dz2_ustnyy.
create or replace function public.dz2_ustnyy_podhod(p_item uuid, p jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  it public.homework2_items;
  h public.homework2;
  r public.homework2_recipients;
  v_id uuid;
  v_old public.homework2_ustnyy_podhody;
  v_why text;
  v_need int;
  v_plus int;
  v_sek int;
  v_pos int := 0;
  v_verno int := 0;
  x jsonb;
  v_d text[];
  v_otvety text[];
  v_val numeric;
  v_otvet text;
  v_vvod text;
  v_ok boolean;
  v_a numeric; v_b numeric; v_c numeric; v_x1 numeric; v_x2 numeric;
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

  if jsonb_typeof(p) <> 'object' or octet_length(p::text) > 262144
     or coalesce(p ->> 'id', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     or coalesce(p ->> 'rezhim', '') not in ('seriya', 'vremya')
     or coalesce(p ->> 'sek', '') !~ '^[0-9]{1,4}$' or (p ->> 'sek')::int > 3600
     or jsonb_typeof(p -> 'primery') <> 'array' or jsonb_array_length(p -> 'primery') > 500 then
    raise exception 'bad_podhod: подход записан неверно' using errcode = 'check_violation';
  end if;
  v_id := (p ->> 'id')::uuid;
  v_sek := (p ->> 'sek')::int;

  -- Повтор отправки: ничего не прибавлять.
  select * into v_old from public.homework2_ustnyy_podhody where id = v_id;
  if v_old.id is not null then
    if v_old.user_id <> v_uid or v_old.item_id <> p_item then
      raise exception 'bad_podhod: подход записан неверно' using errcode = 'check_violation';
    end if;
    return public.dz2_progress(p_item, v_uid);
  end if;

  v_why := public.dz2_mozhno_reshat(h, r);
  if v_why is not null then
    raise exception '%', v_why using errcode = 'check_violation';
  end if;
  -- Не больше 120 подходов в час: защита от записи мусора в обход сайта.
  if (select count(*) from public.homework2_ustnyy_podhody
       where user_id = v_uid and created_at > now() - interval '1 hour') >= 120 then
    raise exception 'too_many: слишком много подходов, попробуйте позже' using errcode = 'check_violation';
  end if;

  insert into public.homework2_ustnyy_podhody (id, item_id, homework_id, user_id, rezhim, sek, vsego, verno, plus)
  values (v_id, p_item, it.homework_id, v_uid, p ->> 'rezhim', v_sek, 0, 0, 0);

  for x in select * from jsonb_array_elements(p -> 'primery') loop
    v_pos := v_pos + 1;
    if jsonb_typeof(x) <> 'object'
       or coalesce(x ->> 'priyom', '') !~ '^[a-z0-9-]{1,40}$'
       or not (it.spec -> 'priyomy') ? (x ->> 'priyom')
       or jsonb_typeof(x -> 'd') <> 'array' or jsonb_array_length(x -> 'd') > 8
       or exists (select 1 from jsonb_array_elements(x -> 'd') e
                   where jsonb_typeof(e) <> 'string' or (e #>> '{}') !~ '^-?[0-9]{1,12}(\.[0-9]{1,8})?$')
       or (x ? 'v' and jsonb_typeof(x -> 'v') <> 'null' and length(x ->> 'v') > 40)
       or length(coalesce(x ->> 'expr', '')) not between 1 and 120
       or (x ? 'tekst' and jsonb_typeof(x -> 'tekst') not in ('string', 'null'))
       or length(coalesce(x ->> 'tekst', '')) > 160
       or length(coalesce(x ->> 'vvod', '')) > 40
       or coalesce(x ->> 'ms', '') !~ '^[0-9]{1,6}$' or (x ->> 'ms')::int > 600000
       or (x ? 'otvety' and jsonb_typeof(x -> 'otvety') <> 'null'
           and (jsonb_typeof(x -> 'otvety') <> 'array' or jsonb_array_length(x -> 'otvety') <> 2
                or exists (select 1 from jsonb_array_elements(x -> 'otvety') e
                            where jsonb_typeof(e) <> 'string' or length(e #>> '{}') > 20))) then
      raise exception 'bad_podhod: пример % записан неверно', v_pos using errcode = 'check_violation';
    end if;
    v_d := array(select e #>> '{}' from jsonb_array_elements(x -> 'd') e);
    v_vvod := coalesce(x ->> 'vvod', '');
    v_otvety := null;
    v_ok := false;
    v_val := public.dz2_ustnyy_vychislit(x ->> 'expr');
    v_otvet := public.dz2_ustnyy_norm(v_val);

    if jsonb_typeof(x -> 'otvety') = 'array' then
      -- Уравнение: корни проверяются по Виету из коэффициентов d = [a, b, c].
      v_otvety := array(select public.normalize_ege_answer(e #>> '{}') from jsonb_array_elements(x -> 'otvety') e);
      if x ->> 'priyom' like 'vieta-%' and cardinality(v_d) = 3 and array_position(v_otvety, null) is null then
        v_a := v_d[1]::numeric; v_b := v_d[2]::numeric; v_c := v_d[3]::numeric;
        v_x1 := v_otvety[1]::numeric; v_x2 := v_otvety[2]::numeric;
        if v_a <> 0 and (v_x1 + v_x2) * v_a = -v_b and v_x1 * v_x2 * v_a = v_c then
          v_otvety := array(select public.dz2_ustnyy_norm(z) from unnest(array[v_x1, v_x2]) z order by z);
          v_otvet := v_otvety[1];
          v_ok := (select array_agg(public.dz2_ustnyy_norm(z::numeric) order by z::numeric)
                     from unnest(string_to_array(v_vvod, ';')) z
                    where public.normalize_ege_answer(z) is not null) = v_otvety
                  and cardinality(string_to_array(v_vvod, ';')) = 2;
        else
          v_otvet := null;
        end if;
      else
        v_otvet := null;
      end if;
    else
      v_ok := v_otvet is not null and public.normalize_ege_answer(v_vvod) = v_otvet;
    end if;

    insert into public.homework2_ustnyy_primery (podhod_id, user_id, pos, priyom, d, v, expr, tekst, otvet, otvety,
                                                 vvod, verno, ms)
    values (v_id, v_uid, v_pos, x ->> 'priyom', v_d, nullif(x ->> 'v', ''), x ->> 'expr',
            nullif(x ->> 'tekst', ''), v_otvet, v_otvety,
            v_vvod, coalesce(v_ok, false), (x ->> 'ms')::int);
    if coalesce(v_ok, false) then v_verno := v_verno + 1; end if;
  end loop;

  v_need := public.dz2_ustnyy_need(it.spec);
  v_plus := case when it.spec ->> 'cel' = 'vremya' then v_sek else v_verno end;
  update public.homework2_ustnyy_podhody set vsego = v_pos, verno = v_verno, plus = v_plus where id = v_id;
  insert into public.homework2_marks as m (item_id, user_id, homework_id, done, completed_at)
  values (p_item, v_uid, it.homework_id, least(v_plus, 3600), case when v_plus >= v_need then now() end)
  on conflict (item_id, user_id) do update set
    done = least(m.done + v_plus, 3600),
    completed_at = coalesce(m.completed_at, case when m.done + v_plus >= v_need then now() end);
  update public.homework2_recipients set started_at = coalesce(started_at, now())
   where homework_id = it.homework_id and user_id = v_uid;
  return public.dz2_progress(p_item, v_uid) || jsonb_build_object('verno', v_verno, 'vsego', v_pos);
end $$;
