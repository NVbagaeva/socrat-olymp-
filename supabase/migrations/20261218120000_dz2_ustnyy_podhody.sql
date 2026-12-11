-- Устный счёт в ДЗ: подходы с примерами (отчёт «Посмотреть подробнее»).
--
-- До этой миграции dz2_ustnyy(p_item, p_verno, p_sek) прибавлял к
-- homework2_marks.done только итог подхода, сами примеры терялись.
-- Теперь браузер после подхода отправляет его целиком
-- (dz2_ustnyy_podhod): подход → примеры, как ustnyy_sessions /
-- ustnyy_items у рейтинга (20261115120000_ustnyy_schet.sql).
--
-- Верность база считает сама: ответ примера — значение его выражения
-- (тот же язык, что lib/ustnyySchet/chislo.ts: числа, + − · :, ^, скобки,
-- sqrt), корни уравнения — по теореме Виета из коэффициентов. Браузеру
-- не верим ни в «верно», ни в правильный ответ. Чего база не проверяет:
-- что пример выдан приёмом и уровнем учителя (генераторы — на сайте,
-- 31 приём), и время подхода — оно со слов браузера, не больше часа.
--
-- dz2_ustnyy остаётся: им пишут открытые до выкладки вкладки и сайт,
-- если этой миграции на сервере ещё нет. Подходы с подробностями
-- копятся с момента миграции (флаг dz_ustnyy_podrobno_s).
--
-- Ученик пишет только через функцию, учитель читает только через
-- функции отчёта (20261218140000_dz2_otchet.sql). Колонка user_id —
-- владелец строки: каскадное удаление аккаунта.

insert into public.kabinet_flags (key, value)
values ('dz_ustnyy_podrobno_s', to_jsonb(now()))
on conflict (key) do nothing;

create table public.homework2_ustnyy_podhody (
  -- Создаёт браузер: повтор отправки того же подхода не засчитывается дважды.
  id uuid primary key,
  item_id uuid not null references public.homework2_items (id) on delete cascade,
  homework_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  rezhim text not null check (rezhim in ('seriya', 'vremya')),
  sek int not null check (sek between 0 and 3600),
  vsego smallint not null check (vsego between 0 and 500),
  verno smallint not null check (verno between 0 and vsego),
  -- Сколько ушло в homework2_marks.done: верные или секунды.
  plus int not null check (plus between 0 and 3600),
  foreign key (homework_id, user_id) references public.homework2_recipients (homework_id, user_id) on delete cascade
);
create index homework2_ustnyy_podhody_item_idx on public.homework2_ustnyy_podhody (item_id, user_id, created_at);
create index homework2_ustnyy_podhody_user_idx on public.homework2_ustnyy_podhody (user_id, created_at);
comment on table public.homework2_ustnyy_podhody is
  'Подходы устного счёта в ДЗ. Пишет dz2_ustnyy_podhod, читают функции отчёта.';

