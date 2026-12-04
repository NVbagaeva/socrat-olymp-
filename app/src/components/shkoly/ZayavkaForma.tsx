'use client';

/**
 * Форма «Запросить пилот на две недели» (docs/shkoly.md): школа,
 * должность, имя, почта, телефон по желанию, комментарий и галочка
 * согласия со ссылкой на политику. Защита — в базе (shkola_zayavka):
 * ловушка для ботов и лимит по IP; согласие — текущей редакции.
 *
 * Без флага NEXT_PUBLIC_SHKOLY (lib/shkoly/config.ts) вместо формы —
 * просьба написать на почту.
 */

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button, Checkbox, FieldMessage, Input } from '@/components/ui';
import { legalDocs } from '@/content/legal/documents';
import { DLYA_SHKOL } from '@/content/shkoly';
import { pochtaPrinimaetsya } from '@/lib/auth/pochtaMx';
import { operator } from '@/lib/legal/operator';
import { otpravitZayavku, ShkolaError } from '@/lib/shkoly/api';
import { SHKOLY_VKL } from '@/lib/shkoly/config';
import { trackOdinRaz } from '@/lib/voronka/track';
import './shkoly.css';

const T = DLYA_SHKOL.forma;
const POCHTA = /^[^\s<>@,;:"'()]+@[^\s<>@,;:"'()]+\.[^\s<>@,;:"'()]+$/;
const TELEFON = /^\+?[0-9][0-9 ()-]{5,22}$/;

type Pole = 'shkola' | 'dolzhnost' | 'imya' | 'email' | 'telefon' | 'kommentariy';

export function ZayavkaForma({ id }: { id: string }) {
  const uid = useId();
  const blok = useRef<HTMLElement>(null);
  const [polya, setPolya] = useState<Record<Pole, string>>({
    shkola: '',
    dolzhnost: '',
    imya: '',
    email: '',
    telefon: '',
    kommentariy: '',
  });
  const [soglasie, setSoglasie] = useState(false);
  const [hp, setHp] = useState('');
  const [busy, setBusy] = useState(false);
  const [oshibka, setOshibka] = useState<string | null>(null);
  const [gotovo, setGotovo] = useState<string | null>(null);

  /* Воронка: форму увидели. */
  useEffect(() => {
    const el = blok.current;
    if (el === null || !SHKOLY_VKL) return undefined;
    const nablyudatel = new IntersectionObserver((zapisi) => {
      if (zapisi.some((z) => z.isIntersecting)) {
        trackOdinRaz('shkoly:forma', 'school_form_open');
        nablyudatel.disconnect();
      }
    });
    nablyudatel.observe(el);
    return () => nablyudatel.disconnect();
  }, []);

  const pole = (p: Pole) => ({
    value: polya[p],
    disabled: busy,
    onChange: (e: { target: { value: string } }) =>
      setPolya((x) => ({ ...x, [p]: e.target.value })),
  });

  const otpravit = async (e: FormEvent) => {
    e.preventDefault();
    setOshibka(null);
    const p = polya;
    if (p.shkola.trim().length < 2) return setOshibka(T.oshibki.bad_shkola);
    if (p.dolzhnost.trim().length < 2) return setOshibka(T.oshibki.bad_dolzhnost);
    if (p.imya.trim().length < 2) return setOshibka(T.oshibki.bad_imya);
    if (!POCHTA.test(p.email.trim())) return setOshibka(T.oshibki.bad_email);
    if (p.telefon.trim() !== '' && !TELEFON.test(p.telefon.trim()))
      return setOshibka(T.oshibki.bad_telefon);
    if (p.kommentariy.length > 1000) return setOshibka(T.oshibki.bad_kommentariy);
    if (!soglasie) return setOshibka(T.oshibki.consent_required);
    setBusy(true);
    try {
      if (!(await pochtaPrinimaetsya(p.email.trim()))) {
        setOshibka(T.oshibki.mx);
        return;
      }
      await otpravitZayavku({ ...p, hp });
      setGotovo(p.email.trim());
    } catch (err) {
      const kod = err instanceof ShkolaError ? err.code : 'oshibka';
      setOshibka(T.oshibki[kod as keyof typeof T.oshibki] ?? T.oshibki.oshibka);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      ref={blok}
      id={id}
      className="shk-forma"
      aria-labelledby={`${uid}-z`}
      data-testid="shk-forma"
    >
      <h2 id={`${uid}-z`} className="shk-forma__h">
        {T.title}
      </h2>
      <p className="shk-forma__lead">{T.lead}</p>
      {!SHKOLY_VKL ? (
        <p>{T.pochtoy(operator.pochta)}</p>
      ) : gotovo !== null ? (
        <p role="status" data-testid="shk-forma-gotovo">
          {T.gotovo(gotovo)}
        </p>
      ) : (
        <form onSubmit={otpravit} noValidate>
          <div className="shk-forma__polya">
            <label className="shk-forma__pole shk-forma__pole--shiroko">
              <span className="shk-forma__metka">{T.shkola}</span>
              <Input
                name="shkola"
                autoComplete="organization"
                placeholder={T.shkolaPlaceholder}
                maxLength={200}
                {...pole('shkola')}
              />
            </label>
            <label className="shk-forma__pole">
              <span className="shk-forma__metka">{T.dolzhnost}</span>
              <Input
                name="dolzhnost"
                autoComplete="organization-title"
                placeholder={T.dolzhnostPlaceholder}
                maxLength={100}
                {...pole('dolzhnost')}
              />
            </label>
            <label className="shk-forma__pole">
              <span className="shk-forma__metka">{T.imya}</span>
              <Input
                name="imya"
                autoComplete="name"
                placeholder={T.imyaPlaceholder}
                maxLength={100}
                {...pole('imya')}
              />
            </label>
            <label className="shk-forma__pole">
              <span className="shk-forma__metka">{T.pochta}</span>
              <Input
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={T.pochtaPlaceholder}
                {...pole('email')}
              />
            </label>
            <label className="shk-forma__pole">
              <span className="shk-forma__metka">
                {T.telefon} <small>— {T.neobyazatelno}</small>
              </span>
              <Input
                name="telefon"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder={T.telefonPlaceholder}
                maxLength={24}
                {...pole('telefon')}
              />
            </label>
            <label className="shk-forma__pole shk-forma__pole--shiroko">
              <span className="shk-forma__metka">
                {T.kommentariy} <small>— {T.neobyazatelno}</small>
              </span>
              <textarea
                className="input"
                name="kommentariy"
                placeholder={T.kommentariyPlaceholder}
                maxLength={1000}
                rows={3}
                {...pole('kommentariy')}
              />
            </label>
          </div>
          {/* Ловушка для ботов: не видна людям и экранному диктору. */}
          <div className="shk-forma__lovushka" aria-hidden="true">
            <label>
              Сайт
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={hp}
                onChange={(e) => setHp(e.target.value)}
              />
            </label>
          </div>
          <div className="shk-forma__niz">
            <Checkbox
              name="shk-soglasie"
              checked={soglasie}
              onChange={(e) => {
                setSoglasie(e.target.checked);
                setOshibka(null);
              }}
              disabled={busy}
            >
              {T.galochka.nachalo}{' '}
              <a href={legalDocs.politika.href} target="_blank" rel="noopener">
                {T.galochka.politika}
              </a>
              {T.galochka.konec}
            </Checkbox>
            {oshibka !== null ? <FieldMessage tone="error">{oshibka}</FieldMessage> : null}
            <Button type="submit" size="lg" loading={busy} data-testid="shk-forma-knopka">
              {T.knopka}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
