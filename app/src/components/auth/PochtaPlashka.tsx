'use client';

/**
 * Мягкая плашка «Подтвердите почту» (docs/registraciya.md). Вход после
 * регистрации — сразу, письмо со ссылкой шлёт рассыльщик. Пока почта не
 * подтверждена, работать можно, а нельзя только платить и выдавать ДЗ:
 * это проверяет база. Плашка объясняет это и даёт отправить письмо ещё
 * раз — не чаще раза в минуту (так же держит база). Вместо ссылки
 * можно ввести код из письма: 6 цифр, сутки, 5 попыток на письмо.
 */

import { useEffect, useState, type FormEvent } from 'react';
import { PLASHKA_POCHTY as T } from '@/content/auth';
import { PochtaError, otpravitPismoSnova, useMoyaPochta, vvestiKod } from '@/lib/auth/pochta';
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
  const [kod, setKod] = useState('');
  const [kodOshibka, setKodOshibka] = useState<string | null>(null);
  const [proveryaem, setProveryaem] = useState(false);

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

  const podtverdit = async (e: FormEvent) => {
    e.preventDefault();
    if (proveryaem || kod.length !== 6) return;
    setKodOshibka(null);
    setProveryaem(true);
    try {
      const otvet = await vvestiKod(user.id, kod);
      if (!otvet.ok) setKodOshibka(T.kod.neveren(otvet.ostalos));
    } catch (err) {
      const k = err instanceof PochtaError ? err.kod : 'oshibka';
      setKodOshibka(
        k === 'kod_ustarel' ? T.kod.ustarel : k === 'too_many_kod' ? T.kod.mnogo : T.net,
      );
    } finally {
      setProveryaem(false);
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
      <form className="pochta-plashka__kod" onSubmit={(e) => void podtverdit(e)}>
        <label className="pochta-plashka__kod-label" htmlFor="pochta-kod">
          {T.kod.label}
        </label>
        <input
          id="pochta-kod"
          className="pochta-plashka__kod-pole"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          placeholder="000000"
          value={kod}
          onChange={(e) => setKod(e.target.value.replace(/\D/g, '').slice(0, 6))}
          data-testid="pochta-kod"
        />
        <button
          type="submit"
          className="btn btn--primary btn--sm"
          disabled={kod.length !== 6 || proveryaem}
          data-testid="pochta-kod-ok"
        >
          {T.kod.knopka}
        </button>
      </form>
      <p className="pochta-plashka__muted pochta-plashka__net">{T.netPisma}</p>
      {kodOshibka !== null ? <p className="pochta-plashka__oshibka">{kodOshibka}</p> : null}
      {oshibka !== null ? <p className="pochta-plashka__oshibka">{oshibka}</p> : null}
    </section>
  );
}
