-- Подтверждение почты кодом (docs/registraciya.md). В письме рядом со
-- ссылкой — код из 6 цифр: его можно ввести на сайте в плашке «Подтвердите
-- почту», не переходя по ссылке (письмо открыто на телефоне, ссылку режет
-- почтовый клиент и т. п.). Ссылка работает как прежде.
--
-- Код живёт сутки и действует только для своего аккаунта; на письмо —
-- 5 попыток, новое письмо выдаёт новый код и сбрасывает попытки. В базе —
-- только sha256 кода, как и у токена ссылки.

alter table public.pochta
  add column kod_hash text,
  add column kod_popytok smallint not null default 0;

-- Рассыльщику: то же, что раньше, плюс код. Тип ответа меняется — функцию
-- пересоздаём; рассыльщик читает поля по имени, лишнее поле ему не мешает.
drop function public.pochta_zabrat(int);
create function public.pochta_zabrat(p_limit int default 20)
returns table (user_id uuid, email text, token text, kod text)
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  v_token text;
  v_kod text;
  v_den date := (now() at time zone 'Europe/Moscow')::date;
begin
  for r in
    select p.user_id, p.email
      from public.pochta p
     where p.podtverzhdena_at is null
       and p.pismo_nuzhno_s is not null and p.pismo_nuzhno_s <= now()
       and not (p.pisem_den = v_den and p.pisem_n >= 5)
     order by p.pismo_nuzhno_s
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of p skip locked
  loop
    v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    -- 6 цифр из криптостойкого генератора (gen_random_uuid — v4).
    v_kod := lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint
                   % 1000000)::text, 6, '0');
    update public.pochta p
       set token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex'),
           kod_hash = encode(sha256(convert_to(v_kod, 'UTF8')), 'hex'),
           kod_popytok = 0,
           letter_sent_at = now(),
           pismo_nuzhno_s = null,
           pisem_n = case when p.pisem_den = v_den then p.pisem_n + 1 else 1 end,
           pisem_den = v_den
     where p.user_id = r.user_id;
    user_id := r.user_id;
    email := r.email;
    token := v_token;
    kod := v_kod;
    return next;
  end loop;
end $$;

-- Код из письма, введённый на сайте вошедшим.
create or replace function public.pochta_kod(p_kod text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v public.pochta;
  v_kod text := regexp_replace(coalesce(p_kod, ''), '\D', '', 'g');
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = 'insufficient_privilege';
  end if;
  select * into v from public.pochta where user_id = auth.uid() for update;
  if not found then
    raise exception 'bad_kod: код не подошёл' using errcode = 'check_violation';
  end if;
  if public.pochta_podtverzhdena(auth.uid()) then
    return jsonb_build_object('ok', true, 'uzhe', true);
  end if;
  if v.kod_hash is null or v.letter_sent_at is null or v.letter_sent_at <= now() - interval '1 day' then
    raise exception 'kod_ustarel: код устарел — отправьте письмо ещё раз' using errcode = 'check_violation';
  end if;
  if v.kod_popytok >= 5 then
    raise exception 'too_many_kod: слишком много попыток — отправьте письмо ещё раз' using errcode = 'check_violation';
  end if;
  if length(v_kod) <> 6 or encode(sha256(convert_to(v_kod, 'UTF8')), 'hex') <> v.kod_hash then
    update public.pochta set kod_popytok = kod_popytok + 1 where user_id = auth.uid();
    -- Попытка должна сохраниться, поэтому не исключение, а ответ.
    return jsonb_build_object('ok', false, 'oshibka', 'bad_kod', 'ostalos', greatest(0, 4 - v.kod_popytok));
  end if;
  update public.pochta
     set podtverzhdena_at = now(), token_hash = null, kod_hash = null, pismo_nuzhno_s = null
   where user_id = auth.uid();
  return jsonb_build_object('ok', true);
end $$;

-- Ссылка из письма гасит и код: подтверждение одно.
create or replace function public.pochta_podtverdit(p_token text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v public.pochta;
begin
  select * into v from public.pochta
   where token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
     and letter_sent_at > now() - interval '7 days'
   for update;
  if not found then
    raise exception 'bad_token: ссылка устарела или уже использована' using errcode = 'check_violation';
  end if;
  update public.pochta
     set podtverzhdena_at = now(), token_hash = null, kod_hash = null, pismo_nuzhno_s = null
   where user_id = v.user_id;
  return v.user_id;
end $$;

-- Для проверки здоровья сервера: сколько писем подтверждения за сутки
-- ушло и сколько ждут. Без адресов.
create or replace function public.pochta_svodka()
returns jsonb
language sql security definer set search_path = ''
as $$
  select jsonb_build_object(
    'registracij_24ch', (select count(*) from auth.users where created_at > now() - interval '1 day'),
    'pisem_24ch', (select count(*) from public.pochta where letter_sent_at > now() - interval '1 day'),
    'zhdut', (select count(*) from public.pochta
               where podtverzhdena_at is null and pismo_nuzhno_s is not null and pismo_nuzhno_s <= now()),
    'zhdut_davno', (select count(*) from public.pochta
               where podtverzhdena_at is null and pismo_nuzhno_s is not null
                 and pismo_nuzhno_s <= now() - interval '10 minutes'),
    'podtverzhdeno_24ch', (select count(*) from public.pochta where podtverzhdena_at > now() - interval '1 day'))
$$;

revoke execute on function public.pochta_zabrat(int), public.pochta_kod(text),
  public.pochta_podtverdit(text), public.pochta_svodka() from public, anon, authenticated;
grant execute on function public.pochta_zabrat(int), public.pochta_podtverdit(text) to service_role;
grant execute on function public.pochta_kod(text) to authenticated;