create table public.homework2_ustnyy_primery (
  podhod_id uuid not null references public.homework2_ustnyy_podhody (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  pos smallint not null check (pos between 1 and 500),
  priyom text not null check (priyom ~ '^[a-z0-9-]{1,40}$'),
  -- Данные приёма (числа нормальной записью) и вид записи — для показа.
  d text[] not null check (cardinality(d) between 0 and 8),
  v text check (length(v) <= 40),
  expr text not null check (length(expr) between 1 and 120),
  -- Как пример видел ученик, если запись не совпадает с expr («15 % от 360»,
  -- уравнение у Виета); только для показа в отчёте, в счёте не участвует.
  tekst text check (length(tekst) <= 160),
  -- Ответ, посчитанный базой (у уравнения — меньший корень); null — не вычислился.
  otvet text,
  -- Корни уравнения, по возрастанию.
  otvety text[] check (otvety is null or cardinality(otvety) = 2),
  -- Что ввёл ученик; у уравнения — корни через «;».
  vvod text not null check (length(vvod) <= 40),
  verno boolean not null,
  ms int not null check (ms between 0 and 600000),
  primary key (podhod_id, pos)
);
comment on table public.homework2_ustnyy_primery is
  'Примеры подхода устного счёта в ДЗ: ввод ученика и ответ, посчитанный базой.';

alter table public.homework2_ustnyy_podhody enable row level security;
alter table public.homework2_ustnyy_primery enable row level security;
revoke all on public.homework2_ustnyy_podhody, public.homework2_ustnyy_primery from anon, authenticated;

/* ── Вычисление выражения примера ──────────────────────────────── */

-- Точные числа: numeric. Деление — только с конечной дробью, корень —
-- только из точного квадрата, степень — целая от 0 до 40; иначе ошибка
-- (как в lib/ustnyySchet/chislo.ts).
create or replace function public.dz2_ustnyy_del(a numeric, b numeric)
returns numeric
language plpgsql immutable set search_path = ''
as $$
declare q numeric;
begin
  if b = 0 then raise exception 'ustnyy_expr: деление на ноль'; end if;
  q := div(a * 1e60, b) / 1e60;
  if q * b <> a then raise exception 'ustnyy_expr: бесконечная дробь'; end if;
  return trim_scale(q);
end $$;

create or replace function public.dz2_ustnyy_koren(a numeric)
returns numeric
language plpgsql immutable set search_path = ''
as $$
declare
  s int;
  m numeric;
  r numeric;
begin
  if a < 0 then raise exception 'ustnyy_expr: корень из отрицательного'; end if;
  s := scale(trim_scale(a));
  if s % 2 = 1 then s := s + 1; end if;
  m := a * power(10::numeric, s);
  r := floor(sqrt(m));
  while r * r > m loop r := r - 1; end loop;
  while (r + 1) * (r + 1) <= m loop r := r + 1; end loop;
  if r * r <> m then raise exception 'ustnyy_expr: не точный квадрат'; end if;
  return trim_scale(r / power(10::numeric, s / 2));
end $$;

-- Разбор рекурсивным спуском по массиву лексем; i — текущая лексема.
-- expr: term (± term)*; term: unary (·: unary)*; unary: −unary | power;
-- power: primary (^ unary)?; primary: (expr) | sqrt(expr) | число.
create or replace function public.dz2_ustnyy_expr(t text[], inout i int, out v numeric)
language plpgsql immutable set search_path = ''
as $$
declare b numeric; op text;
begin
  select r.i, r.v into i, v from public.dz2_ustnyy_term(t, i) r;
  while t[i] in ('+', '-') loop
    op := t[i];
    select r.i, r.v into i, b from public.dz2_ustnyy_term(t, i + 1) r;
    v := case when op = '+' then v + b else v - b end;
  end loop;
end $$;

create or replace function public.dz2_ustnyy_term(t text[], inout i int, out v numeric)
language plpgsql immutable set search_path = ''
as $$
declare b numeric; op text;
begin
  select r.i, r.v into i, v from public.dz2_ustnyy_unary(t, i) r;
  while t[i] in ('*', '/') loop
    op := t[i];
    select r.i, r.v into i, b from public.dz2_ustnyy_unary(t, i + 1) r;
    v := case when op = '*' then v * b else public.dz2_ustnyy_del(v, b) end;
  end loop;
end $$;

create or replace function public.dz2_ustnyy_unary(t text[], inout i int, out v numeric)
language plpgsql immutable set search_path = ''
as $$
declare b numeric; a numeric; n int;
begin
  if t[i] = '-' then
    select r.i, r.v into i, v from public.dz2_ustnyy_unary(t, i + 1) r;
    v := -v;
    return;
  end if;
  select r.i, r.v into i, a from public.dz2_ustnyy_primary(t, i) r;
  if t[i] = '^' then
    select r.i, r.v into i, b from public.dz2_ustnyy_unary(t, i + 1) r;
    if b <> trunc(b) or b < 0 or b > 40 then raise exception 'ustnyy_expr: показатель %', b; end if;
    v := 1;
    for n in 1 .. b::int loop v := v * a; end loop;
  else
    v := a;
  end if;
end $$;

create or replace function public.dz2_ustnyy_primary(t text[], inout i int, out v numeric)
language plpgsql immutable set search_path = ''
as $$
begin
  if t[i] = '(' then
    select r.i, r.v into i, v from public.dz2_ustnyy_expr(t, i + 1) r;
    if t[i] is distinct from ')' then raise exception 'ustnyy_expr: нет «)»'; end if;
    i := i + 1;
  elsif t[i] = 'sqrt' then
    if t[i + 1] is distinct from '(' then raise exception 'ustnyy_expr: нет «(» после sqrt'; end if;
    select r.i, r.v into i, v from public.dz2_ustnyy_expr(t, i + 2) r;
    if t[i] is distinct from ')' then raise exception 'ustnyy_expr: нет «)»'; end if;
    i := i + 1;
    v := public.dz2_ustnyy_koren(v);
  elsif t[i] ~ '^[0-9]' then
    v := t[i]::numeric;
    i := i + 1;
  else
    raise exception 'ustnyy_expr: ждали число';
  end if;
end $$;

-- Значение выражения примера; null — выражение не разобрать или не вычислить.
create or replace function public.dz2_ustnyy_vychislit(p_expr text)
returns numeric
language plpgsql immutable set search_path = ''
as $$
declare
  t text[];
  r record;
begin
  if p_expr is null or length(p_expr) > 120 or p_expr !~ '^[0-9. +*/^()sqrt-]+$' then
    return null;
  end if;
  t := array(select m[1] from regexp_matches(p_expr, '([0-9]+(?:\.[0-9]+)?|sqrt|[-+*/^()])', 'g') m);
  -- Без пробелов строка должна целиком сложиться из лексем: «sq», «1..2» — нет.
  if array_to_string(t, '') <> replace(p_expr, ' ', '') or cardinality(t) > 80 then
    return null;
  end if;
  select * into r from public.dz2_ustnyy_expr(t, 1);
  if r.i <> cardinality(t) + 1 then
    return null;
  end if;
  return trim_scale(r.v);
exception when others then
  return null;
end $$;

-- Нормальная запись значения (как у ответа ЕГЭ).
create or replace function public.dz2_ustnyy_norm(p numeric)
returns text
language sql immutable set search_path = ''
as $$ select public.normalize_ege_answer(trim_scale(p)::text) $$;

/* ── Подход целиком ───────────────────────────────────────────── */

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

revoke execute on function public.dz2_ustnyy_del(numeric, numeric), public.dz2_ustnyy_koren(numeric),
  public.dz2_ustnyy_expr(text[], int), public.dz2_ustnyy_term(text[], int), public.dz2_ustnyy_unary(text[], int),
  public.dz2_ustnyy_primary(text[], int), public.dz2_ustnyy_vychislit(text), public.dz2_ustnyy_norm(numeric)
  from public, anon, authenticated;
revoke execute on function public.dz2_ustnyy_podhod(uuid, jsonb) from public, anon;
grant execute on function public.dz2_ustnyy_podhod(uuid, jsonb) to authenticated;
