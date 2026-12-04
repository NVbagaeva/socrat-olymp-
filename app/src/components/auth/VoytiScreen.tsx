'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Button,
  Checkbox,
  FieldLabel,
  FieldMessage,
  Input,
  SuccessState,
  Tabs,
} from '@/components/ui';
import { AUTH_UI, FORGOT_FORM, LOGIN_FORM, REGISTER_FORM, emailLooksValid } from '@/content/auth';
import { VARIANT_HREF } from '@/content/variant';
import { SHKOLY_HREF } from '@/lib/shkoly/links';
import { AUTH_HREF } from '@/lib/auth/config';
import { AUTH_ERRORS, describeAuthError } from '@/lib/auth/errors';
import { pochtaPrinimaetsya } from '@/lib/auth/pochtaMx';
import { setRememberMe, useSessionUser, type UserRole } from '@/lib/auth/session';
import { passwordProblem } from '@/lib/auth/password';
import { documentsVersion, operatorFilled } from '@/lib/legal/operator';
import { PasswordField } from './PasswordField';
import { RoleCards } from './RoleCards';
import { RegistraciyaGalochki, type Galochki } from './RegistraciyaGalochki';
import { CELI, dostignuta } from '@/lib/metrika/celi';
import { istochnikDlyaRegistracii } from '@/lib/voronka/otpravka';
import { track, trackOdinRaz } from '@/lib/voronka/track';
import { PERVAYA_ZADACHA_HREF } from '@/lib/vychisleniya/links';

type Tab = 'login' | 'register';

/** Адрес, куда ссылка из письма возвращает в браузер. */
function backTo(path: string): string {
  return `${window.location.origin}${path}`;
}

/** Повторная отправка письма — не чаще раза в минуту (столько же держит сервер). */
const RESEND_COOLDOWN = 60;

function useCooldown(): [number, () => void] {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until <= now) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [until, now]);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return [left, () => setUntil(Date.now() + RESEND_COOLDOWN * 1000)];
}

/**
 * Страница /voyti/: вкладки «Войти» и «Зарегистрироваться», внутри
 * первой — сброс пароля. SDK грузится при первом отправлении формы.
 */
/**
 * Куда после входа: в кабинет или обратно на оплату (?next=/oplata/…),
 * к приглашению в школу. Только эти адреса сайта — чужой адрес в next не уводит.
 */
export function posleVhoda(): string {
  if (typeof window === 'undefined') return AUTH_HREF.kabinet;
  const next = new URLSearchParams(window.location.search).get('next') ?? '';
  if (/^\/oplata\/(\?srok=(d30|ege))?$/.test(next)) return next;
  /* Приглашение в школьный кабинет (docs/shkoly.md) — обратно к нему. */
  if (next.startsWith(SHKOLY_HREF.vstupit) && /^\?k=[0-9a-f]{64}$/.test(next.slice(SHKOLY_HREF.vstupit.length)))
    return next;
  /* Гость собрал лист и зарегистрировался из «Что дальше» — обратно к листу. */
  return next === VARIANT_HREF ? next : AUTH_HREF.kabinet;
}

export function VoytiScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const user = useSessionUser();
  const [tab, setTab] = useState<Tab>(
    params.get('vkladka') === 'registraciya' ? 'register' : 'login',
  );

  /* Уже вошли — странице входа нечего показывать. */
  useEffect(() => {
    if (user !== null) router.replace(posleVhoda());
  }, [user, router]);

  return (
    <section className="auth-card" aria-labelledby="voyti-title">
      <h1 className="auth-card__title" id="voyti-title">
        {AUTH_UI.pageTitle}
      </h1>
      <Tabs
        className="auth-card__tabs"
        label="Вход или регистрация"
        value={tab}
        onValueChange={(id) => setTab(id as Tab)}
        items={[
          { id: 'login', label: AUTH_UI.tabs.login },
          { id: 'register', label: AUTH_UI.tabs.register },
        ]}
      />
      {tab === 'login' ? (
        <LoginForm onRegister={() => setTab('register')} />
      ) : (
        <RegisterForm onLogin={() => setTab('login')} />
      )}
    </section>
  );
}

/* ── Вход ─────────────────────────────────────────────────────── */

