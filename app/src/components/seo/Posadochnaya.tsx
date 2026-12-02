import Link from 'next/link';
import { LidForma } from '@/components/lid/LidForma';
import { LID_YAKOR } from '@/content/lidMagnit';
import type { LidMesto } from '@/lib/lid/config';
import { AppShell } from '@/components/layout/AppShell';
import { Breadcrumbs, type Crumb } from '@/components/ui/Breadcrumbs';
import { assetUrl } from '@/lib/assetUrl';
import { SeoTekstBlok, type SeoTekst } from './SeoTekst';
import './seo-tekst.css';

interface Knopka {
  label: string;
  href: string;
  primary: boolean;
}

interface Kartochka {
  title: string;
  text: string;
  href: string;
}

interface List {
  src: string;
  alt: string;
  podpis: string;
}

export interface PosadochnayaDannye {
  h1: string;
  lead: string;
  knopki: readonly Knopka[];
  kartochki?: { title: string; items: readonly Kartochka[] };
  listy?: { title: string; lead: string; items: readonly List[]; width: number; height: number };
  tekst: SeoTekst;
}

/**
 * Посадочная страница: заголовок и кнопки, карточки разделов, снимки
 * листов, текст с вопросами-ответами. Одна разметка на /varianty/,
 * /varianty/onlayn/ и /dlya-uchitelya/; тексты — content/seo/.
 * Серверная: весь текст — в HTML, поисковику не нужен JS.
 */
export function Posadochnaya({
  d,
  crumbs,
  active,
  id,
  lid,
}: {
  d: PosadochnayaDannye;
  crumbs: Crumb[];
  active: string;
  id: string;
  /** Форма лид-магнита под первым экраном (docs/lid-magnit.md). */
  lid?: LidMesto;
}) {
  return (
    <AppShell active={active}>
      <main className="app-main">
        <Breadcrumbs items={crumbs} />
        <header>
          <h1 className="t-h1">{d.h1}</h1>
          <p className="vrt-geroy__lead">{d.lead}</p>
          <div className="vrt-knopki">
            {d.knopki.map((k) => (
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

        {lid ? <LidForma mesto={lid} id={LID_YAKOR} rolPoUmolchaniyu="uchitel" /> : null}

        {d.kartochki ? (
          <section aria-labelledby={`${id}-kartochki`}>
            <h2 id={`${id}-kartochki`} className="t-h2 vrt-h2">
              {d.kartochki.title}
            </h2>
            <ul className="vrt-kartochki">
              {d.kartochki.items.map((k) => (
                <li key={k.href}>
                  <Link className="vrt-kartochka" href={k.href}>
                    <span className="vrt-kartochka__title">{k.title} →</span>
                    <p className="vrt-kartochka__text">{k.text}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {d.listy ? (
          <section aria-labelledby={`${id}-listy`}>
            <h2 id={`${id}-listy`} className="t-h2 vrt-h2">
              {d.listy.title}
            </h2>
            <p className="vrt-listy__lead">{d.listy.lead}</p>
            <ul className="vrt-listy">
              {d.listy.items.map((l) => (
                <li key={l.src}>
                  <figure className="vrt-list">
                    <img
                      src={assetUrl(l.src)}
                      alt={l.alt}
                      width={d.listy!.width}
                      height={d.listy!.height}
                      loading="lazy"
                      decoding="async"
                    />
                    <figcaption>{l.podpis}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <SeoTekstBlok tekst={d.tekst} id={id} />
      </main>
    </AppShell>
  );
}
