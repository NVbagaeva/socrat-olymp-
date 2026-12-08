import type { Metadata } from 'next';
import { OgeStranica } from '@/components/oge/OgeStranica';
import { KartochkaVoprosa, Reshenie } from '@/components/oge/Razbor';
import { TarifyTrenazher } from '@/components/oge/tarify/TarifyTrenazher';
import { UslovieTarifov, VoprosTarifov } from '@/components/oge/tarify/Uslovie';
import { SYUZHET_FIPI, SYUZHETY } from '@/content/oge/tarify/syuzhety';
import { RAZBOR } from '@/content/oge/tarify/razbor';
import { OGE_GLAVNAYA, OGE_PRAKTIKA, OGE_TARIFY as T } from '@/content/oge/seo';
import { OGE_HREF, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { pokazOtveta } from '@/lib/oge/chisla';
import { ogStranicy } from '@/lib/og';
import { ogeHref } from '@/lib/paths';

const BLOK = OGE_ZADANIYA[0]!;
const URL = ogeHref(BLOK.kod, 'tarify');

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

/**
 * Задания 1–5, сюжет «Тарифы»: разбор задачи ФИПИ (график расхода,
 * двадцать вопросов задачника с ответами) и тренажёр на шести сюжетах.
 */
export default function TarifyPage() {
  return (
    <OgeStranica
      d={T}
      url={URL}
      crumbs={[
        { label: 'Главная', href: '/' },
        { label: OGE_GLAVNAYA.crumb, href: OGE_HREF },
        { label: OGE_PRAKTIKA.crumb, href: ogeZadanieHref(BLOK) },
      ]}
      spisok={RAZBOR.map((p) => ({ name: `${p.nomer}. ${p.vopros.tekst}` }))}
    >
      <nav className="oge-oglavlenie" aria-label="На странице">
        <a className="btn btn--secondary btn--sm" href="#razbor">
          Разбор задачи ФИПИ
        </a>
        <a className="btn btn--secondary btn--sm" href="#trenazher">
          Тренажёр · {SYUZHETY.length} сюжетов
        </a>
      </nav>

      <section id="razbor" className="oge-razdel" aria-labelledby="tf-razbor-z">
        <h2 id="tf-razbor-z" className="oge-razdel__z">
          Разбор задачи ФИПИ
        </h2>
        <p className="oge-razdel__lid">
          График расхода и тариф из открытого банка ФИПИ и двадцать вопросов к ним — все виды, что
          встречаются в заданиях 1–5.
        </p>
        <UslovieTarifov s={SYUZHET_FIPI} />
        <ol className="oge-voprosy">
          {RAZBOR.map((p) => (
            <KartochkaVoprosa
              key={p.nomer}
              nomer={parseInt(p.nomer, 10)}
              metka={`${p.nomer.includes(' ') ? `Пункт ${p.nomer.split(' ')[1]} · ` : ''}Задание ${p.zadanie}`}
            >
              <VoprosTarifov v={p.vopros} />
              <Reshenie
                shagi={p.vopros.reshenie}
                otvet={pokazOtveta(p.vopros.klyuch.otvet, p.vopros.klyuch.tip === 'cifry')}
              />
            </KartochkaVoprosa>
          ))}
        </ol>
      </section>

      <section id="trenazher" className="oge-razdel" aria-labelledby="tf-tren-z">
        <h2 id="tf-tren-z" className="oge-razdel__z">
          Тренажёр
        </h2>
        <p className="oge-razdel__lid">
          Пять вопросов — как задания 1–5 на экзамене. График, тариф, вопросы и числа каждый раз
          новые.
        </p>
        <TarifyTrenazher />
      </section>

      <p className="oge-istochnik">
        Задача ФИПИ и разборы — по «Задачнику ОГЭ 2026» Е. А. Ширяевой. Остальные сюжеты и графики
        составлены для сайта.
      </p>
    </OgeStranica>
  );
}
