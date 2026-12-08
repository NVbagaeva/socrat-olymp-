import type { Metadata } from 'next';
import { OgeStranica } from '@/components/oge/OgeStranica';
import { KartochkaVoprosa, Reshenie } from '@/components/oge/Razbor';
import { UchastokTrenazher } from '@/components/oge/uchastok/UchastokTrenazher';
import { RisunokRazbora, UslovieUchastka, VoprosUchastka } from '@/components/oge/uchastok/Uslovie';
import { PLAN_FIPI, PLAN_FIPI_2, PLANY } from '@/content/oge/uchastok/plany';
import {
  NOMERA_FIPI,
  NOMERA_FIPI_2,
  RAZBOR,
  RAZBOR_2,
  type PunktRazbora,
} from '@/content/oge/uchastok/razbor';
import { OGE_GLAVNAYA, OGE_PRAKTIKA, OGE_UCHASTOK as T } from '@/content/oge/seo';
import { OGE_HREF, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { pokazOtveta } from '@/lib/oge/chisla';
import type { Plan } from '@/lib/oge/uchastok/tipy';
import type { Nomera } from '@/lib/oge/uchastok/zadachi';
import { ogStranicy } from '@/lib/og';
import { ogeHref } from '@/lib/paths';

const BLOK = OGE_ZADANIYA[0]!;
const URL = ogeHref(BLOK.kod, 'uchastok');

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

/** Карточки разбора: вопрос, при нужде — план с построением, шаги и ответ. */
function Punkty({
  punkty,
  plan,
  nomera,
  start,
}: {
  punkty: readonly PunktRazbora[];
  plan: Plan;
  nomera: Nomera;
  start: number;
}) {
  return (
    <ol className="oge-voprosy" start={start}>
      {punkty.map((p, i) => (
        <KartochkaVoprosa key={i} nomer={start + i} metka={`Задание ${p.zadanie}`}>
          <VoprosUchastka v={p.vopros} />
          {p.risunok ? <RisunokRazbora plan={plan} nomera={nomera} v={p.vopros} /> : null}
          <Reshenie
            shagi={p.vopros.reshenie}
            otvet={pokazOtveta(p.vopros.klyuch.otvet, p.vopros.klyuch.tip === 'cifry')}
          />
        </KartochkaVoprosa>
      ))}
    </ol>
  );
}

/**
 * Задания 1–5, сюжет «Участок»: разбор задач ФИПИ (два плана банка,
 * вопросы и ответы задачника) и тренажёр на семи планах.
 */
export default function UchastokPage() {
  const vse = [...RAZBOR, ...RAZBOR_2];
  return (
    <OgeStranica
      d={T}
      url={URL}
      crumbs={[
        { label: 'Главная', href: '/' },
        { label: OGE_GLAVNAYA.crumb, href: OGE_HREF },
        { label: OGE_PRAKTIKA.crumb, href: ogeZadanieHref(BLOK) },
      ]}
      spisok={vse.map((p, i) => ({ name: `${i + 1}. ${p.vopros.tekst}` }))}
    >
      <nav className="oge-oglavlenie" aria-label="На странице">
        <a className="btn btn--secondary btn--sm" href="#razbor">
          Разбор задачи ФИПИ
        </a>
        <a className="btn btn--secondary btn--sm" href="#pifagor">
          Расстояние по теореме Пифагора
        </a>
        <a className="btn btn--secondary btn--sm" href="#trenazher">
          Тренажёр · {PLANY.length} планов
        </a>
      </nav>

      <section id="razbor" className="oge-razdel" aria-labelledby="uch-razbor-z">
        <h2 id="uch-razbor-z" className="oge-razdel__z">
          Разбор задачи ФИПИ
        </h2>
        <p className="oge-razdel__lid">
          План дачного участка из открытого банка ФИПИ и одиннадцать вопросов к нему: объекты на
          плане, расстояние, периметр, площади, плитка, проценты, отопление и краска для забора.
        </p>
        <UslovieUchastka plan={PLAN_FIPI} nomera={NOMERA_FIPI} />
        <Punkty punkty={RAZBOR} plan={PLAN_FIPI} nomera={NOMERA_FIPI} start={1} />
      </section>

      <section id="pifagor" className="oge-razdel" aria-labelledby="uch-pifagor-z">
        <h2 id="uch-pifagor-z" className="oge-razdel__z">
          Расстояние по теореме Пифагора
        </h2>
        <p className="oge-razdel__lid">
          Второй план ФИПИ: если объекты не стоят друг против друга, ближайшие точки — их углы, и
          расстояние между ними — гипотенуза прямоугольного треугольника на клетках.
        </p>
        <UslovieUchastka plan={PLAN_FIPI_2} nomera={NOMERA_FIPI_2} />
        <Punkty
          punkty={RAZBOR_2}
          plan={PLAN_FIPI_2}
          nomera={NOMERA_FIPI_2}
          start={RAZBOR.length + 1}
        />
      </section>

      <section id="trenazher" className="oge-razdel" aria-labelledby="uch-tren-z">
        <h2 id="uch-tren-z" className="oge-razdel__z">
          Тренажёр
        </h2>
        <p className="oge-razdel__lid">
          Пять вопросов — как задания 1–5 на экзамене. План участка, номера объектов и числа каждый
          раз новые.
        </p>
        <UchastokTrenazher />
      </section>

      <p className="oge-istochnik">
        Задачи ФИПИ и разборы — по «Задачнику ОГЭ 2026» Е. А. Ширяевой. Остальные планы участков
        нарисованы для сайта.
      </p>
    </OgeStranica>
  );
}
