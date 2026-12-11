-- Раздел «Пользователи» в кабинете администратора (/admin/polzovateli/):
-- все зарегистрированные и когда каждый последний раз заходил.
--
-- 1. profiles.last_seen_at — когда человек последний раз открывал сайт,
--    будучи вошедшим. Пишет его сам браузер через touch_last_seen() — не
--    чаще раза в 10 минут (проверка и в браузере, и здесь).
-- 2. admin_polzovateli() — список для администратора сайта: имя, почта,
--    роль, регистрация, последний заход. «Последний заход» — самое позднее
--    из last_seen_at и auth.users.last_sign_in_at (вход паролем или
--    ссылкой): у тех, кто ещё не открывал сайт после этой миграции, дата
--    берётся из входа.

alter table public.profiles add column if not exists last_seen_at timestamptz;

comment on column public.profiles.last_seen_at is
  'Последний раз открывал сайт, будучи вошедшим (touch_last_seen, не чаще раза в 10 минут).';

/* ── Отметка «был на сайте» ───────────────────────────────────── */

create or replace function public.touch_last_seen()
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  update public.profiles
     set last_seen_at = now()
   where user_id = auth.uid()
     and (last_seen_at is null or last_seen_at < now() - interval '10 minutes');
end $$;

revoke execute on function public.touch_last_seen() from public, anon;
grant execute on function public.touch_last_seen() to authenticated;

/* ── Список для администратора сайта ──────────────────────────── */

create or replace function public.admin_polzovateli()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'tolko_admin' using errcode = 'insufficient_privilege';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
             'id', p.user_id,
             'imya', p.display_name,
             'email', u.email,
             'rol', p.role,
             'klass', p.grade,
             'zaregistrirovan', p.created_at,
             'pochta_podtverzhdena', u.email_confirmed_at is not null,
             'posledniy_zahod', nullif(greatest(coalesce(p.last_seen_at, '-infinity'),
                                                coalesce(u.last_sign_in_at, '-infinity')),
                                       '-infinity'::timestamptz)
           )) order by greatest(coalesce(p.last_seen_at, '-infinity'),
                                coalesce(u.last_sign_in_at, '-infinity')) desc,
                       p.created_at desc)
      from public.profiles p
      join auth.users u on u.id = p.user_id
  ), '[]'::jsonb);
end $$;

revoke execute on function public.admin_polzovateli() from public, anon;
grant execute on function public.admin_polzovateli() to authenticated;
