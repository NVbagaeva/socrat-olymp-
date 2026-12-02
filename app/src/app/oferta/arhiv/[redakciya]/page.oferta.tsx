import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LegalLayout } from '@/components/legal/LegalPage';
import { ARHIV_OFERTY, ARHIV_TEXT, OFERTA_ARHIV_HREF } from '@/content/legal/arhiv';
import { legalDocs, ofertaDoc } from '@/content/legal/documents';
import { arhivOfertyBlocks } from '@/lib/legal/documents';

/* Прежняя редакция оферты (content/legal/arhiv.ts). Собирается вместе
   со страницей оферты: расширение .oferta.tsx — next.config.ts. */

export const dynamicParams = false;

export function generateStaticParams() {
  return ARHIV_OFERTY.map((r) => ({ redakciya: r.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ redakciya: string }>;
}): Promise<Metadata> {
  const { redakciya } = await params;
  const r = ARHIV_OFERTY.find((x) => x.slug === redakciya);
  return {
    title: `${ofertaDoc.title}, редакция от ${r?.data ?? redakciya} — Будет на ЕГЭ`,
    /* В поиске — только действующая редакция. */
    robots: { index: false, follow: true },
  };
}

export default async function Page({ params }: { params: Promise<{ redakciya: string }> }) {
  const { redakciya } = await params;
  const r = ARHIV_OFERTY.find((x) => x.slug === redakciya);
  if (r === undefined) notFound();
  return (
    <LegalLayout
      title={ofertaDoc.title}
      currentHref={OFERTA_ARHIV_HREF}
      edition={r.data}
      draft={ARHIV_TEXT.plashka(r.data, r.deystvovalaDo)}
      blocks={arhivOfertyBlocks(r.slug)}
      others={[
        { href: ofertaDoc.href, title: ARHIV_TEXT.deystvuyushchaya },
        ...Object.values(legalDocs),
      ]}
    />
  );
}
