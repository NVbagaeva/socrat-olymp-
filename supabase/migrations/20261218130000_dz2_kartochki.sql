-- Карточки в ДЗ: какие карточки ученик прошёл и что ответил (отчёт
-- «Посмотреть подробнее»).
--
-- До этой миграции база знала только число пройденных карточек
-- (dz2_mark, homework2_marks.done); какие и «знаю / не знаю» — только
-- localStorage ученика (app/src/lib/dz2/otmetka.ts). Теперь вкладка
-- «Карточки», открытая из ДЗ, после каждого ответа зовёт
-- dz2_kartochka: карточка, ответ и её текст, как его видел ученик
-- (простым текстом, для отчёта). done = число разных карточек — считает
-- база, как раньше считал браузер. Один фоновый запрос на ответ, решение
-- не ждёт его.
--
-- dz2_mark остаётся (старые вкладки, сервер без этой миграции).
-- Подробности копятся с момента миграции (флаг dz_kartochki_podrobno_s).
-- Ученик пишет только через функцию, учитель читает только через
-- функции отчёта (20261218140000_dz2_otchet.sql).

insert into public.kabinet_flags (key, value)
values ('dz_kartochki_podrobno_s', to_jsonb(now()))
on conflict (key) do nothing;

create table public.homework2_kartochki (
  item_id uuid not null references public.homework2_items (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  homework_id uuid not null,
  card_id text not null check (card_id ~ '^[A-Za-z0-9:_.-]{1,80}$'),
  -- Текст лицевой стороны, как его видел ученик (формулы — словами).
  tekst text check (length(tekst) <= 300),
  znayu smallint not null default 0 check (znayu between 0 and 1000),
  ne_znayu smallint not null default 0 check (ne_znayu between 0 and 1000),
  -- Последний ответ: знаю или нет.
  posledniy boolean not null,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  primary key (item_id, user_id, card_id),
  foreign key (homework_id, user_id) references public.homework2_recipients (homework_id, user_id) on delete cascade
);
comment on table public.homework2_kartochki is
  'Ответы на карточки в ДЗ: пишет dz2_kartochka, читают функции отчёта.';

alter table public.homework2_kartochki enable row level security;
revoke all on public.homework2_kartochki from anon, authenticated;

-- Ответ на карточку элемента ДЗ: записать и пересчитать done.
create or replace function public.dz2_kartochka(p_item uuid, p_card text, p_znayu boolean, p_tekst text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  it public.homework2_items;
  h public.homework2;
  r public.homework2_recipients;
  v_need int;
  v_done int;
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
  if p_card is null or p_card !~ '^[A-Za-z0-9:_.-]{1,80}$' or p_znayu is null then
    raise exception 'bad_kartochka: карточка записана неверно' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.homework2_kartochki where item_id = p_item and user_id = v_uid and card_id = p_card)
     and (select count(*) from public.homework2_kartochki where item_id = p_item and user_id = v_uid) >= 500 then
    raise exception 'too_many: в элементе больше 500 карточек' using errcode = 'check_violation';
  end if;

  insert into public.homework2_kartochki as k (item_id, user_id, homework_id, card_id, tekst, znayu, ne_znayu, posledniy)
  values (p_item, v_uid, it.homework_id, p_card, left(nullif(trim(p_tekst), ''), 300),
          case when p_znayu then 1 else 0 end, case when p_znayu then 0 else 1 end, p_znayu)
  on conflict (item_id, user_id, card_id) do update set
    znayu = least(k.znayu + case when p_znayu then 1 else 0 end, 1000),
    ne_znayu = least(k.ne_znayu + case when p_znayu then 0 else 1 end, 1000),
    posledniy = p_znayu,
    tekst = coalesce(excluded.tekst, k.tekst),
    last_at = now();

  v_need := coalesce((it.spec ->> 'kartochek')::int, 1);
  select count(*) into v_done from public.homework2_kartochki where item_id = p_item and user_id = v_uid;
  insert into public.homework2_marks as m (item_id, user_id, homework_id, done, completed_at)
  values (p_item, v_uid, it.homework_id, least(v_done, 500), case when v_done >= v_need then now() end)
  on conflict (item_id, user_id) do update set
    done = greatest(m.done, excluded.done), completed_at = coalesce(m.completed_at, excluded.completed_at);
  update public.homework2_recipients set started_at = coalesce(started_at, now())
   where homework_id = it.homework_id and user_id = v_uid;
  return public.dz2_progress(p_item, v_uid);
end $$;

revoke execute on function public.dz2_kartochka(uuid, text, boolean, text) from public, anon;
grant execute on function public.dz2_kartochka(uuid, text, boolean, text) to authenticated;
