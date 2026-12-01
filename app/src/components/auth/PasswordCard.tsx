'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Card, FieldMessage } from '@/components/ui';
import { KABINET } from '@/content/auth';
import { AUTH_ERRORS, describeAuthError } from '@/lib/auth/errors';
import { passwordProblem } from '@/lib/auth/password';
import { PasswordField } from './PasswordField';

/**
 * Смена пароля в профиле: текущий пароль проверяется входом с ним,
 * затем новый сохраняется через updateUser. Сессия остаётся прежней.
 */
export function PasswordCard({ email }: { email: string }) {
  const t = KABINET.password;
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [fresh, setFresh] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const reset = () => {
    setCurrent('');
    setFresh('');
    setRepeat('');
    setError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const problem = passwordProblem(fresh, email);
    if (problem !== null) {
      setError(problem === 'short' ? AUTH_ERRORS.weakPassword : AUTH_ERRORS.simplePassword);
      return;
    }
    if (fresh !== repeat) {
      setError(t.mismatch);
      return;
    }
    if (fresh === current) {
      setError(t.same);
      return;
    }
    setBusy(true);
    try {
      const { getClient } = await import('@/lib/auth/client');
      const supabase = await getClient();
      const check = await supabase.auth.signInWithPassword({ email, password: current });
      if (check.error) {
        setError(t.wrongCurrent);
        return;
      }
      const { error: failure } = await supabase.auth.updateUser({ password: fresh });
      if (failure) {
        setError(describeAuthError(failure));
        return;
      }
      reset();
      setOpen(false);
      setSaved(true);
    } catch {
      setError(AUTH_ERRORS.network);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      className="kabinet__card"
      title={t.title}
      data-section="password"
      action={
        open ? null : (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              reset();
              setSaved(false);
              setOpen(true);
            }}
          >
            {t.change}
          </button>
        )
      }
    >
      {open ? (
        <form className="auth-form" onSubmit={submit} noValidate>
          <p className="auth-form__text">{t.lead}</p>
          <PasswordField
            label={t.current}
            value={current}
            onChange={setCurrent}
            autoComplete="current-password"
            name="current-password"
            disabled={busy}
          />
          <PasswordField
            label={t.fresh}
            value={fresh}
            onChange={setFresh}
            fresh
            autoComplete="new-password"
            name="new-password"
            disabled={busy}
          />
          <PasswordField
            label={t.repeat}
            value={repeat}
            onChange={setRepeat}
            autoComplete="new-password"
            name="repeat-password"
            disabled={busy}
          />
          {error !== null ? <FieldMessage tone="error">{error}</FieldMessage> : null}
          <div className="auth-form__actions">
            <Button type="submit" loading={busy}>
              {t.save}
            </Button>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
              {t.cancel}
            </Button>
          </div>
          <p className="auth-form__hint">{t.forgot}</p>
        </form>
      ) : saved ? (
        <p className="auth-form__ok" role="status">
          {t.saved}
        </p>
      ) : (
        <p className="auth-form__text">••••••••</p>
      )}
    </Card>
  );
}
