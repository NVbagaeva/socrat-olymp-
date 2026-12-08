import type { Metadata } from 'next';
import { OgeKartochka, OgeStranica } from '@/components/oge/OgeStranica';
import { OGE_GLAVNAYA as T } from '@/content/oge/seo';
import {
  OGE_HREF,
  OGE_VARIANTY_HREF,
  OGE_ZADANIYA,
  ogeZadanieHref,
  type OgeZadanie,
} from '@/content/oge/zadaniya';
import { ogStranicy } from '@/lib/og';

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: OGE_HREF },
};

function Setka({ items }: { items: readonly OgeZadanie[] }) {
  return (
    <div className="oge-setka">
      {items.map((z) => (
        <OgeKartochka
          key={z.kod}
          nomer={z.nomer}
          title={z.nazvanie}
          text={z.opisanie}
          bolshaya={z.nomer === '1–5'}
          {...(z.gotovo ? { href: ogeZadanieHref(z) } : {})}
        />
      ))}
    </div>
  );
}

/** Главная раздела ОГЭ: все 25 заданий по частям и вход в варианты. */
export default function OgePage() {
  const chast1 = OGE_ZADANIYA.filter((z) => z.chast === 1);
  const chast2 = OGE_ZADANIYA.filter((z) => z.chast === 2);
  return (
    <OgeStranica
      d={T}
      url={OGE_HREF}
      crumbs={[{ label: 'Главная', href: '/' }]}
      spisok={OGE_ZADANIYA.map((z) => ({
        name: `Задание ${z.nomer}. ${z.nazvanie}`,
        ...(z.gotovo ? { url: ogeZadanieHref(z) } : {}),
      }))}
    >
      <section className="oge-chast" aria-labelledby="oge-ch1">
        <h2 id="oge-ch1" className="oge-chast__h2">
          Часть 1 <small>задания 1–19, краткий ответ</small>
        </h2>
        <Setka items={chast1} />
      </section>
      <section className="oge-chast" aria-labelledby="oge-ch2">
        <h2 id="oge-ch2" className="oge-chast__h2">
          Часть 2 <small>задания 20–25, развёрнутое решение</small>
        </h2>
        <Setka items={chast2} />
      </section>
      <section className="oge-chast" aria-labelledby="oge-var">
        <h2 id="oge-var" className="oge-chast__h2">
          Целиком, как на экзамене
        </h2>
        <div className="oge-setka">
          <OgeKartochka
            title="Тренировочные варианты ОГЭ 2027"
            text="25 заданий, две части, формат ФИПИ"
            href={OGE_VARIANTY_HREF}
          />
        </div>
      </section>
    </OgeStranica>
  );
}
