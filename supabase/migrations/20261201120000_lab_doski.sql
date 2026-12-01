-- Доски математической лаборатории в аккаунте.
--
-- До сих пор «Мои доски» жили только в браузере (IndexedDB): сменили
-- устройство или почистили браузер — досок нет. Вошедший пользователь
-- теперь сохраняет доску в свой аккаунт и открывает её с любого
-- устройства. Гость работает как раньше — в браузере.
--
-- Доска хранится целиком, одним JSON (тот же формат, что в файле
-- .lab.json и в ссылке «Поделиться»): объекты, вид, настройки. Картинки
-- внутри — как dataURL, поэтому предел размера щедрый, но конечный.
-- Читает и меняет доску только её владелец; анониму таблица закрыта.

create table public.lab_boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 120),
  -- Сколько объектов на доске: для списка «Мои доски», чтобы не читать сами доски.
  items_count integer not null default 0 check (items_count >= 0),
  board jsonb not null check (jsonb_typeof(board) = 'object' and octet_length(board::text) <= 6000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.lab_boards is
  'Доски математической лаборатории, сохранённые в аккаунт: вся доска одним JSON.';
create index lab_boards_user_updated on public.lab_boards (user_id, updated_at desc);

-- Не больше 200 досок на аккаунт: при пределе в 6 МБ на доску это потолок места.
create or replace function public.check_lab_boards_limit()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.lab_boards where user_id = new.user_id) >= 200 then
    raise exception 'lab_boards_full: в аккаунте не больше 200 досок' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger lab_boards_limit before insert on public.lab_boards
  for each row execute function public.check_lab_boards_limit();

create or replace function public.touch_lab_board()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger lab_boards_touch before update on public.lab_boards
  for each row execute function public.touch_lab_board();

alter table public.lab_boards enable row level security;
revoke all on public.lab_boards from anon, authenticated;
grant select, insert, delete on public.lab_boards to authenticated;
-- Владелец строки и время создания не меняются; меняется сама доска.
grant update (title, items_count, board) on public.lab_boards to authenticated;
create policy lab_boards_read_own on public.lab_boards for select to authenticated
  using (user_id = auth.uid());
create policy lab_boards_insert_own on public.lab_boards for insert to authenticated
  with check (user_id = auth.uid());
create policy lab_boards_update_own on public.lab_boards for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy lab_boards_delete_own on public.lab_boards for delete to authenticated
  using (user_id = auth.uid());

revoke execute on function public.check_lab_boards_limit() from public, anon, authenticated;
revoke execute on function public.touch_lab_board() from public, anon, authenticated;
