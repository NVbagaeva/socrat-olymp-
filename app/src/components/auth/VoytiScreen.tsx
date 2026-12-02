'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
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
import { ConsentChecks } from '@/components/account/ConsentChecks';
import { legalDocs } from '@/content/legal/documents';
import { birthYearValid, parentConsentNeeded } from '@/lib/account/consents';
import { AUTH_HREF } from '@/lib/auth/config';
import { emailDomainAllowed } from '@/lib/auth/allowed-domains';
import { AUTH_ERRORS, describeAuthError, isDomainRejected } from '@/lib/auth/errors';
import { setRememberMe, useSessionUser, type UserRole } from '@/lib/auth/session';
import { passwordProblem } from '@/lib/auth/password';
import { documentsVersion, operator, operatorFilled } from '@/lib/legal/operator';
import { PasswordField } from './PasswordField';
import { RoleCards } from './RoleCards';
import { CELI, dostignuta } from '@/lib/metrika/celi';
import { istochnikDlyaRegistracii } from '@/lib/voronka/otpravka';
import { track, trackOdinRaz } from '@/lib/voronka/track';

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
 * Куда после входа: в кабинет или обратно на оплату (?next=/oplata/…).
 * Только адреса оплаты на этом сайте — чужой адрес в next не уводит.
 */
