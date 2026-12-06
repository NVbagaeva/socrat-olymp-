import type { Metadata } from 'next';
import { TabScrollOnMount } from '@/components/tasks/TabScroll';
import { Opornye20Spisok } from '@/components/zadanie20/Opornye20';
import { NAVYKI20, OPORNYE20, zadanie20Title } from '@/content/zadanie20';
import { blokHref20 } from '@/lib/zadanie20/links';
import { BLOKI_OPORNYH20 } from '@/lib/zadanie20/opornye';
import { typeset } from '@/lib/tex';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(zadanie20Title(OPORNYE20.title));

/** Опорные задачи: три навыка, десять блоков по десять задач. */
export default function Opornye20Tab() {
  const navyki = NAVYKI20.map((navyk) => ({
    id: navyk.id,
    nazvanie: navyk.nazvanie,
    lead: navyk.lead,
    ton: navyk.ton,
    bloki: navyk.bloki.flatMap(({ slug, znak }) => {
      const blok = BLOKI_OPORNYH20.find((b) => b.slug === slug);
      return blok === undefined
        ? []
        : [
            {
              slug,
              href: blokHref20(slug),
              nazvanie: blok.nazvanie,
              znakHtml: typeset(`$${znak}$`),
              zadachi: blok.zadachi.map((z) => z.id),
            },
          ];
    }),
  }));
  return (
    <section className="prep z20-opornye" aria-labelledby="z20-opornye-title">
      <header className="kz-razdel__head">
        <h2 className="stk-h3" id="z20-opornye-title">
          {OPORNYE20.title}
        </h2>
        <p className="stk-lead">{OPORNYE20.lead}</p>
      </header>
      <TabScrollOnMount />
      <Opornye20Spisok navyki={navyki} />
    </section>
  );
}
