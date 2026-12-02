-- Шаг 6 воронки (docs/funnel-audit.md, docs/pisma.md): письма по расписанию.
--
-- Очереди держит база, письма шлёт рассыльщик (infra/lite/notifier,
-- prohodPisma) — не синхронно, по проходам раз в минуту.
--
--   • Серия после лид-магнита: письмо 1 — сам вариант (…_lidy.sql), дальше
--     2–7 через 1, 2, 4, 6, 9 и 14 дней после первого. Только с 9 до 21 по
--     Москве; отписка — по ссылке в любом письме; оплатил тариф — серия
--     кончается.
--   • Брошенный чекаут через 24 часа — второе и последнее напоминание
--     (первое через час — …_oplata_napominanie.sql).
--   • Пробная генерация потрачена — в тот же день, один раз на аккаунт и
--     только тем, кто согласился на письма (оставил почту в форме
--     лид-магнита и не отписался): галочки согласия на рассылку при
--     регистрации нет.
--   • За 3 дня до конца оплаченных 30 дней — один раз на срок.
--
-- Отписка от писем аккаунта — pisma_stop (по адресу); подпись ссылки —
-- pisma_podpis, тем же секретом, что у отписки от уведомлений.

/* ── Общее ─────────────────────────────────────────────────────── */

-- Кому больше ничего, кроме служебного, не слать (нажал «Отписаться»).
create table public.pisma_stop (
  email text primary key check (email = lower(email)),
  at timestamptz not null default now()
);
-- Какие разовые письма уже ушли: вид и ключ (счёт, аккаунт, срок доступа).
create table public.pisma_otpravleny (
  vid text not null,
  klyuch text not null,
  sent_at timestamptz not null default now(),
  primary key (vid, klyuch)
);
alter table public.pisma_stop enable row level security;
alter table public.pisma_otpravleny enable row level security;
revoke all on public.pisma_stop, public.pisma_otpravleny from anon, authenticated;

create or replace function public.pisma_podpis(p_email text)
returns text
language sql stable security definer set search_path = ''
as $$
  select left(encode(sha256(convert_to(
           (select decrypted_secret from vault.decrypted_secrets where name = 'notify_secret')
           || ':pisma:' || lower(p_email), 'UTF8')), 'hex'), 32)
$$;

-- Сейчас дневное время по Москве: письма не будят по ночам. Проверки
-- базы ставят pisma.vsegda_den = 1, чтобы не зависеть от часов.
create or replace function public.pisma_den()
returns boolean
language sql stable set search_path = ''
as $$
  select coalesce(current_setting('pisma.vsegda_den', true), '') = '1'
      or extract(hour from now() at time zone 'Europe/Moscow') between 9 and 20
$$;

-- Платный доступ у адреса сейчас (тариф «Ученик» или «Учитель», не пробный).
create or replace function public.pisma_platit(p_email text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.tarify_dostup d join auth.users u on u.id = d.user_id
     where lower(u.email) = lower(p_email) and d.tarif in ('uchenik', 'repetitor')
       and d.nachalo <= now() and d.konets > now())
$$;

-- Отписка по ссылке из письма аккаунта (/pisma/otpiska рассыльщика).
create or replace function public.pisma_otpiska(p_email text, p_t text)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if p_email is null or p_t is null or length(p_t) <> 32 or p_t <> public.pisma_podpis(p_email) then
    raise exception 'bad_link' using errcode = 'check_violation';
  end if;
  insert into public.pisma_stop (email) values (lower(p_email)) on conflict do nothing;
  update public.leads set otpiska_at = coalesce(otpiska_at, now()), pismo_nuzhno_s = null
   where email = lower(p_email);
  return true;
end $$;

/* ── Серия после лид-магнита ───────────────────────────────────── */

alter table public.leads
  add column seriya_n smallint not null default 0 check (seriya_n between 0 and 7),
  add column seriya_start timestamptz,
  add column seriya_sled timestamptz;
create index leads_seriya on public.leads (seriya_sled) where seriya_sled is not null;

-- Через сколько дней после первого письма идёт письмо номер n.
create or replace function public.lead_seriya_den(n int)
returns int
language sql immutable
as $$ select case n when 2 then 1 when 3 then 2 when 4 then 4 when 5 then 6 when 6 then 9 when 7 then 14 end $$;

