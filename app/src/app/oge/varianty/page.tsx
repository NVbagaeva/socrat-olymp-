import type { Metadata } from 'next';
import { OgeKartochka, OgeStranica } from '@/components/oge/OgeStranica';
import { OGE_GLAVNAYA, OGE_VARIANTY_SEO as T } from '@/content/oge/seo';
import { OGE_HREF, OGE_VARIANTY, OGE_VARIANTY_HREF } from '@/content/oge/zadaniya';
import { ogeHref, OGE_TAIL } from '@/lib/paths';
import { ogStranicy } from '@/lib/og';

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: OGE_VARIANTY_HREF },
};

/** Тренировочные варианты ОГЭ: готовый — ссылка, остальные — «скоро». */
export default function OgeVariantyPage() {
  return (
    <OgeStranica
      d={T}
      url={OGE_VARIANTY_HREF}
      crumbs={[
        { label: 'Главная', href: '/' },
        { label: OGE_GLAVNAYA.crumb, href: OGE_HREF },
      ]}
    >
      <section className="oge-chast" aria-labelledby="oge-vr">
        <h2 id="oge-vr" className="oge-chast__h2">
          Варианты 2027
        </h2>
        <div className="oge-setka">
          {OGE_VARIANTY.map((v) => (
            <OgeKartochka
              key={v.nomer}
              nomer={v.nomer}
              title={`Вариант № ${v.nomer}`}
              text={`Источник: ${v.istochnik} · 25 заданий`}
              {...(v.gotovo ? { href: ogeHref(OGE_TAIL.varianty, v.nomer) } : {})}
            />
          ))}
        </div>
      </section>
    </OgeStranica>
  );
}
