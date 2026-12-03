import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { LID_STRANICA as T } from '@/content/lidStranica';
import { assetUrl } from '@/lib/assetUrl';
import { LID_VKL } from '@/lib/lid/config';
import { LidForma } from './LidForma';
import { LidTelegram } from './LidTelegram';
import './lid.css';

/** Пути превью — прямыми аргументами assetUrl (test:asset-versions). */
const PREVYU: Record<(typeof T.prevyu)[number]['src'], string> = {
  uchenik: assetUrl('/images/lid/variant-uchenik.webp'),
  uchitel: assetUrl('/images/lid/variant-uchitel.webp'),
};

/**
 * /besplatnyy-variant/ — лид-магнит отдельной страницей. Сверху
 * заголовок и превью двух листов, ниже два пути: почта (форма с
 * галочкой согласия — после отправки сразу кнопка на PDF) или подписка
 * на Telegram (личных данных не берём — кнопка на PDF открывается сразу).
 * Тексты — content/lidMagnit.ts (LID_STRANICA).
 */
export function BesplatnyyVariant() {
  return (
    <AppShell active="teacher">
      <main className="app-main bv" data-testid="besplatnyy-variant">
        <Breadcrumbs items={[{ label: 'Главная', href: '/' }, { label: T.crumb }]} />

        <header className="bv__geroy">
          <p className="bv__nad">{T.nadzagolovok}</p>
          <h1 className="t-h1 bv__h1">{T.h1}</h1>
          <p className="bv__lead">{T.lead}</p>
        </header>

        <div className="bv__prevyu">
          {T.prevyu.map((p) => (
            <figure key={p.src} className="bv__list">
              <img src={PREVYU[p.src]} alt={p.alt} width={760} height={1075} loading="eager" />
              <figcaption>{p.podpis}</figcaption>
            </figure>
          ))}
        </div>

        <section className="bv__vybor" aria-labelledby="bv-vybor">
          <h2 id="bv-vybor" className="t-h2">
            {T.vybor}
          </h2>
          <div className="bv__puti">
            {LID_VKL && (
              <div className="bv__put" data-testid="bv-pochta">
                <h3>{T.pochta.zagolovok}</h3>
                <p>{T.pochta.lead}</p>
                <LidForma mesto="stranica" zagolovok={false} vlozhennaya pdfSrazu />
              </div>
            )}
            <div className="bv__put" data-testid="bv-telegram">
              <h3>{T.telegram.zagolovok}</h3>
              <p>{T.telegram.lead}</p>
              <LidTelegram />
            </div>
          </div>
        </section>

        <section className="bv__dalshe">
          <h2 className="t-h3">{T.dalshe.zagolovok}</h2>
          <p>{T.dalshe.lead}</p>
          <Link className="btn btn--secondary" href={T.dalshe.href}>
            {T.dalshe.knopka}
          </Link>
        </section>
      </main>
    </AppShell>
  );
}