-- Первое письмо (вариант) ушло — серия началась. Повтор формы серию не
-- перезапускает.
create or replace function public.lead_seriya_start()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.letter_sent_at is not null and old.letter_sent_at is null and new.seriya_start is null then
    new.seriya_start := new.letter_sent_at;
    new.seriya_n := 1;
    new.seriya_sled := new.letter_sent_at + make_interval(days => public.lead_seriya_den(2));
  end if;
  return new;
end $$;
create trigger leads_seriya_start before update of letter_sent_at on public.leads
  for each row execute function public.lead_seriya_start();

-- Рассыльщик: письма серии, которым пора.
create or replace function public.lead_seriya_zabrat(p_limit int default 20)
returns table (id bigint, email text, rol text, nomer int, otpiska_t text)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r record;
begin
  if not public.pisma_den() then return; end if;
  for r in
    select l.id, l.email, l.rol, l.seriya_n, l.seriya_start, l.otpiska_t
      from public.leads l
     where l.seriya_sled is not null and l.seriya_sled <= now()
       and l.seriya_n between 1 and 6 and l.otpiska_at is null
     order by l.seriya_sled
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of l skip locked
  loop
    -- Отписался от писем аккаунта или уже платит — серия кончается.
    if exists (select 1 from public.pisma_stop s where s.email = r.email) or public.pisma_platit(r.email) then
      update public.leads set seriya_n = 7, seriya_sled = null where leads.id = r.id;
      continue;
    end if;
    update public.leads
       set seriya_n = r.seriya_n + 1,
           seriya_sled = case when r.seriya_n + 1 >= 7 then null
                              else r.seriya_start + make_interval(days => public.lead_seriya_den(r.seriya_n + 2)) end
     where leads.id = r.id;
    id := r.id;
    email := r.email;
    rol := r.rol;
    nomer := r.seriya_n + 1;
    otpiska_t := r.otpiska_t;
    return next;
  end loop;
end $$;

-- Итог: временный сбой почты — то же письмо через 15 минут.
create or replace function public.lead_seriya_itog(p_id bigint, p_nomer int, p_povtor boolean)
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.leads
     set seriya_n = p_nomer - 1, seriya_sled = now() + interval '15 minutes'
   where id = p_id and p_povtor and seriya_n = p_nomer and otpiska_at is null
$$;

/* ── Брошенный чекаут: через 24 часа ──────────────────────────── */

create or replace function public.oplata_napominaniya2_zabrat(p_limit int default 20)
returns table (inv bigint, user_id uuid, email text, tarif text, srok text, summa numeric, podpis text)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r record;
begin
  if not public.pisma_den() then return; end if;
  for r in
    select p.id, p.user_id, p.tarif, p.srok, p.summa, u.email
      from public.platezhi p
      join auth.users u on u.id = p.user_id
     where p.status = 'sozdan'
       and p.napominanie_at is not null
       and p.created_at <= now() - interval '24 hours'
       and p.created_at > now() - interval '3 days'
       and public.pochta_podtverzhdena(p.user_id)
       and not exists (select 1 from public.pisma_otpravleny o where o.vid = 'chekaut24' and o.klyuch = p.id::text)
       and not exists (select 1 from public.pisma_stop s where s.email = lower(u.email))
       and not exists (select 1 from public.platezhi q
                        where q.user_id = p.user_id and q.created_at > p.created_at)
       and not exists (select 1 from public.platezhi q
                        where q.user_id = p.user_id and q.status = 'oplachen'
                          and q.oplachen_at >= p.created_at)
     order by p.created_at
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of p skip locked
  loop
    insert into public.pisma_otpravleny (vid, klyuch) values ('chekaut24', r.id::text);
    inv := r.id;
    user_id := r.user_id;
    email := r.email;
    tarif := r.tarif;
    srok := r.srok;
    summa := r.summa;
    podpis := public.pisma_podpis(r.email);
    return next;
  end loop;
end $$;

/* ── Пробная генерация потрачена ──────────────────────────────── */

create or replace function public.probnaya_zabrat(p_limit int default 20)
returns table (user_id uuid, email text, rol text, nomer text, podpis text)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r record;
  v_den date := (now() at time zone 'Europe/Moscow')::date;
