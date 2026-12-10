-- Подробный отчёт по ДЗ (кабинет, «Посмотреть подробнее»): всё, что
-- ученик делал в каждом элементе домашки.
--
-- Что добавляется:
--   • устный счёт в ДЗ: подход целиком — примеры, что ввёл ученик, время
--     на пример (homework2_ustnyy_podhody, homework2_ustnyy_primery).
--     Верность считает база: выражение примера (тот же язык, что
--     lib/ustnyySchet/chislo.ts) вычисляется здесь, уравнения Виета —
--     по коэффициентам. Счётчик done прибавляется по верным, которые
--     насчитала база (раньше dz2_ustnyy верила числу клиента).
--     Чего база не проверяет: что выражение выдал именно генератор
--     приёма (примеры придумывает браузер, без запроса к серверу на
--     каждый пример) — проверяется приём из задания, запись выражения и
--     размеры. Подход с тем же id второй раз не засчитывается.
--   • карточки в ДЗ: какие карточки и «знаю / не знаю»
--     (homework2_kartochki, dz2_kartochka). Число разных карточек в
--     homework2_marks.done — как раньше у dz2_mark.
--   • отчёт: dz2_otchet (весь экран одним запросом) и dz2_ustnyy_primery
--     (примеры одного подхода — при раскрытии). Читают учитель-владелец
--     ДЗ и сам ученик после сдачи (контрольную — после срока); верный
--     ответ ученику — по настройке ДЗ (dz2_reshenie_mozhno).
--
-- Старые dz2_ustnyy и dz2_mark остаются: открытые вкладки со старым
-- кодом после выкладки продолжают работать. Подходы и карточки до этой
-- миграции подробностей не имеют — отчёт показывает их только итогом.

/* ── Устный счёт: подходы и примеры ────────────────────────────── */

create table public.homework2_ustnyy_podhody (
  -- id создаёт браузер: повторная отправка после сбоя не удваивает счёт.
  id uuid primary key,
  item_id uuid not null references public.homework2_items (id) on delete cascade,
  homework_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  rezhim text not null check (rezhim in ('seriya', 'vremya')),
  uroven smallint not null check (uroven between 1 and 3),
  sek int not null check (sek between 0 and 3600),
  verno int not null check (verno >= 0),
  vsego int not null check (vsego between 0 and 500 and vsego >= verno),
  -- Сколько этот подход прибавил к homework2_marks.done.
  plus int not null default 0 check (plus between 0 and 3600),
  created_at timestamptz not null default now(),
  foreign key (homework_id, user_id) references public.homework2_recipients (homework_id, user_id) on delete cascade
);
create index homework2_ustnyy_podhody_item_idx on public.homework2_ustnyy_podhody (item_id, user_id, created_at);
comment on table public.homework2_ustnyy_podhody is
  'Подходы устного счёта в ДЗ. Пишет dz2_ustnyy_podhod, читают dz2_otchet и dz2_ustnyy_primery.';

