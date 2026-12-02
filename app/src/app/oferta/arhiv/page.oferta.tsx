import type { Metadata } from 'next';
import { SiteFooter, SiteHeader } from '@/components/layout';
import { ARHIV_OFERTY, ARHIV_TEXT, OFERTA_ARHIV_HREF, arhivHref } from '@/content/legal/arhiv';
import { ofertaDoc } from '@/content/legal/documents';
import '@/components/legal/legal.css';

export const metadata: Metadata = {
  title: `${ARHIV_TEXT.title} — Будет на ЕГЭ`,
  robots: { index: false, follow: true },
};

/** Список прежних редакций оферты (content/legal/arhiv.ts). */
export default function Page() {
  return (
    <>
      <SiteHeader currentHref={OFERTA_ARHIV_HREF} />
      <main className="legal">
        <div className="wrap">
          <header className="legal__head">
            <h1 className="legal__title">{ARHIV_TEXT.title}</h1>
            <p className="legal__edition">{ARHIV_TEXT.lead}</p>
          </header>
          <ul className="legal__arhiv">
            <li>
              <a href={ofertaDoc.href}>{ARHIV_TEXT.deystvuyushchaya}</a>
            </li>
            {ARHIV_OFERTY.map((r) => (
              <li key={r.slug}>
                <a href={arhivHref(r.slug)}>{ARHIV_TEXT.redakciya(r.data, r.deystvovalaDo)}</a>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