function LoginForm({ onRegister }: { onRegister: () => void }) {
  const router = useRouter();
  const id = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [resent, setResent] = useState(false);
  const [cooldown, startCooldown] = useCooldown();

  if (forgot) {
    return <ForgotForm initialEmail={email} onBack={() => setForgot(false)} />;
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setUnconfirmed(false);
    setResent(false);
    const clean = email.trim();
    if (!emailLooksValid(clean)) {
      setError(REGISTER_FORM.emailInvalid);
      return;
    }
    setBusy(true);
    try {
      setRememberMe(remember);
      const { getClient } = await import('@/lib/auth/client');
      const supabase = await getClient();
      const { error: failure } = await supabase.auth.signInWithPassword({
        email: clean,
        password,
      });
      if (failure) {
        setError(describeAuthError(failure, clean));
        setUnconfirmed(failure.code === 'email_not_confirmed');
        return;
      }
      track('login');
      router.push(posleVhoda());
    } catch {
      setError(AUTH_ERRORS.network);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (busy || cooldown > 0) return;
    setBusy(true);
    try {
      const { getClient } = await import('@/lib/auth/client');
      const supabase = await getClient();
      const { error: failure } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: backTo(AUTH_HREF.podtverzhdenie) },
      });
      if (failure) {
        setError(describeAuthError(failure, email.trim()));
        return;
      }
      setResent(true);
      startCooldown();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <div className="field">
        <FieldLabel htmlFor={`${id}-email`}>{LOGIN_FORM.email}</FieldLabel>
        <Input
          id={`${id}-email`}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          placeholder={LOGIN_FORM.emailPlaceholder}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          disabled={busy}
        />
      </div>
      <PasswordField
        label={LOGIN_FORM.password}
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
        disabled={busy}
      />
      <div className="auth-form__row">
        <Checkbox
          checked={remember}
          onChange={(event) => setRemember(event.target.checked)}
          disabled={busy}
        >
          {LOGIN_FORM.remember}
        </Checkbox>
        <button type="button" className="auth-form__link" onClick={() => setForgot(true)}>
          {LOGIN_FORM.forgot}
        </button>
      </div>
      {error !== null ? <FieldMessage tone="error">{error}</FieldMessage> : null}
      {unconfirmed ? (
        <p className="auth-form__resend">
          {resent ? (
            <span className="auth-form__ok">{LOGIN_FORM.resent}</span>
          ) : cooldown > 0 ? (
            <span>{LOGIN_FORM.wait(cooldown)}</span>
          ) : (
            <button type="button" className="auth-form__link" onClick={resend}>
              {LOGIN_FORM.resend}
            </button>
          )}
        </p>
      ) : null}
      <Button type="submit" size="lg" fullWidth loading={busy}>
        {LOGIN_FORM.submit}
      </Button>
      <p className="auth-form__switch">
        {LOGIN_FORM.noAccount}{' '}
        <button type="button" className="auth-form__link" onClick={onRegister}>
          {LOGIN_FORM.toRegister}
        </button>
      </p>
    </form>
  );
}

/* ── Сброс пароля ──────────────────────────────────────────────── */

function ForgotForm({ initialEmail, onBack }: { initialEmail: string; onBack: () => void }) {
  const id = useId();
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <SuccessState
        title={FORGOT_FORM.sent.title}
        description={FORGOT_FORM.sent.text(email.trim())}
        action={
          <button type="button" className="btn btn--secondary" onClick={onBack}>
            {FORGOT_FORM.back}
          </button>
        }
      />
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const clean = email.trim();
    if (!emailLooksValid(clean)) {
      setError(REGISTER_FORM.emailInvalid);
      return;
    }
    setBusy(true);
    try {
      const { getClient } = await import('@/lib/auth/client');
      const supabase = await getClient();
      const { error: failure } = await supabase.auth.resetPasswordForEmail(clean, {
        redirectTo: backTo(AUTH_HREF.novyyParol),
      });
      if (failure) {
        setError(describeAuthError(failure, clean));
        return;
      }
      setSent(true);
    } catch {
      setError(AUTH_ERRORS.network);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <h2 className="auth-form__title">{FORGOT_FORM.title}</h2>
      <p className="auth-form__text">{FORGOT_FORM.text}</p>
      <div className="field">
        <FieldLabel htmlFor={`${id}-email`}>{LOGIN_FORM.email}</FieldLabel>
        <Input
          id={`${id}-email`}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          placeholder={LOGIN_FORM.emailPlaceholder}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          disabled={busy}
        />
      </div>
      {error !== null ? <FieldMessage tone="error">{error}</FieldMessage> : null}
      <Button type="submit" size="lg" fullWidth loading={busy}>
        {FORGOT_FORM.submit}
      </Button>
      <p className="auth-form__switch">
        <button type="button" className="auth-form__link" onClick={onBack}>
          {FORGOT_FORM.back}
        </button>
      </p>
    </form>
  );
}