create table public.homework2_ustnyy_primery (
  podhod_id uuid not null references public.homework2_ustnyy_podhody (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  pos smallint not null check (pos between 1 and 500),
  priyom text not null check (priyom ~ '^[a-z0-9-]{1,40}$'),
  d text[] not null check (cardinality(d) between 1 and 4),
  v text check (length(v) <= 10),
  expr text not null check (length(expr) between 1 and 120),
  -- Верный ответ, посчитанный базой; у уравнения с двумя корнями — «x1;x2».
  otvet text,
  vvod text not null check (length(vvod) <= 40),
  verno boolean not null,
  ms int not null check (ms between 0 and 600000),
  primary key (podhod_id, pos)
);
comment on table public.homework2_ustnyy_primery is
  'Примеры подхода устного счёта в ДЗ: что ввёл ученик, верный ответ (считает база), время.';

/* ── Карточки ──────────────────────────────────────────────────── */

create table public.homework2_kartochki (
  item_id uuid not null references public.homework2_items (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  homework_id uuid not null,
  card_id text not null check (card_id ~ '^[A-Za-z0-9_.:|@-]{1,80}$'),
  -- Последний ответ: знаю / не знаю.
  znayu boolean not null,
  raz smallint not null default 1 check (raz between 1 and 999),
  oshibok smallint not null default 0 check (oshibok between 0 and 999),
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  primary key (item_id, user_id, card_id),
  foreign key (homework_id, user_id) references public.homework2_recipients (homework_id, user_id) on delete cascade
);
comment on table public.homework2_kartochki is
  'Карточки в ДЗ: какая карточка и последний ответ «знаю / не знаю». Пишет dz2_kartochka.';

alter table public.homework2_ustnyy_podhody enable row level security;
alter table public.homework2_ustnyy_primery enable row level security;
alter table public.homework2_kartochki enable row level security;
-- Ни чтения, ни записи напрямую: только функции ниже.
revoke all on public.homework2_ustnyy_podhody, public.homework2_ustnyy_primery, public.homework2_kartochki
  from anon, authenticated;

/* ── Вычисление выражения примера ──────────────────────────────── */

-- Значение выражения устного счёта: числа, + − * / ^, скобки, унарный
-- минус, sqrt(…) — как razobrat/vychislit в lib/ustnyySchet/chislo.ts.
-- Точная арифметика numeric. Деление — только с конечной дробью, корень —
-- только из точного квадрата, показатель — целый 0…40. Иначе null.
create or replace function public.dz2_ustnyy_prioritet(p_op text)
returns int
language sql immutable set search_path = ''
as $$ select case p_op when '+' then 1 when '-' then 1 when '*' then 2 when '/' then 2
                       when 'neg' then 3 when '^' then 4 else 0 end $$;

-- Снять со стека знак и применить к значениям. null — ошибка.
create or replace function public.dz2_ustnyy_primenit(p_op text, inout vals numeric[])
language plpgsql immutable set search_path = ''
as $$
declare
  n int := coalesce(cardinality(vals), 0);
  a numeric;
  b numeric;
  r numeric;
begin
  if p_op = 'neg' or p_op = 'sqrt' then
    if n < 1 then vals := null; return; end if;
    a := vals[n];
    if p_op = 'neg' then
      r := -a;
    else
      if a < 0 then vals := null; return; end if;
      r := round(sqrt(a + 0.000000000000000000000000000000), 25);
      if r * r <> a then vals := null; return; end if;
    end if;
    vals[n] := r;
    return;
  end if;
  if n < 2 then vals := null; return; end if;
  a := vals[n - 1];
  b := vals[n];
  if p_op = '+' then r := a + b;
  elsif p_op = '-' then r := a - b;
  elsif p_op = '*' then r := a * b;
  elsif p_op = '/' then
    if b = 0 then vals := null; return; end if;
    r := round((a + 0.000000000000000000000000000000) / b, 30);
    -- Бесконечная дробь в ответе — пример не годится (chislo.ts: div).
    if r * b <> a then vals := null; return; end if;
  elsif p_op = '^' then
    if b <> trunc(b) or b < 0 or b > 40 then vals := null; return; end if;
    r := power(a, trunc(b));
  else
    vals := null; return;
  end if;
  vals := vals[1:n - 2] || r;
end $$;

-- Значение выражения устного счёта: числа, + − * / ^, скобки, унарный
-- минус, sqrt(…) — как razobrat/vychislit в lib/ustnyySchet/chislo.ts
-- (^ правый и сильнее унарного минуса: −3^2 = −9). Точная арифметика
-- numeric: деление — только с конечной дробью, корень — только из
-- точного квадрата, показатель — целый 0…40. Любая ошибка — null.
create or replace function public.dz2_ustnyy_vychislit(p_expr text)
returns numeric
language plpgsql immutable set search_path = ''
as $$
declare
  tk text[];
  t text;
  i int := 0;
  n int;
  ops text[] := '{}';
  vals numeric[] := '{}';
  -- Ждём число (в начале, после знака или «(»): «-» тогда унарный.
  zhdem boolean := true;
  op text;
begin
  if p_expr is null or length(p_expr) > 120 or p_expr !~ '^([0-9.+*/^() -]|sqrt)+$' then
    return null;
  end if;
  tk := array(select m[1] from regexp_matches(p_expr, '([0-9]+(?:\.[0-9]+)?|sqrt|[-+*/^()]|[^ ])', 'g') m);
  if exists (select 1 from unnest(tk) x where x !~ '^([0-9]{1,20}(\.[0-9]{1,20})?|sqrt|[-+*/^()])$') then
    return null;
  end if;
  n := coalesce(cardinality(tk), 0);
  loop
    i := i + 1;
    t := case when i <= n then tk[i] else '$' end;
    if t ~ '^[0-9]' then
      if not zhdem then return null; end if;
      vals := vals || t::numeric;
      zhdem := false;
    elsif t = 'sqrt' then
      if not zhdem or i >= n or tk[i + 1] <> '(' then return null; end if;
      ops := ops || t;
    elsif t = '(' then
      if not zhdem then return null; end if;
      ops := ops || t;
    elsif t = '-' and zhdem then
      ops := ops || 'neg'::text;
    elsif zhdem then
      return null;
    else
      -- Бинарный знак, «)» или конец: свернуть стек по приоритетам
      -- (у «)» и конца приоритет 0 — сворачивается всё до «(»).
      loop
        exit when cardinality(ops) = 0;
        op := ops[cardinality(ops)];
        exit when op in ('(', 'sqrt');
        exit when public.dz2_ustnyy_prioritet(op) < public.dz2_ustnyy_prioritet(t)
               or (t = '^' and op = '^');
        ops := ops[1:cardinality(ops) - 1];
        vals := public.dz2_ustnyy_primenit(op, vals);
        if vals is null then return null; end if;
      end loop;
      if t = ')' then
        if cardinality(ops) = 0 or ops[cardinality(ops)] <> '(' then return null; end if;
        ops := ops[1:cardinality(ops) - 1];
        if cardinality(ops) > 0 and ops[cardinality(ops)] = 'sqrt' then
          ops := ops[1:cardinality(ops) - 1];
          vals := public.dz2_ustnyy_primenit('sqrt', vals);
          if vals is null then return null; end if;
        end if;
        zhdem := false;
      elsif t = '$' then
        if cardinality(ops) <> 0 or cardinality(vals) <> 1 then return null; end if;
        return trim_scale(vals[1]);
      else
        ops := ops || t;
        zhdem := true;
      end if;
    end if;
  end loop;
exception when others then
  return null;
end $$;

-- Верный ответ примера нормальной записью. Уравнение Виета с двумя
-- корнями (v пустой, d = [a, b, c]) — корни по возрастанию через «;»;
-- остальное — значение выражения. null — пример посчитать нельзя.
create or replace function public.dz2_ustnyy_otvet(p_priyom text, p_d text[], p_v text, p_expr text)
returns text
language plpgsql immutable set search_path = ''
as $$
declare
  a numeric;
  b numeric;
  c numeric;
  sd numeric[];
  r1 numeric[];
  r2 numeric[];
begin
  if p_priyom like 'vieta-%' and p_v is null then
    if cardinality(p_d) <> 3 then return null; end if;
    a := p_d[1]::numeric;
    b := p_d[2]::numeric;
    c := p_d[3]::numeric;
    if a = 0 then return null; end if;
    sd := public.dz2_ustnyy_primenit('sqrt', array[b * b - 4 * a * c]);
    if sd is null then return null; end if;
    r1 := public.dz2_ustnyy_primenit('/', array[-b - sd[1], 2 * a]);
    r2 := public.dz2_ustnyy_primenit('/', array[-b + sd[1], 2 * a]);
    if r1 is null or r2 is null then return null; end if;
    return public.normalize_ege_answer(trim_scale(least(r1[1], r2[1]))::text) || ';'
        || public.normalize_ege_answer(trim_scale(greatest(r1[1], r2[1]))::text);
  end if;
  return public.normalize_ege_answer(trim_scale(public.dz2_ustnyy_vychislit(p_expr))::text);
exception when others then
  return null;
end $$;

-- Верно ли: у двух корней порядок ввода не важен.
create or replace function public.dz2_ustnyy_verno(p_otvet text, p_vvod text)
returns boolean
language sql immutable set search_path = ''
as $$
  select case
    when p_otvet is null or p_vvod is null then false
    when position(';' in p_otvet) > 0 then
      coalesce((select array_agg(x order by x::numeric)
                  from unnest(string_to_array(p_vvod, ';')) y,
                       lateral public.normalize_ege_answer(y) x)
               = (select array_agg(x order by x::numeric) from unnest(string_to_array(p_otvet, ';')) x), false)
    else public.normalize_ege_answer(p_vvod) is not distinct from p_otvet end
$$;

/* ── Ученик: подход устного счёта ──────────────────────────────── */

-- p: {id, rezhim: 'seriya'|'vremya', sek, primery: [{priyom, d, v?, expr, vvod, ms}]}.
-- Верные считает база. Подход с тем же id второй раз не засчитывается.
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
  v_need int;
  v_plus int;
  v_sek int;
  v_verno int;
  v_vsego int;
  v_why text;
  v_old public.homework2_ustnyy_podhody;
  x jsonb;
  k int := 0;
  v_otvet text;
  v_vvod text;
begin
  select * into it from public.homework2_items where id = p_item;
  select * into h from public.homework2 where id = it.homework_id;
  select * into r from public.homework2_recipients where homework_id = it.homework_id and user_id = v_uid for update;
  if v_uid is null or it.id is null or r.user_id is null or not public.dz2_vidno(h) or it.kind <> 'ustnyy' then
    raise exception 'not_your_task' using errcode = 'insufficient_privilege';
  end if;
  if not public.can_save_progress(v_uid) then
    raise exception 'progress_not_allowed' using errcode = 'insufficient_privilege';
  end if;

  if p is null or jsonb_typeof(p) <> 'object' or octet_length(p::text) > 131072
     or coalesce(p ->> 'id', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     or coalesce(p ->> 'rezhim', '') not in ('seriya', 'vremya')
     or coalesce(p ->> 'sek', '') !~ '^[0-9]{1,5}$'
     or jsonb_typeof(p -> 'primery') <> 'array' or jsonb_array_length(p -> 'primery') > 500 then
    raise exception 'bad_podhod: подход записан неверно' using errcode = 'check_violation';
  end if;
  v_id := (p ->> 'id')::uuid;

  -- Повтор (сбой сети после записи): уже засчитано.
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

  for x in select * from jsonb_array_elements(p -> 'primery') loop
    k := k + 1;
    if jsonb_typeof(x) <> 'object'
       or not (it.spec -> 'priyomy') ? coalesce(x ->> 'priyom', '')
       or jsonb_typeof(x -> 'd') <> 'array' or jsonb_array_length(x -> 'd') not between 1 and 4
       or exists (select 1 from jsonb_array_elements(x -> 'd') e
                   where jsonb_typeof(e) <> 'string' or (e #>> '{}') !~ '^-?[0-9]{1,15}(\.[0-9]{1,15})?$')
       or (x ? 'v' and jsonb_typeof(x -> 'v') <> 'null'
           and (jsonb_typeof(x -> 'v') <> 'string' or length(x ->> 'v') not between 1 and 10))
       or jsonb_typeof(x -> 'expr') <> 'string' or length(x ->> 'expr') not between 1 and 120
       or (x ->> 'expr') !~ '^([0-9.+*/^() -]|sqrt)+$'
       or jsonb_typeof(x -> 'vvod') <> 'string' or length(x ->> 'vvod') > 40
       or coalesce(x ->> 'ms', '') !~ '^[0-9]{1,6}$' or (x ->> 'ms')::int > 600000 then
      raise exception 'bad_podhod: пример % записан неверно', k using errcode = 'check_violation';
    end if;
  end loop;

  insert into public.homework2_ustnyy_podhody (id, item_id, homework_id, user_id, rezhim, uroven, sek, verno, vsego)
  values (v_id, p_item, it.homework_id, v_uid, p ->> 'rezhim', coalesce((it.spec ->> 'uroven')::smallint, 1),
          least((p ->> 'sek')::int, 3600), 0, 0);
  k := 0;

  for x in select * from jsonb_array_elements(p -> 'primery') loop
    k := k + 1;
    v_otvet := public.dz2_ustnyy_otvet(x ->> 'priyom', array(select jsonb_array_elements_text(x -> 'd')),
                                       nullif(x ->> 'v', ''), x ->> 'expr');
    v_vvod := x ->> 'vvod';
    insert into public.homework2_ustnyy_primery (podhod_id, user_id, pos, priyom, d, v, expr, otvet, vvod, verno, ms)
    values (v_id, v_uid, k, x ->> 'priyom', array(select jsonb_array_elements_text(x -> 'd')),
            nullif(x ->> 'v', ''), x ->> 'expr', v_otvet, v_vvod,
            public.dz2_ustnyy_verno(v_otvet, v_vvod), (x ->> 'ms')::int);
  end loop;

  select count(*) filter (where verno), count(*) into v_verno, v_vsego
    from public.homework2_ustnyy_primery where podhod_id = v_id;
  v_sek := least((p ->> 'sek')::int, 3600);
  v_need := public.dz2_ustnyy_need(it.spec);
  v_plus := case when it.spec ->> 'cel' = 'vremya' then v_sek else least(v_verno, 500) end;

  update public.homework2_ustnyy_podhody set verno = v_verno, vsego = v_vsego, plus = v_plus where id = v_id;
  insert into public.homework2_marks as m (item_id, user_id, homework_id, done, completed_at)
  values (p_item, v_uid, it.homework_id, least(v_plus, 3600), case when v_plus >= v_need then now() end)
  on conflict (item_id, user_id) do update set
    done = least(m.done + v_plus, 3600),
    completed_at = coalesce(m.completed_at, case when m.done + v_plus >= v_need then now() end);
  update public.homework2_recipients set started_at = coalesce(started_at, now())
   where homework_id = it.homework_id and user_id = v_uid;
  return public.dz2_progress(p_item, v_uid);
end $$;

/* ── Ученик: ответ на карточку ─────────────────────────────────── */

-- Карточка пройдена (знаю / не знаю). done — число разных карточек, как у dz2_mark.
create or replace function public.dz2_kartochka(p_item uuid, p_card text, p_znayu boolean)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  it public.homework2_items;
  h public.homework2;
  r public.homework2_recipients;
  v_need int;
  v_n int;
  v_why text;
begin
  select * into it from public.homework2_items where id = p_item;
  select * into h from public.homework2 where id = it.homework_id;
  select * into r from public.homework2_recipients where homework_id = it.homework_id and user_id = v_uid;
  if v_uid is null or it.id is null or r.user_id is null or not public.dz2_vidno(h) or it.kind <> 'kartochki' then
    raise exception 'not_your_task' using errcode = 'insufficient_privilege';
  end if;
  if not public.can_save_progress(v_uid) then
    raise exception 'progress_not_allowed' using errcode = 'insufficient_privilege';
  end if;
  v_why := public.dz2_mozhno_reshat(h, r);
  if v_why is not null then
    raise exception '%', v_why using errcode = 'check_violation';
  end if;
  if p_card is null or p_card !~ '^[A-Za-z0-9_.:|@-]{1,80}$' or p_znayu is null then
    raise exception 'bad_card' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.homework2_kartochki where item_id = p_item and user_id = v_uid and card_id = p_card)
     and (select count(*) from public.homework2_kartochki where item_id = p_item and user_id = v_uid) >= 500 then
    raise exception 'too_many_cards' using errcode = 'check_violation';
  end if;
  insert into public.homework2_kartochki as k (item_id, user_id, homework_id, card_id, znayu, oshibok)
  values (p_item, v_uid, it.homework_id, p_card, p_znayu, case when p_znayu then 0 else 1 end)
  on conflict (item_id, user_id, card_id) do update set
    znayu = excluded.znayu, raz = least(k.raz + 1, 999),
    oshibok = least(k.oshibok + case when p_znayu then 0 else 1 end, 999), last_at = now();
  select count(*) into v_n from public.homework2_kartochki where item_id = p_item and user_id = v_uid;
  v_need := coalesce((it.spec ->> 'kartochek')::int, 1);
  insert into public.homework2_marks as m (item_id, user_id, homework_id, done, completed_at)
  values (p_item, v_uid, it.homework_id, least(v_n, 500), case when v_n >= v_need then now() end)
  on conflict (item_id, user_id) do update set
    done = greatest(m.done, least(v_n, 500)),
    completed_at = coalesce(m.completed_at, case when greatest(m.done, v_n) >= v_need then now() end);
  update public.homework2_recipients set started_at = coalesce(started_at, now())
   where homework_id = it.homework_id and user_id = v_uid;
  return public.dz2_progress(p_item, v_uid);
end $$;

/* ── Отчёт ─────────────────────────────────────────────────────── */

-- Кто смотрит отчёт ученика p_student по ДЗ p_id: 'uchitel' — владелец
-- ДЗ, 'uchenik' — сам ученик после сдачи (контрольную — после срока).
-- Иначе forbidden.
create or replace function public.dz2_otchet_dostup(p_id uuid, p_student uuid)
returns text
language plpgsql stable security definer set search_path = ''
as $$
declare
  h public.homework2;
  r public.homework2_recipients;
begin
  select * into h from public.homework2 where id = p_id;
  select * into r from public.homework2_recipients where homework_id = p_id and user_id = p_student;
  if auth.uid() is null or h.id is null or r.user_id is null then
    raise exception 'forbidden' using errcode = 'insufficient_privilege';
  end if;
  if h.tutor_id = auth.uid() then
    return 'uchitel';
  end if;
  if p_student <> auth.uid() or not public.dz2_vidno(h) then
    raise exception 'forbidden' using errcode = 'insufficient_privilege';
  end if;
  if r.submitted_at is null then
    raise exception 'not_submitted: подробности откроются после сдачи' using errcode = 'check_violation';
  end if;
  if h.kontrol and h.due_at is not null and h.due_at > now() then
    raise exception 'kontrol_due: подробности контрольной откроются после срока' using errcode = 'check_violation';
  end if;
  return 'uchenik';
end $$;

-- Весь отчёт одним запросом. Примеры устного счёта — отдельно, при
-- раскрытии подхода (dz2_ustnyy_primery).
create or replace function public.dz2_otchet(p_id uuid, p_student uuid default null)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_st uuid := coalesce(p_student, auth.uid());
  v_rol text := public.dz2_otchet_dostup(p_id, v_st);
  h public.homework2;
  r public.homework2_recipients;
begin
  select * into h from public.homework2 where id = p_id;
  select * into r from public.homework2_recipients where homework_id = p_id and user_id = v_st;
  return jsonb_strip_nulls(jsonb_build_object(
    'id', h.id, 'title', h.title, 'rol', v_rol, 'kontrol', h.kontrol, 'due_at', h.due_at,
    'hints_allowed', h.hints_allowed, 'attempts_limit', h.attempts_limit, 'solutions_when', h.solutions_when,
    'status', public.dz2_status(h, r), 'submitted_at', r.submitted_at, 'started_at', r.started_at,
    'uchenik', jsonb_build_object('id', v_st,
      'name', (select coalesce(case when v_rol = 'uchitel' then ts.alias end, p.display_name)
                 from public.profiles p
                 left join public.tutor_students ts on ts.tutor_id = h.tutor_id and ts.user_id = p.user_id
                where p.user_id = v_st)),
    'items', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
               'id', i.id, 'position', i.position, 'kind', i.kind, 'task_no', i.task_no,
               'uroven', i.uroven, 'baza_no', i.baza_no, 'title', i.title, 'spec', i.spec,
               'goal_kind', i.goal_kind, 'goal_n', i.goal_n,
               'progress', public.dz2_progress(i.id, v_st),
               'completed_at', (select m.completed_at from public.homework2_marks m
                                 where m.item_id = i.id and m.user_id = v_st),
               'tasks', case when i.kind in ('opornye', 'trenazher') then (
                 select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                          'id', t.id, 'position', t.position, 'kind', t.kind, 'task_ref', t.task_ref,
                          'question_html', t.question_html, 'risunok', t.risunok,
                          'answer_key', case when v_rol = 'uchitel'
                                               or public.dz2_reshenie_mozhno(h, coalesce(a.state, 'open'))
                                             then k.answer end,
                          'state', coalesce(a.state, 'open'), 'attempts', coalesce(a.attempts, 0),
                          'hint_steps', coalesce(a.hint_steps, 0), 'seconds', coalesce(a.seconds, 0),
                          'answers', a.entries, 'updated_at', a.updated_at))
                        order by t.position)
                   from public.homework2_tasks t
                   join public.homework2_keys k on k.task_id = t.id
                   left join public.homework2_answers a on a.task_id = t.id and a.user_id = v_st
                  where t.item_id = i.id
                    and (case when h.individual then t.student_id = v_st else t.student_id is null end)) end,
               'variant', case when i.kind = 'variant' then (
                 select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                          'id', va.id, 'variant', va.variant, 'started_at', va.started_at,
                          'finished_at', va.finished_at, 'late', va.late, 'primary', va.primary_score,
                          'max', va.max_score, 'seconds', va.seconds,
                          'tasks', case when va.finished_at is not null then (
                            select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                                     'position', wt.position, 'ege_no', wt.ege_no, 'points', wt.points,
                                     'statement', wt.statement,
                                     'answer', an.first_answer, 'right', coalesce(an.first_right, false),
                                     'second', an.second_answer, 'second_right', an.second_right,
                                     'hinted', an.hinted, 'seconds', an.seconds, 'key', wk.answer))
                                   order by wt.position)
                              from public.variant_work_tasks wt
                              join public.variant_work_keys wk
                                on wk.work_id = wt.work_id and wk.variant = wt.variant and wk.position = wt.position
                              left join public.variant_answers an
                                on an.attempt_id = va.id and an.position = wt.position
                             where wt.work_id = va.work_id and wt.variant = va.variant) end))
                        order by va.started_at)
                   from public.variant_attempts va
                  where va.work_id = i.variant_work_id and va.user_id = v_st) end,
               'kartochki', case when i.kind = 'kartochki' then (
                 select jsonb_agg(jsonb_build_object('card_id', kc.card_id, 'znayu', kc.znayu, 'raz', kc.raz,
                                                     'oshibok', kc.oshibok, 'last_at', kc.last_at)
                                  order by kc.first_at)
                   from public.homework2_kartochki kc where kc.item_id = i.id and kc.user_id = v_st) end,
               'ustnyy', case when i.kind = 'ustnyy' then jsonb_build_object(
                 'podhody', coalesce((
                   select jsonb_agg(jsonb_build_object('id', ph.id, 'created_at', ph.created_at,
                                                       'rezhim', ph.rezhim, 'uroven', ph.uroven, 'sek', ph.sek,
                                                       'verno', ph.verno, 'vsego', ph.vsego)
                                    order by ph.created_at desc)
                     from public.homework2_ustnyy_podhody ph where ph.item_id = i.id and ph.user_id = v_st), '[]'),
                 'priyomy', coalesce((
                   select jsonb_agg(jsonb_build_object('priyom', q.priyom, 'vsego', q.vsego, 'oshibok', q.oshibok)
                                    order by q.oshibok desc, q.vsego desc, q.priyom)
                     from (select pr.priyom, count(*) as vsego, count(*) filter (where not pr.verno) as oshibok
                             from public.homework2_ustnyy_primery pr
                             join public.homework2_ustnyy_podhody ph on ph.id = pr.podhod_id
                            where ph.item_id = i.id and ph.user_id = v_st
                            group by pr.priyom) q), '[]'),
                 -- Засчитано подходами, у которых подробностей нет (до этой миграции).
                 'bez_podrobnostey', greatest(0,
                   coalesce((select m.done from public.homework2_marks m where m.item_id = i.id and m.user_id = v_st), 0)
                   - coalesce((select sum(ph.plus) from public.homework2_ustnyy_podhody ph
                                where ph.item_id = i.id and ph.user_id = v_st), 0))) end))
             order by i.position)
        from public.homework2_items i where i.homework_id = p_id), '[]'::jsonb)));
