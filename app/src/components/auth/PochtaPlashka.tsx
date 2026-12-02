'use client';

/**
 * Мягкая плашка «Подтвердите почту» (docs/registraciya.md). Вход после
 * регистрации — сразу, письмо со ссылкой шлёт рассыльщик. Пока почта не
 * подтверждена, работать можно, а нельзя только платить и выдавать ДЗ:
 * это проверяет база. Плашка объясняет это и даёт отправить письмо ещё
 * раз — не чаще раза в минуту (так же держит база).
 */

import { useEffect, useState } from 'react';
import { PLASHKA_POCHTY as T } from '@/content/auth';
import { PochtaError, otpravitPismoSnova, useMoyaPochta } from '@/lib/auth/pochta';
import { useSessionUser } from '@/lib/auth/session';
import './pochta-plashka.css';

const PAUZA = 60;

export function PochtaPlashka({ dlya = 'kabinet' }: { dlya?: 'kabinet' | 'oplata' | 'dz' }) {
  const user = useSessionUser();
  const podtverzhdena = useMoyaPochta();
  const [otpravleno, setOtpravleno] = useState(false);
  const [oshibka, setOshibka] = useState<string | null>(null);
  const [do_, setDo] = useState(0);
  const [seychas, setSeychas] = useState(() => Date.now());

  useEffect(() => {
    if (do_ <= seychas) return undefined;
    const t = window.setInterval(() => setSeychas(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [do_, seychas]);

  if (user === null || podtverzhdena !== false) return null;
  const ostalos = Math.max(0, Math.ceil((do_ - seychas) / 1000));

  const otpravit = async () => {
    setOshibka(null);
    try {
      await otpravitPismoSnova();
      setOtpravleno(true);
    } catch (e) {
      const kod = e instanceof PochtaError ? e.kod : 'oshibka';
      if (kod !== 'too_soon') {
        setOshibka(kod === 'too_many' ? T.mnogo : T.net);
        return;
      }
    }
    setDo(Date.now() + PAUZA * 1000);
    setSeychas(Date.now());
  };

  return (
    <section className="pochta-plashka" role="status" data-testid="pochta-plashka">
      <p className="pochta-plashka__t">
        <strong>{T.zagolovok}</strong> {T.tekst(user.email)} {T.zachem[dlya]}
      </p>
      <div className="pochta-plashka__d">
        {ostalos > 0 ? (
          <span className="pochta-plashka__muted">
            {otpravleno ? `${T.otpravleno} ` : ''}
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
