import Link from 'next/link';
import type { ReactNode } from 'react';
import { SiteFooter, SiteHeader } from '@/components/layout';
import { Breadcrumbs, type Crumb } from '@/components/ui/Breadcrumbs';
import { SeoTekstBlok } from '@/components/seo/SeoTekst';
import type { OgeStranicaSeo } from '@/content/oge/seo';
import { ogeJsonLd } from '@/lib/jsonLd';
import './oge.css';

/**
 * Страница раздела ОГЭ: крошки, заголовок с лидом, содержимое (карточки
 * заданий, сюжетов, вариантов) и текст с вопросами-ответами. Серверная:
 * весь текст лежит в HTML, поисковику не нужен JS. Структурированные
 * данные — Course, BreadcrumbList, ItemList (lib/jsonLd.ts) и FAQPage
 * (SeoTekstBlok).
 */
export function OgeStranica({
  d,
  url,
  crumbs,
  spisok,
  children,
}: {
  d: OgeStranicaSeo;
  url: string;
  crumbs: (Crumb & { href: string })[];
  spisok?: readonly { name: string; url?: string }[];
  children: ReactNode;
}) {
  const vse: Crumb[] = [...crumbs, { label: d.crumb }];
  return (
    <>
      <SiteHeader current="oge" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ogeJsonLd({
            name: d.h1,
            description: d.description,
            url,
            crumbs: [
              ...crumbs.map((c) => ({ name: c.label, url: c.href })),
              { name: d.crumb, url },
            ],
            ...(spisok === undefined ? {} : { spisok }),
          }),
        }}
      />
      {/* Своя страница сайта, а не оболочка кабинета: в сайдбаре кабинета —
          задания ЕГЭ, девятикласснику они ни к чему. */}
      <main className="oge">
        <Breadcrumbs items={vse} />
        <header className="oge-geroy">
          <span className="oge-geroy__metka">9 класс</span>
          <h1 className="t-h1 oge-geroy__h1">{d.h1}</h1>
          <p className="oge-geroy__lead">{d.lead}</p>
        </header>
        {children}
        <SeoTekstBlok tekst={d.tekst} id="oge" />
      </main>
      <SiteFooter />
    </>
  );
}

/** Карточка: готовое — ссылка, не готовое — спокойная плашка «скоро». */
export function OgeKartochka({
  nomer,
  title,
  text,
  href,
  bolshaya = false,
}: {
  nomer?: string;
  title: string;
  text: string;
  /** Нет адреса — раздел ещё готовится, карточка не ссылка. */
  href?: string;
  bolshaya?: boolean;
}) {
  const soderzhimoe = (
    <>
      {nomer === undefined ? null : <span className="oge-k__nomer">{nomer}</span>}
      <span className="oge-k__tekst">
        <span className="oge-k__title">{title}</span>
        <span className="oge-k__text">{text}</span>
        {href === undefined ? <span className="oge-k__skoro">скоро</span> : null}
      </span>
    </>
  );
  const cls = `oge-k${bolshaya ? ' oge-k--bolshaya' : ''}`;
  return href === undefined ? (
    <div className={`${cls} oge-k--skoro`}>{soderzhimoe}</div>
  ) : (
    <Link className={cls} href={href}>
      {soderzhimoe}
    </Link>
  );
}