begin
  if not public.pisma_den() then return; end if;
  for r in
    select distinct on (e.user_id) e.user_id, e.props ->> 'nomer' as nomer, u.email, pr.role::text as role
      from public.events e
      join auth.users u on u.id = e.user_id
      left join public.profiles pr on pr.user_id = e.user_id
     where e.event = 'generation_trial_used'
       and e.user_id is not null
       and (e.ts at time zone 'Europe/Moscow')::date = v_den
       and e.ts <= now() - interval '30 minutes'
       and public.pochta_podtverzhdena(e.user_id)
       -- Согласие на письма — из формы лид-магнита, без отписки.
       and exists (select 1 from public.leads l where l.email = lower(u.email) and l.otpiska_at is null)
       and not exists (select 1 from public.pisma_stop s where s.email = lower(u.email))
       and not public.pisma_platit(u.email)
       and not exists (select 1 from public.pisma_otpravleny o
                        where o.vid = 'probnaya' and o.klyuch = e.user_id::text)
     order by e.user_id, e.ts desc
     limit greatest(1, least(coalesce(p_limit, 20), 100))
  loop
    insert into public.pisma_otpravleny (vid, klyuch) values ('probnaya', r.user_id::text)
    on conflict do nothing;
    if not found then continue; end if;
    user_id := r.user_id;
    email := r.email;
    rol := case r.role when 'student' then 'uchenik' else 'uchitel' end;
    nomer := r.nomer;
    podpis := public.pisma_podpis(r.email);
    return next;
  end loop;
end $$;

/* ── За 3 дня до конца 30 дней ────────────────────────────────── */

create or replace function public.konets_zabrat(p_limit int default 20)
returns table (dostup_id bigint, user_id uuid, email text, tarif text, konets timestamptz, podpis text)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r record;
begin
  if not public.pisma_den() then return; end if;
  for r in
    select d.id, d.user_id, d.tarif, d.konets, u.email
      from public.tarify_dostup d
      join public.platezhi p on p.id = d.platezh_id and p.srok = 'd30'
      join auth.users u on u.id = d.user_id
     where d.istochnik = 'oplata'
       and d.tarif in ('uchenik', 'repetitor')
       and d.konets > now() + interval '2 days'
       and d.konets <= now() + interval '3 days'
       -- Уже продлил — дальше есть другой срок.
       and not exists (select 1 from public.tarify_dostup x
                        where x.user_id = d.user_id and x.tarif in ('uchenik', 'repetitor')
                          and x.konets > d.konets)
       and public.pochta_podtverzhdena(d.user_id)
       and not exists (select 1 from public.pisma_stop s where s.email = lower(u.email))
       and not exists (select 1 from public.pisma_otpravleny o
                        where o.vid = 'konets3' and o.klyuch = d.id::text)
     order by d.konets
     limit greatest(1, least(coalesce(p_limit, 20), 100))
  loop
    insert into public.pisma_otpravleny (vid, klyuch) values ('konets3', r.id::text)
    on conflict do nothing;
    if not found then continue; end if;
    dostup_id := r.id;
    user_id := r.user_id;
    email := r.email;
    tarif := r.tarif;
    konets := r.konets;
    podpis := public.pisma_podpis(r.email);
    return next;
  end loop;
end $$;

-- Итог разовых писем: временный сбой — снять отметку, письмо уйдёт на
-- следующем проходе.
create or replace function public.pisma_razovoe_itog(p_vid text, p_klyuch text, p_povtor boolean)
returns void
language sql volatile security definer set search_path = ''
as $$
  delete from public.pisma_otpravleny where vid = p_vid and klyuch = p_klyuch and p_povtor
$$;

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function public.pisma_podpis(text), public.pisma_den(), public.pisma_platit(text),
  public.pisma_otpiska(text, text), public.lead_seriya_den(int), public.lead_seriya_start(),
  public.lead_seriya_zabrat(int), public.lead_seriya_itog(bigint, int, boolean),
  public.oplata_napominaniya2_zabrat(int), public.probnaya_zabrat(int), public.konets_zabrat(int),
  public.pisma_razovoe_itog(text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.pisma_otpiska(text, text), public.lead_seriya_zabrat(int),
  public.lead_seriya_itog(bigint, int, boolean), public.oplata_napominaniya2_zabrat(int),
  public.probnaya_zabrat(int), public.konets_zabrat(int), public.pisma_razovoe_itog(text, text, boolean)
  to service_role;
