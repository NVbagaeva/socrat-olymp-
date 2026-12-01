import type { Metadata } from 'next';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { SeoTekstBlok } from '@/components/seo/SeoTekst';
import '@/components/seo/seo-tekst.css';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { VARIANTY as T } from '@/content/seo/varianty';
import { assetUrl } from '@/lib/assetUrl';

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
};

/**
 * «Варианты ЕГЭ по профильной математике 2027» — текстовый хаб всех
 * вариантов (SEO-SEMANTIC.md, A1). Инструменты живут отдельно:
 * генератор — /variant/, решение онлайн — /variant/onlayn/; здесь —
 * что это, чем отличается, как выглядят листы и ответы на вопросы.
 * Страница полностью статическая, весь текст — в HTML.
 */
export default function VariantyPage() {
  return (
    <AppShell active="variant">
      <main className="app-main">
        <Breadcrumbs items={[{ label: 'Главная', href: '/' }, { label: T.crumb }]} />
        <header>
          <h1 className="t-h1">{T.h1}</h1>
          <p className="vrt-geroy__lead">{T.lead}</p>
          <div className="vrt-knopki">
            {T.knopki.map((k) => (
              <Link
                key={k.href}
                className={k.primary ? 'btn btn--primary' : 'btn btn--secondary'}
                href={k.href}
              >
                {k.label}
              </Link>
            ))}
          </div>
        </header>

        <section aria-labelledby="vrt-kartochki">
          <h2 id="vrt-kartochki" className="t-h2 vrt-h2">
            {T.kartochki.title}
          </h2>
          <ul className="vrt-kartochki">
            {T.kartochki.items.map((k) => (
              <li key={k.href}>
                <Link className="vrt-kartochka" href={k.href}>
                  <span className="vrt-kartochka__title">{k.title} →</span>
                  <p className="vrt-kartochka__text">{k.text}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="vrt-listy">
          <h2 id="vrt-listy" className="t-h2 vrt-h2">
            {T.listy.title}
          </h2>
          <p className="vrt-listy__lead">{T.listy.lead}</p>
          <ul className="vrt-listy">
            {T.listy.items.map((l) => (
              <li key={l.src}>
                <figure className="vrt-list">
                  <img
                    src={assetUrl(l.src)}
                    alt={l.alt}
                    width={T.listy.width}
                    height={T.listy.height}
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption>{l.podpis}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        <SeoTekstBlok tekst={T.tekst} id="vrt" />
      </main>
    </AppShell>
  );
}
