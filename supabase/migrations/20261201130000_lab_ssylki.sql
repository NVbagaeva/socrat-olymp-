-- Короткие ссылки на доску математической лаборатории.
--
-- «Поделиться» кладёт всю доску в адрес: с картинкой или сотней линий
-- ссылка вырастает до тысяч знаков, и мессенджеры её обрезают. Вошедший
-- пользователь теперь может сохранить снимок доски на сервере и отправить
-- короткую ссылку budetege.ru/lab/?s=<код>.
--
-- Снимок — копия доски на момент нажатия: дальнейшие правки в него не
-- попадают. Открыть его может любой, у кого есть ссылка, — в том числе
-- без входа. Это ЕДИНСТВЕННОЕ исключение из правила «аноним не вызывает
-- ни одной функции» (supabase/tests/rls.test.sql, infra/lite/bin/restore.sh):
--   · сама таблица анониму закрыта, перебрать или перечислить снимки нельзя;
--   · lab_share_get(код) отдаёт один снимок по точному коду и только читает;
--   · код — 16 случайных знаков (64 бита), его выдаёт база, не клиент.
-- Создаёт и удаляет снимки только вошедший владелец.

create table public.lab_shares (
  code text primary key
    default left(md5(gen_random_uuid()::text || gen_random_uuid()::text), 16)
    check (code ~ '^[0-9a-f]{16}$'),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 120),
  board jsonb not null check (jsonb_typeof(board) = 'object' and octet_length(board::text) <= 6000000),
  created_at timestamptz not null default now()
);
comment on table public.lab_shares is
  'Снимки досок лаборатории для коротких ссылок: читаются по коду через lab_share_get.';
create index lab_shares_user_created on public.lab_shares (user_id, created_at desc);

-- Код и владельца назначает база: что бы ни прислал клиент.
-- Не больше 300 снимков на аккаунт: самые старые сверх предела уходят,
-- чтобы «Поделиться» не упиралось в стену посреди урока.
create or replace function public.prepare_lab_share()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.code := left(md5(gen_random_uuid()::text || gen_random_uuid()::text), 16);
  new.user_id := auth.uid();
  new.created_at := now();
  delete from public.lab_shares s
   where s.user_id = new.user_id
     and s.code in (select o.code from public.lab_shares o
                     where o.user_id = new.user_id
                     order by o.created_at desc, o.code offset 299);
  return new;
end $$;
create trigger lab_shares_prepare before insert on public.lab_shares
  for each row execute function public.prepare_lab_share();

alter table public.lab_shares enable row level security;
revoke all on public.lab_shares from anon, authenticated;
-- Снимок не меняется: только создать, увидеть свои, удалить.
grant select, insert, delete on public.lab_shares to authenticated;
create policy lab_shares_read_own on public.lab_shares for select to authenticated
  using (user_id = auth.uid());
create policy lab_shares_insert_own on public.lab_shares for insert to authenticated
  with check (user_id = auth.uid());
create policy lab_shares_delete_own on public.lab_shares for delete to authenticated
  using (user_id = auth.uid());

-- Снимок по коду: и вошедшему, и гостю. Нет такого кода — null.
create or replace function public.lab_share_get(p_code text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select s.board from public.lab_shares s
   where p_code ~ '^[0-9a-f]{16}$' and s.code = p_code
$$;
comment on function public.lab_share_get(text) is
  'Снимок доски по коду короткой ссылки. Единственная функция, открытая анониму.';

revoke execute on function public.prepare_lab_share() from public, anon, authenticated;
revoke execute on function public.lab_share_get(text) from public;
grant execute on function public.lab_share_get(text) to anon, authenticated;
