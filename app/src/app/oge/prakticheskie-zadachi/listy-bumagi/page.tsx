import type { Metadata } from 'next';
import { OgeStranica } from '@/components/oge/OgeStranica';
import { KartochkaVoprosa, Reshenie } from '@/components/oge/Razbor';
import { ListyTrenazher } from '@/components/oge/listy-bumagi/ListyTrenazher';
import { UslovieListov, VoprosListov } from '@/components/oge/listy-bumagi/Uslovie';
import { RASKLADKA_FIPI, RASKLADKI } from '@/content/oge/listy-bumagi/raskladki';
import { RAZBOR, USLOVIE_FIPI } from '@/content/oge/listy-bumagi/razbor';
import { OGE_GLAVNAYA, OGE_LISTY_BUMAGI as T, OGE_PRAKTIKA } from '@/content/oge/seo';
import { OGE_HREF, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { pokazOtveta } from '@/lib/oge/chisla';
import { bezTex } from '@/lib/oge/shiny/raschet';
import { ogStranicy } from '@/lib/og';
import { ogeHref } from '@/lib/paths';

const BLOK = OGE_ZADANIYA[0]!;
const URL = ogeHref(BLOK.kod, 'listy-bumagi');

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

/**
 * Задания 1–5, сюжет «Листы бумаги»: разбор задачи ФИПИ (таблица банка,
 * вопросы и ответы задачника) и тренажёр на шести рисунках раскроя.
 */
export default function ListyBumagiPage() {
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
          Тренажёр · {RASKLADKI.length} рисунков
        </a>
      </nav>

      <section id="razbor" className="oge-razdel" aria-labelledby="lb-razbor-z">
        <h2 id="lb-razbor-z" className="oge-razdel__z">
          Разбор задачи ФИПИ
        </h2>
        <p className="oge-razdel__lid">
          Таблица из открытого банка ФИПИ и девять вопросов к ней — все виды, что встречаются в
          заданиях 1–5 этого сюжета.
        </p>
        <UslovieListov raskladka={RASKLADKA_FIPI} uslovie={USLOVIE_FIPI} />
        <ol className="oge-voprosy">
          {RAZBOR.map((p, i) => (
            <KartochkaVoprosa key={i} nomer={i + 1} metka={`Задание ${p.zadanie}`}>
              <VoprosListov v={p.vopros} />
              <Reshenie
                shagi={p.vopros.reshenie}
                otvet={pokazOtveta(p.vopros.klyuch.otvet, p.vopros.klyuch.tip === 'cifry')}
              />
            </KartochkaVoprosa>
          ))}
        </ol>
      </section>

      <section id="trenazher" className="oge-razdel" aria-labelledby="lb-tren-z">
        <h2 id="lb-tren-z" className="oge-razdel__z">
          Тренажёр
        </h2>
        <p className="oge-razdel__lid">
          Пять вопросов — как задания 1–5 на экзамене. Форматы в таблице, порядок листов, рисунок и
          числа каждый раз новые.
        </p>
        <ListyTrenazher />
      </section>

      <p className="oge-istochnik">
        Задача — из открытого банка ФИПИ. Остальные рисунки раскроя и наборы листов составлены для
        сайта.
      </p>
    </OgeStranica>
  );
}
