-- Третья галочка регистрации (docs/registraciya.md, docs/pisma.md):
-- «Хочу получать письма о подготовке к ЕГЭ». Необязательная, по умолчанию
-- снята. Отметил — согласие на письма пишется так же, как из формы
-- лид-магнита: строка в leads (место «registraciya», редакция документов,
-- время и IP), без письма с вариантом и без серии. По этой строке
-- рассыльщик понимает, что зарегистрированному можно писать
-- («пробная потрачена», …_pisma.sql). Отозвать — «Отписаться» в любом
-- письме.

create or replace function public.pisma_soglasie_registraciya()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_ip inet;
  v_email text := lower(new.email);
begin
  if coalesce(meta ->> 'accept_pisma', '') <> 'true' or v_email is null then
    return new;
  end if;
  begin
    select ip into v_ip from auth_hooks.signup_ips
     where email = v_email and seen_at > now() - interval '10 minutes';
    insert into public.leads (email, rol, mesto, soglasie_versiya, ip)
    values (v_email,
            case meta ->> 'role' when 'student' then 'uchenik' else 'uchitel' end,
            'registraciya', public.current_documents_version(), v_ip)
    on conflict (email) do update
      set soglasie_versiya = excluded.soglasie_versiya, soglasie_at = now(),
          ip = excluded.ip, mesto = excluded.mesto, otpiska_at = null;
    delete from public.pisma_stop where email = v_email;
  exception when others then
    -- Согласие на письма не должно срывать регистрацию.
    raise warning 'pisma_soglasie_registraciya: %', sqlerrm;
  end;
  return new;
end $$;

create trigger auth_users_pisma_soglasie after insert on auth.users
  for each row execute function public.pisma_soglasie_registraciya();

revoke execute on function public.pisma_soglasie_registraciya() from public, anon, authenticated;
