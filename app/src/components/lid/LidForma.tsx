'use client';

/**
 * Форма лид-магнита (docs/lid-magnit.md): почта, роль и одна галочка
 * согласия — и вариант ЕГЭ в PDF приходит письмом сразу. После отправки
 * на месте формы — «Готово» и кнопка «Забрать ещё 2 варианта в Telegram».
 *
 * Защита — на стороне базы (lead_ostavit): ловушка для ботов, лимит по
 * IP. Капчи нет. Мягкая проверка домена почты — как при регистрации.
 *
 * Без флага NEXT_PUBLIC_LID_MAGNIT (lib/lid/config.ts) форма не рисуется.
 */

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button, Checkbox, FieldMessage, Input, Radio } from '@/components/ui';
import { LID_PDF_HREF, LID_PDF_TEXT, LID_TELEGRAM, LID_TEXT as T } from '@/content/lidMagnit';
import { legalDocs } from '@/content/legal/documents';
import { pochtaPrinimaetsya } from '@/lib/auth/pochtaMx';
import { OFERTA_HREF, rekvizityVidny } from '@/lib/legal/prodavets';
import { LID_VKL, type LidMesto, type LidRol } from '@/lib/lid/config';
import { LidError, ostavitPochtu } from '@/lib/lid/otpravit';
import { trackOdinRaz } from '@/lib/voronka/track';
import './lid.css';

/** Почту уже оставили в этом браузере — окно на выходе с тарифов не нужно. */
export const LID_OTPRAVLEN = 'budetege:lid:otpravlen';

const POCHTA = /^[^\s<>@,;:"'()]+@[^\s<>@,;:"'()]+\.[^\s<>@,;:"'()]+$/;

export function LidForma({
  mesto,
  id,
  zagolovok = true,
  rolPoUmolchaniyu,
  vlozhennaya = false,
  pdfSrazu = false,
}: {
  mesto: LidMesto;
  /** id блока — для якоря (/dlya-uchitelya/#variant-pdf). */
  id?: string;
  /** Заголовок и подводка; в окне ограничения их заменяет кнопка. */
  zagolovok?: boolean;
  rolPoUmolchaniyu?: LidRol;
  /** Внутри другого окна — без своей карточки. */
  vlozhennaya?: boolean;
  /** После отправки — сразу кнопка «Открыть вариант» (страница лид-магнита). */
  pdfSrazu?: boolean;
}) {
  const uid = useId();
  const blok = useRef<HTMLElement>(null);
  const [email, setEmail] = useState('');
  const [rol, setRol] = useState<LidRol | null>(rolPoUmolchaniyu ?? null);
  const [soglasie, setSoglasie] = useState(false);
  const [hp, setHp] = useState('');
  const [busy, setBusy] = useState(false);
  const [oshibka, setOshibka] = useState<string | null>(null);
  const [gotovo, setGotovo] = useState<string | null>(null);

  /* Воронка: форму увидели (один раз на место за загрузку страницы). */
  useEffect(() => {
    const el = blok.current;
    if (el === null || !LID_VKL) return undefined;
    const nablyudatel = new IntersectionObserver((zapisi) => {
      if (zapisi.some((z) => z.isIntersecting)) {
        trackOdinRaz(`lid:${mesto}`, 'lead_magnet_open', { mesto });
        nablyudatel.disconnect();
      }
    });
    nablyudatel.observe(el);
    return () => nablyudatel.disconnect();
  }, [mesto]);

  if (!LID_VKL) return null;

  const otpravit = async (e: FormEvent) => {
    e.preventDefault();
    setOshibka(null);
    const adres = email.trim();
    if (!POCHTA.test(adres)) return setOshibka(T.oshibki.bad_email);
    if (rol === null) return setOshibka(T.oshibki.bad_rol);
    if (!soglasie) return setOshibka(T.oshibki.consent_required);
    setBusy(true);
    try {
      if (!(await pochtaPrinimaetsya(adres))) {
        setOshibka(T.oshibki.mx);
        return;
      }
      await ostavitPochtu({ email: adres, rol, mesto, hp });
      setGotovo(adres);
      try {
        window.localStorage.setItem(LID_OTPRAVLEN, '1');
      } catch {
        /* без хранилища */
      }
    } catch (err) {
      const kod = err instanceof LidError ? err.code : 'oshibka';
      setOshibka(T.oshibki[kod as keyof typeof T.oshibki] ?? T.oshibki.oshibka);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      ref={blok}
      id={id}
      className={vlozhennaya ? 'lid lid--vlozhennaya' : 'lid'}
      data-lid={mesto}
      aria-labelledby={`${uid}-z`}
    >
      {zagolovok ? (
        <>
          <h2 id={`${uid}-z`} className="lid__zagolovok">
            {T.zagolovok}
          </h2>
          <p className="lid__lead">{T.lead}</p>
        </>
      ) : (
        <h2 id={`${uid}-z`} className="sr-only">
          {T.zagolovok}
        </h2>
      )}
      {gotovo !== null ? (
        <div className="lid__gotovo" role="status" data-testid="lid-gotovo">
          {pdfSrazu ? (
            <>
              <a
                className="btn btn--primary btn--lg"
                href={LID_PDF_HREF}
                target="_blank"
                rel="noopener"
                data-testid="lid-pdf"
              >
                {LID_PDF_TEXT.otkryt}
              </a>
              <p>{LID_PDF_TEXT.kopiya}</p>
            </>
          ) : (
            <>
              <p>{T.gotovo(gotovo)}</p>
              <a className="btn btn--primary" href={LID_TELEGRAM} target="_blank" rel="noopener">
                {T.telegram}
              </a>
            </>
          )}
        </div>
      ) : (
        <form className="lid__forma" onSubmit={otpravit} noValidate>
          <label className="lid__pole">
            <span className="lid__metka">{T.pochta}</span>
            <Input
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              placeholder={T.pochtaPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={busy}
              required
            />
          </label>
          <fieldset className="lid__roli">
            <legend className="lid__metka">{T.rol}</legend>
            {(['uchitel', 'uchenik'] as const).map((r) => (
              <Radio
                key={r}
                name={`${uid}-rol`}
                value={r}
                checked={rol === r}
                onChange={() => setRol(r)}
                disabled={busy}
              >
                {T.roli[r]}
              </Radio>
            ))}
          </fieldset>
          {/* Ловушка для ботов: не видна людям и экранному диктору. */}
          <div className="lid__lovushka" aria-hidden="true">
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
          <Checkbox
            name="lid-soglasie"
            checked={soglasie}
            onChange={(e) => setSoglasie(e.target.checked)}
            disabled={busy}
          >
            {T.galochka.nachalo}{' '}
            <a href={legalDocs.politika.href} target="_blank" rel="noopener">
              {T.galochka.politika}
            </a>
            {T.galochka.otpiska}
            {rekvizityVidny ? (
              <>
                {' '}
                <a href={OFERTA_HREF} target="_blank" rel="noopener">
                  {T.galochka.oferta}
                </a>
                .
              </>
            ) : null}
          </Checkbox>
          {oshibka !== null ? <FieldMessage tone="error">{oshibka}</FieldMessage> : null}
          <Button type="submit" loading={busy} data-testid="lid-knopka">
            {T.knopka}
          </Button>
        </form>
      )}
    </section>
  );
}