end $$;

-- Примеры одного подхода устного счёта — по порядку.
create or replace function public.dz2_ustnyy_primery(p_podhod uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  ph public.homework2_ustnyy_podhody;
begin
  select * into ph from public.homework2_ustnyy_podhody where id = p_podhod;
  if ph.id is null then
    raise exception 'forbidden' using errcode = 'insufficient_privilege';
  end if;
  perform public.dz2_otchet_dostup(ph.homework_id, ph.user_id);
  return coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
             'pos', pr.pos, 'priyom', pr.priyom, 'd', to_jsonb(pr.d), 'v', pr.v, 'expr', pr.expr,
             'otvet', pr.otvet, 'vvod', pr.vvod, 'verno', pr.verno, 'ms', pr.ms))
           order by pr.pos)
      from public.homework2_ustnyy_primery pr where pr.podhod_id = p_podhod), '[]'::jsonb);
end $$;

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function public.dz2_ustnyy_prioritet(text), public.dz2_ustnyy_primenit(text, numeric[]),
  public.dz2_ustnyy_vychislit(text), public.dz2_ustnyy_otvet(text, text[], text, text),
  public.dz2_ustnyy_verno(text, text), public.dz2_otchet_dostup(uuid, uuid)
  from public, anon, authenticated;
revoke execute on function public.dz2_ustnyy_podhod(uuid, jsonb), public.dz2_kartochka(uuid, text, boolean),
  public.dz2_otchet(uuid, uuid), public.dz2_ustnyy_primery(uuid)
  from public, anon;
grant execute on function public.dz2_ustnyy_podhod(uuid, jsonb), public.dz2_kartochka(uuid, text, boolean),
  public.dz2_otchet(uuid, uuid), public.dz2_ustnyy_primery(uuid)
  to authenticated;
