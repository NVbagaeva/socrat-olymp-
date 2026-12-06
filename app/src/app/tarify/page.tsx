import type { Metadata } from 'next';
import { ogStranicy } from '@/lib/og';
import { SiteFooter, SiteHeader } from '@/components/layout';
import {
  Garantii,
  KakEtoRabotaet,
  PodskazkiBlok,
  Shkoly,
  Voprosy,
} from '@/components/tarify/Bloki';
import { TriKolonki } from '@/components/tarify/TriKolonki';
import { LidVyhod } from '@/components/lid/LidVyhod';
import '@/components/lid/lid.css';
import { TARIFY } from '@/content/tarify';
import {
  PAYMENTS_ENABLED,
  PERIOD_DNEY,
  TARIFY_HREF,
  TSENA_30,
  tsenaDoEge,
} from '@/lib/tarify/config';
import '@/components/tarify/tarify.css';
import './stranica.css';

export const metadata: Metadata = {
  title: TARIFY.meta.title,
  description: TARIFY.meta.description,
  openGraph: ogStranicy(TARIFY.meta.title, TARIFY.meta.description, '/og/og-tarify.jpg'),
};

/**
 * Разметка Offer для поисковиков — только при включённой оплате:
 * предложение, которое нельзя купить, поисковику показывать нельзя.
 */
function OfferRazmetka() {
  if (!PAYMENTS_ENABLED) return null;
  /* Один тариф: цена одна для ролей (без флага price_ladder). */
  const ege = tsenaDoEge('repetitor');
  const offers = [
    {
      '@type': 'Offer',
      name: `Полный доступ — ${PERIOD_DNEY} дней`,
      price: TSENA_30,
      priceCurrency: 'RUB',
      url: `https://budetege.ru${TARIFY_HREF}`,
    },
    ...(ege === null
      ? []
      : [
          {
            '@type': 'Offer',
            name: 'Полный доступ — до ЕГЭ',
            price: ege,
            priceCurrency: 'RUB',
            url: `https://budetege.ru${TARIFY_HREF}`,
          },
        ]),
  ];
  const json = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Будет на ЕГЭ — подготовка к ЕГЭ по профильной математике',
    offers,
  };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }} />
  );
}

export default function TarifyPage() {
  const { shapka } = TARIFY;
  return (
    <div className="tarify-stranica">
      <SiteHeader className="site-head--steklo" currentHref={TARIFY_HREF} />
      <main className="tf tf--b">
        <div className="tf-aura" aria-hidden="true">
          <span className="tf-aura__siniy" />
          <span className="tf-aura__teplyy" />
          <span className="tf-aura__terra" />
        </div>

        <header className="tf-shapka">
          <p className="tf-shapka__nad">{shapka.nad}</p>
          <h1 className="tf-shapka__zagolovok">{shapka.zagolovok}</h1>
          <p className="tf-shapka__lid">{shapka.lid}</p>
        </header>

        <TriKolonki />
        <Garantii />
        <PodskazkiBlok />
        <KakEtoRabotaet />
        <Voprosy />
        <Shkoly />
        <LidVyhod />
      </main>
      <SiteFooter className="site-foot--steklo" />
      <OfferRazmetka />
    </div>
  );
}