export function posleVhoda(): string {
  if (typeof window === 'undefined') return AUTH_HREF.kabinet;
  const next = new URLSearchParams(window.location.search).get('next') ?? '';
  return /^\/oplata\/(\?srok=(d30|ege))?$/.test(next) ? next : AUTH_HREF.kabinet;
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

function RegisterForm({ onLogin }: { onLogin: () => void }) {
  const router = useRouter();
  const id = useId();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole | null>(null);
  const [birthYear, setBirthYear] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [consents, setConsents] = useState({ soglashenie: false, soglasie: false });
  /* Воронка: форма регистрации открыта. */
  useEffect(() => {
    trackOdinRaz('signup_start', 'signup_start');
  }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  /* Почта не российского сервиса — спокойная подсказка под полем. Адрес,
     который человеку уже добавили вручную (форма о нём не знает),
     отправляется после «Мой адрес уже добавили» — решает сервер. */
  const [domainNote, setDomainNote] = useState(false);
  const bypassFor = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const domainBlocked = (value: string) => {
    const clean = value.trim().toLowerCase();
    return emailLooksValid(clean) && !emailDomainAllowed(clean) && bypassFor.current !== clean;
  };

  /* Ученик указывает год рождения; младше 18 — ещё и почту родителя
     (те же правила, что в базе: lib/account/consents.ts). */
  const year = /^\d{4}$/.test(birthYear.trim()) ? Number(birthYear.trim()) : null;
  const yearOk = year !== null && birthYearValid(year);
  const needsParent = role === 'student' && yearOk && parentConsentNeeded(year);
  const [resent, setResent] = useState(false);
  const [cooldown, startCooldown] = useCooldown();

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
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (cleanName === '') {
      setError(REGISTER_FORM.nameRequired);
      return;
    }
    if (!emailLooksValid(cleanEmail)) {
      setError(REGISTER_FORM.emailInvalid);
      return;
    }
    if (domainBlocked(cleanEmail)) {
      setDomainNote(true);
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
    const cleanParent = parentEmail.trim().toLowerCase();
    if (role === 'student') {
      if (!yearOk) {
        setError(REGISTER_FORM.birthYearInvalid);
        return;
      }
      if (needsParent && !emailLooksValid(cleanParent)) {
        setError(REGISTER_FORM.parentEmailInvalid);
        return;
      }
      if (needsParent && cleanParent === cleanEmail.toLowerCase()) {
        setError(REGISTER_FORM.parentEmailSame);
        return;
      }
    }
    if (!consents.soglashenie || !consents.soglasie) {
      setError(REGISTER_FORM.consentsRequired);
      return;
    }
    if (!operatorFilled) {
      setError(REGISTER_FORM.draftDocuments);
      return;
    }
    setBusy(true);
    try {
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
             согласия записывает сама. */
          data: {
            name: cleanName,
            role,
            documents_version: documentsVersion,
            accept_soglashenie: true,
            accept_soglasie: true,
            /* Откуда пришёл человек: база запишет источник к аккаунту
               (lib/voronka/track.ts), метка доедет до оплаты. */
            istochnik: istochnikDlyaRegistracii(),
            ...(role === 'student' ? { birth_year: year } : {}),
            ...(needsParent ? { parent_email: cleanParent } : {}),
          },
          emailRedirectTo: backTo(AUTH_HREF.podtverzhdenie),
        },
      });
      if (failure) {
        if (isDomainRejected(failure)) {
          bypassFor.current = null;
          setDomainNote(true);
          return;
        }
        setError(describeAuthError(failure, cleanEmail));
        return;
      }
      dostignuta(CELI.registraciya);
      if (data.session !== null) {
        /* Подтверждение почты выключено в настройках — сразу в кабинет. */
        router.push(posleVhoda());
        return;
      }
      startCooldown();
      setSentTo(cleanEmail);
    } catch {
      setError(AUTH_ERRORS.network);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form ref={formRef} className="auth-form" onSubmit={submit} noValidate>
      <p className="auth-form__text">{REGISTER_FORM.intro}</p>
      <div className="field">
        <FieldLabel htmlFor={`${id}-name`}>{REGISTER_FORM.name}</FieldLabel>
        <Input
          id={`${id}-name`}
          name="name"
          type="text"
          autoComplete="name"
          placeholder={REGISTER_FORM.namePlaceholder}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          required
          disabled={busy}
        />
      </div>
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
            if (domainNote && !domainBlocked(event.target.value)) setDomainNote(false);
          }}
          onBlur={() => setDomainNote(domainBlocked(email))}
          aria-describedby={domainNote ? `${id}-domain` : undefined}
          required
          disabled={busy}
        />
        {domainNote ? (
          <div className="auth-form__domain" id={`${id}-domain`} role="status">
            <FieldMessage>
              {REGISTER_FORM.domain.before}{' '}
              <a
                href={`mailto:${operator.pochta}?subject=${encodeURIComponent(REGISTER_FORM.domain.subject)}`}
              >
                {REGISTER_FORM.domain.link}
              </a>
              {REGISTER_FORM.domain.after}
            </FieldMessage>
            <button
              type="button"
              className="auth-form__link"
              onClick={() => {
                bypassFor.current = email.trim().toLowerCase();
                setDomainNote(false);
                formRef.current?.requestSubmit();
              }}
            >
              {REGISTER_FORM.domain.added}
            </button>
          </div>
        ) : null}
      </div>
      <PasswordField
        label={REGISTER_FORM.password}
        value={password}
        onChange={setPassword}
        fresh
        autoComplete="new-password"
        disabled={busy}
      />
      <fieldset className="auth-form__roles">
        <legend className="field__label">{REGISTER_FORM.roleTitle}</legend>
        <RoleCards
          value={role}
          onChange={setRole}
          label={REGISTER_FORM.roleTitle}
          disabled={busy}
        />
      </fieldset>
      {role === 'student' ? (
        <div className="field">
          <FieldLabel htmlFor={`${id}-year`}>{REGISTER_FORM.birthYear}</FieldLabel>
          <Input
            id={`${id}-year`}
            name="birth-year"
            type="text"
            inputMode="numeric"
            autoComplete="bday-year"
            maxLength={4}
            placeholder={REGISTER_FORM.birthYearPlaceholder}
            value={birthYear}
            onChange={(event) => setBirthYear(event.target.value.replace(/\D/g, ''))}
            disabled={busy}
          />
          <FieldMessage>{REGISTER_FORM.birthYearHint}</FieldMessage>
        </div>
      ) : null}
      {needsParent ? (
        <div className="field">
          <FieldLabel htmlFor={`${id}-parent`}>{REGISTER_FORM.parentEmail}</FieldLabel>
          <Input
            id={`${id}-parent`}
            name="parent-email"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder={LOGIN_FORM.emailPlaceholder}
            value={parentEmail}
            onChange={(event) => setParentEmail(event.target.value)}
            disabled={busy}
          />
          <FieldMessage>{REGISTER_FORM.parentEmailHint}</FieldMessage>
        </div>
      ) : null}
      <ConsentChecks value={consents} onChange={setConsents} />
      <p className="auth-form__hint auth-form__politika">
        {REGISTER_FORM.politika.before}{' '}
        <a href={legalDocs.politika.href} target="_blank" rel="noopener">
          {REGISTER_FORM.politika.link}
        </a>
      </p>
      {error !== null ? <FieldMessage tone="error">{error}</FieldMessage> : null}
      <Button type="submit" size="lg" fullWidth loading={busy}>
        {REGISTER_FORM.submit}
      </Button>
      {!consents.soglashenie || !consents.soglasie ? (
        <FieldMessage className="auth-form__consents-hint">
          {REGISTER_FORM.consentsHint}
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
