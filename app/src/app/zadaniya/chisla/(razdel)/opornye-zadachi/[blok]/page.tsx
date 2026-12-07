import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TabScrollOnMount } from '@/components/tasks/TabScroll';
import { Opornye20 } from '@/components/zadanie20/Opornye20';
import { glava20Href, nazvanieGlavy20 } from '@/components/zadanie20/Teoriya20';
import { Tex } from '@/components/ui/Tex';
import { glavaMetoda20 } from '@/content/teoriya20';
import { OPORNYE20, ZADANIE20, zadanie20Title } from '@/content/zadanie20';
import { razdelBase } from '@/lib/paths';
import { sOtvetomDz } from '@/lib/opornye/otvetDz';
import { OPORNYE20_HREF } from '@/lib/zadanie20/links';
import { BLOKI_OPORNYH20 } from '@/lib/zadanie20/opornye';
import { blokPoSlugu20, opornyeDlyaBrauzera20 } from '@/lib/zadanie20/opornyeBrauzer';
import { sealText } from '@/lib/zadanie20/secret';
import { metaRazdela } from '@/lib/seoOpisanie';

export function generateStaticParams() {
  return BLOKI_OPORNYH20.map((b) => ({ blok: b.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ blok: string }>;
}): Promise<Metadata> {
  const b = blokPoSlugu20((await params).blok);
  return metaRazdela(zadanie20Title(b === undefined ? OPORNYE20.title : b.nazvanie));
}

/** Блок опорных задач: задача за задачей на общем экране блока. */
export default async function Opornye20Blok({ params }: { params: Promise<{ blok: string }> }) {
  const { blok } = await params;
  const b = blokPoSlugu20(blok);
  if (b === undefined) notFound();
  const base = razdelBase(ZADANIE20.slug);
  return (
    <section className="prep z20-opornye" aria-labelledby="z20-opornye-blok-title">
      <Link className="z20-opornye__nazad" href={OPORNYE20_HREF} scroll={false}>
        {OPORNYE20.kListu}
      </Link>
      <h2 className="stk-h3" id="z20-opornye-blok-title">
        {b.nazvanie}
      </h2>
      <TabScrollOnMount />
      <Opornye20
        blok={b.slug}
        nazvanie={b.nazvanie}
        zapomni={
          <>
            <b>{OPORNYE20.zapomni}</b> <Tex text={b.zapomni} />
          </>
        }
        zadachi={sOtvetomDz(opornyeDlyaBrauzera20(b), b.zadachi, sealText)}
      />
      <section className="z20-op__gde" aria-labelledby="z20-op-gde">
        <h3 id="z20-op-gde" className="stk-h4">
          {OPORNYE20.gde}
        </h3>
        <ul className="z20-op__gde-spisok">
          {b.metody.flatMap((m) => {
            const g = glavaMetoda20(m);
            return g === undefined
              ? []
              : [
                  <li key={m}>
                    <Link href={glava20Href(base, g.id)} className="z20-chip">
                      {nazvanieGlavy20(g.id)}
                    </Link>
                  </li>,
                ];
          })}
        </ul>
      </section>
    </section>
  );
}
