-- Сверка оплат с Robokassa (docs/tarify-oplata.md, «Сверка»).
--
-- Доступ включает уведомление Robokassa на Result URL. Если оно не
-- дошло (неверный адрес в настройках магазина, сервер был недоступен),
-- человек заплатил, а доступа нет. Страховка: рассыльщик сам спрашивает
-- Robokassa (OpStateExt) про неоплаченные счета последних 7 дней и
-- проводит оплаченные той же oplata_provesti.
--
-- Как часто спрашивать: первый час после создания счёта — раз в 2 минуты,
-- до суток — раз в 15 минут, дальше — раз в 2 часа.

alter table public.platezhi add column if not exists sverka_at timestamptz;
comment on column public.platezhi.sverka_at is 'Когда рассыльщик последний раз спрашивал Robokassa о счёте (сверка).';

create or replace function public.oplata_na_sverku(p_limit int default 20)
returns table (inv bigint, summa numeric)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r record;
begin
  for r in
    select p.id, p.summa
      from public.platezhi p
     where p.status = 'sozdan'
       and p.created_at > now() - interval '7 days'
       and p.created_at < now() - interval '1 minute'
       and (p.sverka_at is null
            or p.sverka_at < now() - case
                 when p.created_at > now() - interval '1 hour' then interval '2 minutes'
                 when p.created_at > now() - interval '1 day' then interval '15 minutes'
                 else interval '2 hours' end)
     order by p.sverka_at nulls first, p.created_at desc
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of p skip locked
  loop
    update public.platezhi set sverka_at = now() where id = r.id;
    inv := r.id;
    summa := r.summa;
    return next;
  end loop;
end $$;

revoke all on function public.oplata_na_sverku(int) from public, anon, authenticated;
grant execute on function public.oplata_na_sverku(int) to service_role;