/* ── Регистрация ───────────────────────────────────────────────── */

/**
 * Куда после регистрации (docs/pervye-minuty.md): на оплату или к листу,
 * если пришли оттуда; иначе учитель — в мастер «Соберите первый вариант»,
 * ученик — сразу в одну задачу тренажёра с подсказкой.
 */
function posleRegistracii(rol: UserRole | null): string {
  const next = posleVhoda();
  if (next !== AUTH_HREF.kabinet) return next;
  if (rol === 'tutor') return AUTH_HREF.pervyyVariant;
  if (rol === 'student') return PERVAYA_ZADACHA_HREF;
  return AUTH_HREF.pervyeShagi;
}

/**
 * Регистрация в один экран (docs/registraciya.md): почта, пароль, роль
 * и две галочки — документы и 14+. Под каждым полем подсказка. Скрытое
 * поле hp — ловушка для ботов: человек его не видит, база отказывает,
 * если оно заполнено. Подтверждение почты вход не блокирует: служба
 * входа сразу отдаёт сессию, письмо уходит в фоне.
 */
function RegisterForm({ onLogin }: { onLogin: () => void }) {
  const router = useRouter();
  const id = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole | null>(null);
  const [galochki, setGalochki] = useState<Galochki>({
    dokumenty: false,
    vozrast: false,
    pisma: false,
  });
  const [hp, setHp] = useState('');
  /* Воронка: форма регистрации открыта. */
  useEffect(() => {
    trackOdinRaz('signup_start', 'signup_start');
  }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /* Домен точно не принимает почту — подсказка под полем (опечатка). */
  const [netPochty, setNetPochty] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [cooldown, startCooldown] = useCooldown();

  const proveritDomen = async (value: string): Promise<boolean> => {
    const clean = value.trim();
    if (!emailLooksValid(clean)) return true;
    const ok = await pochtaPrinimaetsya(clean);
    setNetPochty(ok ? null : (clean.split('@')[1] ?? '').toLowerCase());
    return ok;
  };

  if (sentTo !== null) {
    return (
      <SuccessState
        title={REGISTER_FORM.sent.title}
        description={
          <>
            {REGISTER_FORM.sent.text(sentTo)}
            <br />
            <span className="auth-form__hint">{REGISTER_FORM.sent.hint}</span>
          </>
        }
        action={
          <div className="auth-form__actions">
            <button type="button" className="btn btn--secondary" onClick={onLogin}>
              {REGISTER_FORM.toLogin}
            </button>
            {resent ? (
              <span className="auth-form__ok">{LOGIN_FORM.resent}</span>
            ) : cooldown > 0 ? (
              <span className="auth-form__muted">{LOGIN_FORM.wait(cooldown)}</span>
            ) : (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={async () => {
                  const { getClient } = await import('@/lib/auth/client');
                  const supabase = await getClient();
                  const { error: failure } = await supabase.auth.resend({
                    type: 'signup',
                    email: sentTo,
                    options: { emailRedirectTo: backTo(AUTH_HREF.podtverzhdenie) },
                  });
                  if (failure) {
                    setError(describeAuthError(failure, sentTo));
                    return;
                  }
                  setResent(true);
                  startCooldown();
                }}
              >
                {LOGIN_FORM.resend}
              </button>
            )}
            {error !== null ? <FieldMessage tone="error">{error}</FieldMessage> : null}
          </div>
        }
      />
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const cleanEmail = email.trim();
    if (!emailLooksValid(cleanEmail)) {
      setError(REGISTER_FORM.emailInvalid);
      return;
    }
    const slabyy = passwordProblem(password, cleanEmail);
    if (slabyy !== null) {
      setError(slabyy === 'short' ? AUTH_ERRORS.weakPassword : AUTH_ERRORS.simplePassword);
      return;
    }
    if (role === null) {
      setError(REGISTER_FORM.roleRequired);
      return;
    }
    if (!galochki.dokumenty || !galochki.vozrast) {
      setError(REGISTER_FORM.galochkiRequired);
      return;
    }
    if (!operatorFilled) {
      setError(REGISTER_FORM.draftDocuments);
      return;
    }
    setBusy(true);
    try {
      if (!(await proveritDomen(cleanEmail))) return;
      /* Новый аккаунт — сессию помним: так ссылка из письма сразу откроет кабинет. */
      setRememberMe(true);
      const { getClient } = await import('@/lib/auth/client');
      const supabase = await getClient();
      const { data, error: failure } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          /* Галочки и редакция документов уходят вместе с формой: база
             не создаст аккаунт без них (триггер согласий), а дату и IP
             согласия записывает сама. Имя база возьмёт из почты. */
          data: {
            role,
            documents_version: documentsVersion,
            accept_soglashenie: galochki.dokumenty,
            accept_soglasie: galochki.dokumenty,
            accept_vozrast_14: galochki.vozrast,
            accept_pisma: galochki.pisma,
            /* Откуда пришёл человек: база запишет источник к аккаунту
               (lib/voronka/otpravka.ts), метка доедет до оплаты. */
            istochnik: istochnikDlyaRegistracii(),
            ...(hp !== '' ? { hp } : {}),
          },
          emailRedirectTo: backTo(AUTH_HREF.podtverzhdenie),
        },
      });
      if (failure) {
        setError(describeAuthError(failure, cleanEmail));
        return;
      }
      dostignuta(CELI.registraciya);
      if (data.session !== null) {
        /* Вход сразу, письмо с подтверждением ушло в фоне. */
        const kuda = posleRegistracii(role);
        /* Тренажёр читает ?zadacha= при загрузке страницы (Trenazher8,
           readIntent) — к первой задаче ученика обычный переход. */
        if (kuda === PERVAYA_ZADACHA_HREF) window.location.assign(kuda);
        else router.push(kuda);
        return;
      }
      /* Служба входа ещё требует подтверждения до входа (старые настройки сервера). */
      startCooldown();
      setSentTo(cleanEmail);
    } catch {
      setError(AUTH_ERRORS.network);
    } finally {
      setBusy(false);
    }
  };

  const emailHintId = `${id}-email-hint`;
  const roleHintId = `${id}-role-hint`;
  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <p className="auth-form__text">{REGISTER_FORM.intro}</p>
      <div className="field">
        <FieldLabel htmlFor={`${id}-email`}>{REGISTER_FORM.email}</FieldLabel>
        <Input
          id={`${id}-email`}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          placeholder={LOGIN_FORM.emailPlaceholder}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (netPochty !== null) setNetPochty(null);
          }}
          onBlur={() => void proveritDomen(email)}
          state={netPochty !== null ? 'error' : 'default'}
          aria-describedby={emailHintId}
          required
          disabled={busy}
        />
        <FieldMessage id={emailHintId} tone={netPochty !== null ? 'error' : 'neutral'}>
          {netPochty !== null ? REGISTER_FORM.emailNetPochty(netPochty) : REGISTER_FORM.emailHint}
        </FieldMessage>
      </div>
      <PasswordField
        label={REGISTER_FORM.password}
        value={password}
        onChange={setPassword}
        fresh
        autoComplete="new-password"
        disabled={busy}
      />
      <fieldset className="auth-form__roles" aria-describedby={roleHintId}>
        <legend className="field__label">{REGISTER_FORM.roleTitle}</legend>
        <RoleCards
          value={role}
          onChange={setRole}
          label={REGISTER_FORM.roleTitle}
          disabled={busy}
        />
        <FieldMessage id={roleHintId}>{REGISTER_FORM.roleHint}</FieldMessage>
      </fieldset>
      {/* Ловушка для ботов: не видна людям и экранному диктору. */}
      <div className="auth-form__lovushka" aria-hidden="true">
        <label>
          Сайт
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={hp}
            onChange={(event) => setHp(event.target.value)}
          />
        </label>
      </div>
      <RegistraciyaGalochki value={galochki} onChange={setGalochki} disabled={busy} />
      {error !== null ? <FieldMessage tone="error">{error}</FieldMessage> : null}
      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={busy}
        className="auth-form__glavnaya"
        data-testid="registraciya-knopka"
      >
        {REGISTER_FORM.submit}
      </Button>
      {!galochki.dokumenty || !galochki.vozrast ? (
        <FieldMessage className="auth-form__consents-hint">
          {REGISTER_FORM.galochkiRequired}
        </FieldMessage>
      ) : null}
      <p className="auth-form__switch">
        {REGISTER_FORM.haveAccount}{' '}
        <button type="button" className="auth-form__link" onClick={onLogin}>
          {REGISTER_FORM.toLogin}
        </button>
      </p>
      <p className="auth-form__hint">
        <Link href="/">На главную</Link>
      </p>
    </form>
  );
}
