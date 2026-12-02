-- Воронка, этап 2 (docs/lid-magnit.md, docs/pisma.md).
--
-- 1. Отдельная страница лид-магнита /besplatnyy-variant/ — место формы
--    «stranica».
-- 2. Событие сайта lead_telegram: на странице выбрали Telegram вместо
--    почты (подписку проверить нельзя — считается нажатие).
-- 3. Приветственная цепочка — четыре письма вместо семи: 1 — сразу
--    (вариант), 2 — через день, 3 — через три дня, 4 — через шесть дней.
--    Рассыльщик сообщает, до какого письма тексты готовы (p_do): письмо
--    без текста не уходит, человек ждёт на нём, пока текст не появится.

/* ── Место формы ───────────────────────────────────────────────── */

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
  v_mesto text := case when p_mesto in ('dlya-uchitelya', 'paywall', 'razdel', 'tarify', 'stranica') then p_mesto end;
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

/* ── Событие lead_telegram ─────────────────────────────────────── */

create or replace function public.events_s_sayta(p_event text)
returns boolean language sql immutable
as $$
  select p_event in ('page_view', 'pricing_view', 'lead_magnet_open', 'lead_telegram', 'signup_start', 'login',
                     'generator_open', 'generation_trial_used', 'generation_done', 'task_solved',
                     'paywall_shown', 'payment_fail')
$$;

/* ── Цепочка из четырёх писем ──────────────────────────────────── */

-- Через сколько дней после первого письма идёт письмо номер n.
create or replace function public.lead_seriya_den(n int)
returns int
language sql immutable
as $$ select case n when 2 then 1 when 3 then 3 when 4 then 6 end $$;

-- Прежняя серия была из семи: кто уже получил четвёртое и дальше —
-- цепочка для них закончена.
update public.leads set seriya_n = 7, seriya_sled = null where seriya_n between 4 and 6;
-- Кто ждёт письма 2–4 — пересчитать срок по новому расписанию.
update public.leads
   set seriya_sled = seriya_start + make_interval(days => public.lead_seriya_den(seriya_n + 1))
 where seriya_sled is not null and seriya_n between 1 and 3 and seriya_start is not null;

drop function if exists public.lead_seriya_zabrat(int);

-- Рассыльщик: письма цепочки, которым пора. p_do — последнее письмо, у
-- которого есть текст (infra/lite/notifier/privetstvie.mjs).
create or replace function public.lead_seriya_zabrat(p_limit int default 20, p_do int default 4)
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
       and l.seriya_n between 1 and least(3, coalesce(p_do, 4) - 1) and l.otpiska_at is null
     order by l.seriya_sled
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update of l skip locked
  loop
    -- Отписался от писем аккаунта или уже платит — цепочка кончается.
    if exists (select 1 from public.pisma_stop s where s.email = r.email) or public.pisma_platit(r.email) then
      update public.leads set seriya_n = 7, seriya_sled = null where leads.id = r.id;
      continue;
    end if;
    update public.leads
       set seriya_n = r.seriya_n + 1,
           seriya_sled = case when r.seriya_n + 1 >= 4 then null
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

revoke execute on function public.lead_seriya_zabrat(int, int) from public, anon, authenticated;
grant execute on function public.lead_seriya_zabrat(int, int) to service_role;
revoke execute on function public.events_s_sayta(text), public.lead_seriya_den(int) from public, anon, authenticated;
