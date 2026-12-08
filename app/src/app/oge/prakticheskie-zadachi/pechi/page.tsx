import type { Metadata } from 'next';
import { OgeStranica } from '@/components/oge/OgeStranica';
import { KartochkaVoprosa, Reshenie } from '@/components/oge/Razbor';
import { PechiTrenazher } from '@/components/oge/pechi/PechiTrenazher';
import { UsloviePechey, VoprosPechey } from '@/components/oge/pechi/Uslovie';
import { NABOR_FIPI, NABORY } from '@/content/oge/pechi/nabory';
import { RAZBOR } from '@/content/oge/pechi/razbor';
import { OGE_GLAVNAYA, OGE_PECHI as T, OGE_PRAKTIKA } from '@/content/oge/seo';
import { OGE_HREF, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { pokazOtveta } from '@/lib/oge/chisla';
import { bezTex } from '@/lib/oge/shiny/raschet';
import { ogStranicy } from '@/lib/og';
import { ogeHref } from '@/lib/paths';

const BLOK = OGE_ZADANIYA[0]!;
const URL = ogeHref(BLOK.kod, 'pechi');

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

/**
 * Задания 1–5, сюжет «Печь для бани»: разбор задачи ФИПИ (условие банка,
 * все вопросы и ответы задачника) и тренажёр на шести наборах данных.
 */
export default function PechiPage() {
  return (
    <OgeStranica
      d={T}
      url={URL}
      crumbs={[
        { label: 'Главная', href: '/' },
        { label: OGE_GLAVNAYA.crumb, href: OGE_HREF },
        { label: OGE_PRAKTIKA.crumb, href: ogeZadanieHref(BLOK) },
      ]}
      spisok={RAZBOR.map((p, i) => ({ name: `${i + 1}. ${bezTex(p.vopros.tekst)}` }))}
    >
      <nav className="oge-oglavlenie" aria-label="На странице">
        <a className="btn btn--secondary btn--sm" href="#razbor">
          Разбор задачи ФИПИ
        </a>
        <a className="btn btn--secondary btn--sm" href="#trenazher">
          Тренажёр · {NABORY.length} вариантов сюжета
        </a>
      </nav>

      <section id="razbor" className="oge-razdel" aria-labelledby="pe-razbor-z">
        <h2 id="pe-razbor-z" className="oge-razdel__z">
          Разбор задачи ФИПИ
        </h2>
        <p className="oge-razdel__lid">
          Условие из открытого банка ФИПИ и {RAZBOR.length} вопросов к нему — все виды, что
          встречаются в заданиях 1–5, и дополнительная задача про арку.
        </p>
        <UsloviePechey nabor={NABOR_FIPI} />
        <ol className="oge-voprosy">
          {RAZBOR.map((p, i) => (
            <KartochkaVoprosa
              key={i}
              nomer={i + 1}
              metka={p.dop === true ? 'Задание 5 · дополнительное' : `Задание ${p.zadanie}`}
            >
              <VoprosPechey v={p.vopros} podrobno />
              <Reshenie
                shagi={p.vopros.reshenie}
                otvet={pokazOtveta(p.vopros.klyuch.otvet, p.vopros.klyuch.tip === 'cifry')}
              />
            </KartochkaVoprosa>
          ))}
        </ol>
      </section>

      <section id="trenazher" className="oge-razdel" aria-labelledby="pe-tren-z">
        <h2 id="pe-tren-z" className="oge-razdel__z">
          Тренажёр
        </h2>
        <p className="oge-razdel__lid">
          Пять вопросов — как задания 1–5 на экзамене. Парилка, таблица печей, доставка, скидки и
          арка каждый раз новые.
        </p>
        <PechiTrenazher />
      </section>

      <p className="oge-istochnik">
        Задача — из открытого банка ФИПИ. Остальные варианты сюжета составлены для сайта.
      </p>
    </OgeStranica>
  );
}
