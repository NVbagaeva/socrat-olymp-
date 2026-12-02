'use client';

/**
 * Мягкая плашка «Подтвердите почту» (docs/registraciya.md). Вход после
 * регистрации — сразу, письмо со ссылкой уходит в фоне. Пока почта не
 * подтверждена, работать можно, а нельзя только платить и выдавать ДЗ:
 * это проверяет база. Плашка объясняет это и даёт отправить письмо ещё
 * раз — не чаще раза в минуту, как держит служба входа.
 *
 * Подтвердил на телефоне, а плашка висит на компьютере: при показе она
 * один раз обновляет сессию — служба входа вернёт свежую отметку.
 */

import { useEffect, useState } from 'react';
import { PLASHKA_POCHTY as T } from '@/content/auth';
import { AUTH_HREF } from '@/lib/auth/config';
import { describeAuthError } from '@/lib/auth/errors';
import { useSessionUser } from '@/lib/auth/session';
import './pochta-plashka.css';

const PAUZA = 60;
let obnovlyali = false;

export function PochtaPlashka({ dlya = 'kabinet' }: { dlya?: 'kabinet' | 'oplata' | 'dz' }) {
  const user = useSessionUser();
  const [sostoyanie, setSostoyanie] = useState<'zhdu' | 'otpravleno' | 'oshibka'>('zhdu');
  const [oshibka, setOshibka] = useState<string | null>(null);
  const [do_, setDo] = useState(0);
  const [seychas, setSeychas] = useState(() => Date.now());

  const nuzhna = user !== null && !user.pochtaPodtverzhdena;

  useEffect(() => {
    if (!nuzhna || obnovlyali) return;
    obnovlyali = true;
    void import('@/lib/auth/client')
      .then(({ getClient }) => getClient())
      .then((sb) => sb.auth.refreshSession())
      .catch(() => {});
  }, [nuzhna]);

  useEffect(() => {
    if (do_ <= seychas) return undefined;
    const t = window.setInterval(() => setSeychas(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [do_, seychas]);

  if (!nuzhna) return null;
  const ostalos = Math.max(0, Math.ceil((do_ - seychas) / 1000));

  const otpravit = async () => {
    setOshibka(null);
    try {
      const { getClient } = await import('@/lib/auth/client');
      const sb = await getClient();
      const { error } = await sb.auth.resend({
        type: 'signup',
        email: user.email,
        options: { emailRedirectTo: `${window.location.origin}${AUTH_HREF.podtverzhdenie}` },
      });
      if (error) {
        setOshibka(describeAuthError(error, user.email));
        setSostoyanie('oshibka');
        return;
      }
      setSostoyanie('otpravleno');
      setDo(Date.now() + PAUZA * 1000);
      setSeychas(Date.now());
    } catch {
      setOshibka(T.net);
      setSostoyanie('oshibka');
    }
  };

  return (
    <section className="pochta-plashka" role="status" data-testid="pochta-plashka">
      <p className="pochta-plashka__t">
        <strong>{T.zagolovok}</strong> {T.tekst(user.email)} {T.zachem[dlya]}
      </p>
      <div className="pochta-plashka__d">
        {ostalos > 0 ? (
          <span className="pochta-plashka__muted">
            {sostoyanie === 'otpravleno' ? `${T.otpravleno} ` : ''}
            {T.pauza(ostalos)}
          </span>
        ) : (
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => void otpravit()}
            data-testid="pochta-eshche-raz"
          >
            {T.eshcheRaz}
          </button>
        )}
      </div>
      {oshibka !== null ? <p className="pochta-plashka__oshibka">{oshibka}</p> : null}
    </section>
  );
}
