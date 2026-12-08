import type { Metadata } from 'next';
import { OgeStranica } from '@/components/oge/OgeStranica';
import { KartochkaVoprosa, Reshenie, TekstVoprosa } from '@/components/oge/Razbor';
import { ShinyTrenazher } from '@/components/oge/shiny/ShinyTrenazher';
import { TablicaShin } from '@/components/oge/shiny/TablicaShin';
import { UslovieShin } from '@/components/oge/shiny/Uslovie';
import { MODEL_FIPI, MODELI } from '@/content/oge/shiny/modeli';
import { RAZBOR } from '@/content/oge/shiny/razbor';
import { OGE_GLAVNAYA, OGE_PRAKTIKA, OGE_SHINY as T } from '@/content/oge/seo';
import { OGE_HREF, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { pokazOtveta } from '@/lib/oge/chisla';
import { bezTex } from '@/lib/oge/shiny/raschet';
import { ogStranicy } from '@/lib/og';
import { ogeHref } from '@/lib/paths';

const BLOK = OGE_ZADANIYA[0]!;
const URL = ogeHref(BLOK.kod, 'shiny');

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

/**
 * Задания 1–5, сюжет «Шины»: разбор задачи ФИПИ (таблица и вопросы
 * задачника с ответами) и тренажёр на семи моделях автомобилей.
 */
export default function ShinyPage() {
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
          Тренажёр · {MODELI.length} моделей
        </a>
      </nav>

      <section id="razbor" className="oge-razdel" aria-labelledby="sh-razbor-z">
        <h2 id="sh-razbor-z" className="oge-razdel__z">
          Разбор задачи ФИПИ
        </h2>
        <p className="oge-razdel__lid">
          Условие из открытого банка ФИПИ и семь вопросов к нему: задания 1–5 и ещё два вида из
          демоверсии.
        </p>
        <UslovieShin model={MODEL_FIPI} id="shiny-razbor-duga" />
        <ol className="oge-voprosy">
          {RAZBOR.map((p, i) => (
            <KartochkaVoprosa
              key={i}
              nomer={i + 1}
              metka={`Задание ${p.zadanie}${p.demo === true ? ' · из демоверсии' : ''}`}
            >
              <TekstVoprosa s={p.vopros.tekst} />
              {p.vopros.disk === undefined ? null : (
                <TablicaShin model={MODEL_FIPI} disk={p.vopros.disk} />
              )}
              <Reshenie shagi={p.vopros.reshenie} otvet={pokazOtveta(p.vopros.klyuch.otvet)} />
            </KartochkaVoprosa>
          ))}
        </ol>
      </section>

      <section id="trenazher" className="oge-razdel" aria-labelledby="sh-tren-z">
        <h2 id="sh-tren-z" className="oge-razdel__z">
          Тренажёр
        </h2>
        <p className="oge-razdel__lid">
          Пять вопросов — как задания 1–5 на экзамене. Модель автомобиля, таблица шин и числа каждый
          раз новые.
        </p>
        <ShinyTrenazher />
      </section>

      <p className="oge-istochnik">
        Задача ФИПИ и разборы — по «Задачнику ОГЭ 2026» Е. А. Ширяевой. Остальные модели и таблицы
        шин составлены для сайта.
      </p>
    </OgeStranica>
  );
}
