-- Шаг 2 воронки (docs/funnel-audit.md, docs/lid-magnit.md): лид-магнит.
--
-- Человек без аккаунта оставляет почту и роль (учитель / ученик) с
-- галочкой согласия на обработку почты и на письма о подготовке к ЕГЭ —
-- и сразу получает письмо со ссылкой на PDF авторского варианта.
--
--   • lead_ostavit — вызывает сайт (гость и вошедший): honeypot, лимит по
--     IP, согласие с текущей редакцией документов; событие lead_submit.
--   • Очередь писем — в самой строке (pismo_nuzhno_s), забирает рассыльщик
--     (lead_zabrat / lead_itog), как письма «Подтвердите почту».
--   • Ссылка из письма ведёт на рассыльщика (/lead/pdf), он отмечает
--     открытие (lead_pdf) и отдаёт файл.
--   • Отписка — по ссылке из любого письма (lead_otpiska); через 30 дней
--     после неё строка удаляется (lead_ochistit).

create table public.leads (
  id bigserial primary key,
  email text not null check (email = lower(email) and length(email) <= 254
                             and email ~ '^[^\s<>@,;:"''()]+@[^\s<>@,;:"''()]+\.[^\s<>@,;:"''()]+$'),
  rol text not null check (rol in ('uchitel', 'uchenik')),
  -- Где была форма: dlya-uchitelya, paywall, razdel, tarify.
  mesto text,
  -- Согласие: редакция документов, время и полный IP — доказательство.
  soglasie_versiya date not null,
  soglasie_at timestamptz not null default now(),
  ip inet,
  -- Посетитель и первое касание — для воронки.
  anon_id text check (anon_id ~ '^[a-z0-9]{16,40}$'),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  -- Письмо со ссылкой на PDF: очередь, токен ссылки (sha-256), счётчик за сутки.
  pismo_nuzhno_s timestamptz,
  token_hash text,
  letter_sent_at timestamptz,
  pisem_n int not null default 0,
  pisem_den date,
  pdf_at timestamptz,
  otpiska_t text not null default replace(gen_random_uuid()::text, '-', ''),
  otpiska_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index leads_email on public.leads (email);
create index leads_ochered on public.leads (pismo_nuzhno_s) where pismo_nuzhno_s is not null;
comment on table public.leads is
  'Лид-магнит: почта и роль без аккаунта, согласие (редакция, время, IP). Пишут только функции базы.';

-- Попытки с одного IP — для лимита (хранятся сутки).
create table public.leads_popytki (
  ip inet not null,
  ts timestamptz not null default now()
);
create index leads_popytki_ip on public.leads_popytki (ip, ts desc);

alter table public.leads enable row level security;
alter table public.leads_popytki enable row level security;
revoke all on public.leads, public.leads_popytki from anon, authenticated;
revoke all on sequence public.leads_id_seq from anon, authenticated;
-- Администратор видит лидов (страница цифр, выгрузка).
create policy leads_admin on public.leads for select to authenticated using (public.is_admin());
grant select on public.leads to authenticated;

-- Полный IP запроса (для согласия и лимита; в события — усечённый).
create or replace function public.lead_ip()
returns inet
language plpgsql stable set search_path = ''
as $$
declare
  v_raw text;
begin
  v_raw := current_setting('request.headers', true)::jsonb ->> 'x-forwarded-for';
  if v_raw is null then return null; end if;
  return trim(split_part(v_raw, ',', array_length(string_to_array(v_raw, ','), 1)))::inet;
exception when others then
  return null;
end $$;

/* ── Форма ─────────────────────────────────────────────────────── */

-- Сайт: оставить почту. Ответ {ok: true} и для honeypot — боту нечему учиться.
--   p_versiya — редакция документов, которую человек видел (ДД.ММ.ГГГГ
--   или ГГГГ-ММ-ДД), должна совпасть с текущей.
create or replace function public.lead_ostavit(
  p_email text,
  p_rol text,
  p_soglasie boolean,
  p_versiya text,
  p_hp text default null,
  p_anon text default null,
  p_utm jsonb default '{}'::jsonb,
  p_mesto text default null
)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_ip inet := public.lead_ip();
  v_versiya date := public.current_documents_version();
  v_videl date;
  v_utm jsonb := case when jsonb_typeof(p_utm) = 'object' then p_utm else '{}'::jsonb end;
  v_anon text := case when p_anon ~ '^[a-z0-9]{16,40}$' then p_anon end;
  v_mesto text := case when p_mesto in ('dlya-uchitelya', 'paywall', 'razdel', 'tarify') then p_mesto end;
  v public.leads;
  v_den date := (now() at time zone 'Europe/Moscow')::date;
begin
  if coalesce(p_hp, '') <> '' then
    return jsonb_build_object('ok', true);
  end if;
  if v_ip is not null then
    if (select count(*) from public.leads_popytki
         where ip = v_ip and ts > now() - interval '1 hour') >= 10 then
      raise exception 'too_many: слишком много заявок с этого адреса, попробуйте через час'
        using errcode = 'check_violation';
    end if;
    insert into public.leads_popytki (ip) values (v_ip);
    delete from public.leads_popytki where ts < now() - interval '1 day';
  end if;
  if length(v_email) > 254
     or v_email !~ '^[^\s<>@,;:"''()]+@[^\s<>@,;:"''()]+\.[^\s<>@,;:"''()]+$' then
    raise exception 'bad_email: проверьте адрес почты' using errcode = 'check_violation';
  end if;
  if p_rol not in ('uchitel', 'uchenik') then
    raise exception 'bad_rol: выберите, учитель вы или ученик' using errcode = 'check_violation';
  end if;
  if p_soglasie is not true then
    raise exception 'consent_required: без согласия письмо не отправить' using errcode = 'check_violation';
  end if;
  begin
    v_videl := case when p_versiya ~ '^\d{2}\.\d{2}\.\d{4}$' then to_date(p_versiya, 'DD.MM.YYYY')
                    else p_versiya::date end;
  exception when others then
    v_videl := null;
  end;
  if v_versiya is null or v_videl is distinct from v_versiya then
    raise exception 'outdated_documents: обновите страницу — документы изменились'
      using errcode = 'check_violation';
  end if;

  select * into v from public.leads where email = v_email for update;
  if v.id is null then
    insert into public.leads (email, rol, mesto, soglasie_versiya, ip, anon_id,
                              utm_source, utm_medium, utm_campaign, utm_content, pismo_nuzhno_s)
    values (v_email, p_rol, v_mesto, v_versiya, v_ip, v_anon,
            public.events_str(v_utm ->> 'source', 80), public.events_str(v_utm ->> 'medium', 80),
            public.events_str(v_utm ->> 'campaign', 120), public.events_str(v_utm ->> 'content', 120),
            now());
  else
    -- Повтор: новое согласие, письмо снова — но не чаще раза в минуту и
    -- не больше 5 в сутки (иначе формой можно засыпать чужой ящик).
    update public.leads
       set rol = p_rol, soglasie_versiya = v_versiya, soglasie_at = now(), ip = v_ip,
           otpiska_at = null,
           pismo_nuzhno_s = case
             when pismo_nuzhno_s is not null then pismo_nuzhno_s
             when letter_sent_at > now() - interval '1 minute' then null
             when pisem_den = v_den and pisem_n >= 5 then null
             else now() end
     where id = v.id;
  end if;

  if v_anon is not null then
    begin
      insert into public.events (user_id, anon_id, event, props, utm_source, utm_medium, utm_campaign,
                                 utm_content, ip)
      values (auth.uid(), v_anon, 'lead_submit',
              jsonb_build_object('rol', p_rol) || case when v_mesto is null then '{}'::jsonb
                                                       else jsonb_build_object('mesto', v_mesto) end,
              public.events_str(v_utm ->> 'source', 80), public.events_str(v_utm ->> 'medium', 80),
              public.events_str(v_utm ->> 'campaign', 120), public.events_str(v_utm ->> 'content', 120),
              public.events_ip());
    exception when others then
      null;
    end;
  end if;
  return jsonb_build_object('ok', true);
end $$;

/* ── Рассыльщик ────────────────────────────────────────────────── */

create or replace function public.lead_zabrat(p_limit int default 20)
returns table (id bigint, email text, rol text, token text, otpiska_t text)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r record;
  v_token text;
  v_den date := (now() at time zone 'Europe/Moscow')::date;
begin
  for r in
    select l.id, l.email, l.rol, l.otpiska_t
      from public.leads l
     where l.pismo_nuzhno_s is not null and l.pismo_nuzhno_s <= now()
       and l.otpiska_at is null
     order by l.pismo_nuzhno_s
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of l skip locked
  loop
    v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    update public.leads l
       set token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex'),
           letter_sent_at = now(),
           pismo_nuzhno_s = null,
           pisem_n = case when l.pisem_den = v_den then l.pisem_n + 1 else 1 end,
           pisem_den = v_den
     where l.id = r.id;
    id := r.id;
    email := r.email;
    rol := r.rol;
    token := v_token;
    otpiska_t := r.otpiska_t;
    return next;
  end loop;
end $$;

-- Итог отправки: временный сбой — повтор через 5 минут.
create or replace function public.lead_itog(p_id bigint, p_povtor boolean)
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.leads
     set pismo_nuzhno_s = case when p_povtor then now() + interval '5 minutes' end
   where id = p_id and otpiska_at is null
$$;

-- Ссылка на PDF из письма: отметить открытие. Ссылка живёт 30 дней.
create or replace function public.lead_pdf(p_token text)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v public.leads;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    raise exception 'bad_token' using errcode = 'check_violation';
  end if;
  select * into v from public.leads
   where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  if v.id is null or v.letter_sent_at < now() - interval '30 days' then
    raise exception 'bad_token: ссылка устарела' using errcode = 'check_violation';
  end if;
  if v.pdf_at is null then
    update public.leads set pdf_at = now() where id = v.id;
  end if;
  return v.rol;
end $$;

-- Отписка по ссылке из письма.
create or replace function public.lead_otpiska(p_id bigint, p_t text)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  update public.leads
     set otpiska_at = coalesce(otpiska_at, now()), pismo_nuzhno_s = null
   where id = p_id and otpiska_t = p_t;
  if not found then
    raise exception 'bad_link' using errcode = 'check_violation';
  end if;
  return true;
end $$;

-- Отписались больше 30 дней назад — почту удаляем.
create or replace function public.lead_ochistit()
returns int
language sql volatile security definer set search_path = ''
as $$
  with d as (delete from public.leads where otpiska_at < now() - interval '30 days' returning 1)
  select count(*)::int from d
$$;

/* ── Права ─────────────────────────────────────────────────────── */

revoke execute on function public.lead_ip(), public.lead_ostavit(text, text, boolean, text, text, text, jsonb, text),
  public.lead_zabrat(int), public.lead_itog(bigint, boolean), public.lead_pdf(text),
  public.lead_otpiska(bigint, text), public.lead_ochistit()
  from public, anon, authenticated;
grant execute on function public.lead_ostavit(text, text, boolean, text, text, text, jsonb, text)
  to anon, authenticated;
grant execute on function public.lead_zabrat(int), public.lead_itog(bigint, boolean), public.lead_pdf(text),
  public.lead_otpiska(bigint, text), public.lead_ochistit()
  to service_role;
