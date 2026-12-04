import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { AvtorPlashka } from '@/components/avtor/AvtorPlashka';
import { TarifyKratko } from '@/components/landing/TarifyKratko';
import { LidForma } from '@/components/lid/LidForma';
import { SeoTekstBlok } from '@/components/seo/SeoTekst';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { LID_YAKOR } from '@/content/lidMagnit';
import { SHKOLY_PRIZYV } from '@/content/shkoly';
import { SHKOLY_HREF } from '@/lib/shkoly/links';
import { UCHITELYU as T } from '@/content/seo/uchitelyu';
import { UCHITELYU_SNIMKI } from '@/content/uchitelyuSnimki';
import { assetUrl } from '@/lib/assetUrl';
import { uchitelyuJsonLd } from '@/lib/jsonLd';
import { PAYMENTS_ENABLED, TSENA_30, TSENA_DO_EGE } from '@/lib/tarify/config';
import '@/components/seo/seo-tekst.css';
import './uchitelyu.css';

/** Пути снимков — прямыми аргументами assetUrl (test:asset-versions). */
const SNIMOK_SRC: Record<keyof typeof UCHITELYU_SNIMKI, string> = {
  'list-uchenik': assetUrl('/images/uchitelyu/list-uchenik.webp'),
  'list-uchitel': assetUrl('/images/uchitelyu/list-uchitel.webp'),
  'list-reshenie': assetUrl('/images/uchitelyu/list-reshenie.webp'),
  sobrat: assetUrl('/images/uchitelyu/sobrat.webp'),
  'chertezh-3': assetUrl('/images/uchitelyu/chertezh-3.webp'),
};

/**
 * /dlya-uchitelya/ — главный продающий и поисковый вход (шаг 5 плана
 * воронки, docs/dlya-uchitelya.md). Порядок: боль → решение и кнопка →
 * настоящие снимки → три шага → тарифы коротко с возвратом → форма
 * лид-магнита → автор → текст и вопросы для поиска.
 * Серверная: весь текст — в HTML; клиентская только форма.
 */
export function Uchitelyu() {
  return (
    <AppShell active="teacher">
      <main className="app-main uch">
        <Breadcrumbs items={[{ label: 'Главная', href: '/' }, { label: T.crumb }]} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: uchitelyuJsonLd({
              name: 'Генератор вариантов ЕГЭ по профильной математике для учителя',
              description: T.description,
              url: '/dlya-uchitelya/',
              tseny: PAYMENTS_ENABLED
                ? [
                    { name: 'Бесплатно', price: 0 },
                    { name: '30 дней', price: TSENA_30 },
                    { name: 'До ЕГЭ', price: TSENA_DO_EGE },
                  ]
                : [],
            }),
          }}
        />

        <header className="uch-geroy">
          <p className="uch-geroy__nad">{T.nadzagolovok}</p>
          <h1 className="t-h1 uch-geroy__h1">{T.h1}</h1>
          <p className="uch-geroy__bol">{T.bol}</p>
          <p className="uch-geroy__reshenie">{T.reshenie}</p>
          <div className="uch-geroy__knopki">
            {T.knopki.map((k) => (
              <Link
                key={k.href}
                className={k.primary ? 'btn btn--primary btn--lg' : 'btn btn--secondary btn--lg'}
                href={k.href}
              >
                {k.label}
              </Link>
            ))}
          </div>
        </header>

        <section className="uch-blok" aria-labelledby="uch-snimki">
          <h2 id="uch-snimki" className="t-h2 uch-h2">
            {T.snimki.title}
          </h2>
          <p className="uch-lead">{T.snimki.lead}</p>
          <ul className="uch-snimki">
            {T.snimki.items.map((s) => {
              const r = UCHITELYU_SNIMKI[s.imya];
              return (
                <li key={s.imya} className={`uch-snimok uch-snimok--${s.imya}`}>
                  <figure>
                    <img
                      src={SNIMOK_SRC[s.imya]}
                      alt={s.alt}
                      width={r.w}
                      height={r.h}
                      loading="lazy"
                      decoding="async"
                    />
                    <figcaption>{s.podpis}</figcaption>
                  </figure>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="uch-blok" aria-labelledby="uch-shagi">
          <h2 id="uch-shagi" className="t-h2 uch-h2">
            {T.shagi.title}
          </h2>
          <ol className="uch-shagi">
            {T.shagi.items.map((s, i) => (
              <li key={s.title} className="uch-shag">
                <span className="uch-shag__n" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="uch-shag__z">{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="uch-shagi__knopka">
            <Link className="btn btn--primary" href={T.knopki[0].href}>
              {T.knopki[0].label}
            </Link>
          </p>
        </section>

        <TarifyKratko vnutri />

        <LidForma mesto="dlya-uchitelya" id={LID_YAKOR} rolPoUmolchaniyu="uchitel" />

        <p className="uch-shkoly">
          {SHKOLY_PRIZYV.tekst}{' '}
          <Link href={SHKOLY_HREF.dlyaShkol} data-testid="uch-shkoly">
            {SHKOLY_PRIZYV.ssylka}
          </Link>
        </p>

        <section className="uch-avtor" aria-labelledby="uch-avtor">
          <h2 id="uch-avtor" className="sr-only">
            {T.avtor.title}
          </h2>
          <p>{T.avtor.tekst}</p>
          <AvtorPlashka />
        </section>

        <SeoTekstBlok tekst={T.tekst} id="uch" />
      </main>
    </AppShell>
  );
}
