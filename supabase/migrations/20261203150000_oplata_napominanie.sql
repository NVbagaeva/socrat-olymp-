-- Шаг 4 (docs/funnel-audit.md, docs/tarify-oplata.md): брошенная оплата.
--
-- Человек создал счёт и ушёл в Robokassa, а через час оплаты всё нет —
-- одно письмо «Оплата не завершена» со ссылкой вернуться к оплате.
-- Письмо шлёт рассыльщик (infra/lite/notifier, prohodOplata), очередь
-- держит база:
--   • только последний счёт человека, созданный от часа до двух суток
--     назад, и только если после него ничего не оплачено;
--   • одно письмо на счёт и не больше одного в неделю на человека;
--   • почта подтверждена (без неё счёт и не создать, но адрес могли
--     сменить);
--   • при выдаче письма — событие воронки payment_fail
--     (props.vid = 'brosheno'), в отличие от возврата на /oplata/oshibka/.

alter table public.platezhi
  add column napominanie_at timestamptz,
  add column napominanie_povtor_s timestamptz;
comment on column public.platezhi.napominanie_at is
  'Когда письмо «Оплата не завершена» отдано рассыльщику; null — не отдавалось.';

create index platezhi_napominanie on public.platezhi (created_at)
  where status = 'sozdan' and napominanie_at is null;

-- Рассыльщик: счета, по которым пора напомнить. Помечает их сразу.
create or replace function public.oplata_napominaniya_zabrat(p_limit int default 20)
returns table (inv bigint, user_id uuid, email text, tarif text, srok text, summa numeric)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r record;
begin
  for r in
    select p.id, p.user_id, p.tarif, p.srok, p.summa, p.napominanie_povtor_s, u.email
      from public.platezhi p
      join auth.users u on u.id = p.user_id
     where p.status = 'sozdan'
       and p.napominanie_at is null
       and p.created_at <= now() - interval '1 hour'
       and p.created_at > now() - interval '2 days'
       and (p.napominanie_povtor_s is null or p.napominanie_povtor_s <= now())
       and public.pochta_podtverzhdena(p.user_id)
       -- Последний счёт человека.
       and not exists (select 1 from public.platezhi q
                        where q.user_id = p.user_id and q.created_at > p.created_at)
       -- После него ничего не оплачено (в том числе по другому счёту).
       and not exists (select 1 from public.platezhi q
                        where q.user_id = p.user_id and q.status = 'oplachen'
                          and q.oplachen_at >= p.created_at)
       -- Не чаще раза в неделю.
       and not exists (select 1 from public.platezhi q
                        where q.user_id = p.user_id and q.napominanie_at > now() - interval '7 days')
     order by p.created_at
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of p skip locked
  loop
    update public.platezhi set napominanie_at = now() where id = r.id;
    if r.napominanie_povtor_s is null then
      perform public.events_server(r.user_id, 'payment_fail',
        jsonb_build_object('inv', r.id, 'vid', 'brosheno'));
    end if;
    inv := r.id;
    user_id := r.user_id;
    email := r.email;
    tarif := r.tarif;
    srok := r.srok;
    summa := r.summa;
    return next;
  end loop;
end $$;

-- Итог отправки: временный сбой почты — повтор через 15 минут.
create or replace function public.oplata_napominanie_itog(p_inv bigint, p_povtor boolean)
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.platezhi
     set napominanie_at = null,
         napominanie_povtor_s = now() + interval '15 minutes'
   where id = p_inv and p_povtor and status = 'sozdan'
$$;

revoke execute on function public.oplata_napominaniya_zabrat(int),
  public.oplata_napominanie_itog(bigint, boolean) from public, anon, authenticated;
grant execute on function public.oplata_napominaniya_zabrat(int),
  public.oplata_napominanie_itog(bigint, boolean) to service_role;
