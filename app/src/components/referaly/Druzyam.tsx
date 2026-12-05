'use client';

/**
 * /druzyam/?k=<код> — сюда ведёт личная ссылка-приглашение
 * (docs/referaly.md). Код запоминается в cookie на 90 дней и уходит с
 * формой регистрации; база связывает новый аккаунт с пригласившим.
 * Без кода (или с кривым) страница рассказывает, где взять свою ссылку.
 */

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { DRUZYAM as T } from '@/content/referaly';
import { AUTH_HREF } from '@/lib/auth/config';
import { useSessionUser } from '@/lib/auth/session';
import { OFERTA_HREF, rekvizityVidny } from '@/lib/legal/prodavets';
import { trackOdinRaz } from '@/lib/voronka/track';
import './referaly.css';

export function Druzyam() {
  const user = useSessionUser();
  /* null — ещё не прочитали адрес; false — кода нет или он кривой. */
  const [estKod, setEstKod] = useState<boolean | null>(null);

  useEffect(() => {
    const kod = new URLSearchParams(window.location.search).get('k') ?? '';
    void import('@/lib/voronka/otpravka').then(({ zapomnitRef }) => {
      const ok = kod !== '' && zapomnitRef(kod);
      setEstKod(ok);
      if (ok) trackOdinRaz('druzyam', 'referral_visit');
    });
  }, []);

  const sKodom = estKod !== false;

  return (
    <AppShell>
      <main className="app-main ref">
        <Breadcrumbs items={[{ label: 'Главная', href: '/' }, { label: T.crumb }]} />

        <header className="ref-geroy" data-testid="ref-geroy">
          <p className="ref-geroy__nad">{T.nadzagolovok}</p>
          <h1 className="t-h1 ref-geroy__h1">{T.h1}</h1>
          <p className="ref-geroy__lead">{sKodom ? T.lead : T.leadBezKoda}</p>
          <div className="ref-geroy__knopki">
            {user !== null ? (
              <Link className="btn btn--primary btn--lg" href={AUTH_HREF.kabinet}>
                {T.kabinet}
              </Link>
            ) : (
              <>
                <Link
                  className="btn btn--primary btn--lg"
                  href={AUTH_HREF.registraciya}
                  data-testid="ref-registraciya"
                >
                  {T.registraciya}
                </Link>
                <Link className="btn btn--secondary btn--lg" href={AUTH_HREF.voyti}>
                  {T.voyti}
                </Link>
              </>
            )}
          </div>
        </header>

        <section className="ref-blok" aria-labelledby="ref-shagi">
          <h2 id="ref-shagi" className="t-h2 ref-h2">
            {T.shagi.title}
          </h2>
          <ol className="ref-shagi">
            {T.shagi.items.map((s, i) => (
              <li key={s.title} className="ref-shag">
                <span className="ref-shag__n" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="ref-pravila">
            {T.pravila.nachalo}
            {/* Оферта ещё не опубликована — пункт называется без ссылки. */}
            {rekvizityVidny ? <a href={OFERTA_HREF}>{T.pravila.ssylka}</a> : T.pravila.ssylka}
            {T.pravila.konec}
          </p>
        </section>

        <section className="ref-blok" aria-labelledby="ref-chto">
          <h2 id="ref-chto" className="t-h2 ref-h2">
            {T.chto.title}
          </h2>
          <ul className="ref-karty">
            {T.chto.items.map((x) => (
              <li key={x.title} className="ref-karta">
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </AppShell>
  );
}
