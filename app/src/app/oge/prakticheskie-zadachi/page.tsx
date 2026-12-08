import type { Metadata } from 'next';
import { OgeKartochka, OgeStranica } from '@/components/oge/OgeStranica';
import { OGE_GLAVNAYA, OGE_PRAKTIKA as T } from '@/content/oge/seo';
import { OGE_HREF, OGE_SYUZHETY, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { ogeHref } from '@/lib/paths';
import { ogStranicy } from '@/lib/og';

const BLOK = OGE_ZADANIYA[0]!;
const URL = ogeZadanieHref(BLOK);

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

/** Задания 1–5: сюжеты ФИПИ. Готовый сюжет — ссылка, остальные — «скоро». */
export default function PrakticheskiePage() {
  return (
    <OgeStranica
      d={T}
      url={URL}
      crumbs={[
        { label: 'Главная', href: '/' },
        { label: OGE_GLAVNAYA.crumb, href: OGE_HREF },
      ]}
      spisok={OGE_SYUZHETY.map((s) => ({
        name: `Сюжет «${s.nazvanie}»`,
        ...(s.gotovo ? { url: ogeHref(BLOK.kod, s.kod) } : {}),
      }))}
    >
      <section className="oge-chast" aria-labelledby="oge-syu">
        <h2 id="oge-syu" className="oge-chast__h2">
          Сюжеты ФИПИ
        </h2>
        <div className="oge-setka">
          {OGE_SYUZHETY.map((s) => (
            <OgeKartochka
              key={s.kod}
              title={s.nazvanie}
              text={s.opisanie}
              {...(s.gotovo ? { href: ogeHref(BLOK.kod, s.kod) } : {})}
            />
          ))}
        </div>
      </section>
    </OgeStranica>
  );
}
