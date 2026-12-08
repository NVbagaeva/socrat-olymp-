import type { Metadata } from 'next';
import { OgeStranica } from '@/components/oge/OgeStranica';
import { KartochkaVoprosa, Reshenie, Tekst } from '@/components/oge/Razbor';
import { PryamayaTrenazher } from '@/components/oge/chislovaya-pryamaya/PryamayaTrenazher';
import { UslovieZadachi } from '@/components/oge/chislovaya-pryamaya/Uslovie';
import '@/components/oge/chislovaya-pryamaya/chislovaya-pryamaya.css';
import { PRIMERY } from '@/content/oge/chislovaya-pryamaya/primery';
import { OGE_CHISLOVAYA_PRYAMAYA as T } from '@/content/oge/chislovaya-pryamaya/seo';
import { OGE_GLAVNAYA } from '@/content/oge/seo';
import { OGE_HREF, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { GRUPPY, KATALOG } from '@/lib/oge/chislovaya-pryamaya/katalog';
import { sobrat } from '@/lib/oge/chislovaya-pryamaya/zadachi';
import { pokazOtveta } from '@/lib/oge/chisla';
import { ogStranicy } from '@/lib/og';

const ZADANIE = OGE_ZADANIYA.find((z) => z.kod === 'chislovaya-pryamaya')!;
const URL = ogeZadanieHref(ZADANIE);

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

/** Частые ошибки — по «Примерам решений» задачника. */
const OSHIBKI: readonly { z: string; t: string }[] = [
  {
    z: 'Переворот знака при переносе',
    t: '$5-a<0$ значит $a>5$. Переписывайте утверждение в виде «$a$ больше или меньше числа» и только потом смотрите на рисунок.',
  },
  {
    z: '«Длиннее — значит больше»',
    t: '$0{,}0137<0{,}03$: допишите нули до одинакового числа знаков ($0{,}0137$ и $0{,}0300$) и сравнивайте поразрядно.',
  },
  {
    z: 'Корень сравнивают с числом под ним',
    t: 'Между какими целыми $\\sqrt{67}$? Не «66 и 68», а 8 и 9: сравнивают 67 с квадратами 64 и 81.',
  },
  {
    z: 'Минус у дроби',
    t: '$-\\frac{128}{13}=-9\\frac{11}{13}$ лежит между $-10$ и $-9$. У отрицательных чисел больший модуль — левее на прямой.',
  },
  {
    z: 'Деление на отрицательное',
    t: 'Из $x<y$ следует $-\\frac{x}{4}>-\\frac{y}{4}$: при делении на отрицательное число знак неравенства меняется.',
  },
  {
    z: 'Обратные числа',
    t: 'Для $0<x<1$ обратное число $\\frac{1}{x}$ больше единицы. Не угадывайте — подставьте $x=0{,}8$ и посчитайте.',
  },
];

/**
 * Задание 7 ОГЭ «Числа, координатная прямая»: все типы задач из
 * стороннего задачника 2026 года с примером и разбором (примеры
 * собраны генератором по данным задачника), тренажёр и частые ошибки.
 */
export default function ChislovayaPryamayaPage() {
  const primer = (kod: string) => PRIMERY.find((p) => p.kod === kod)!;
  /* Сквозной номер типа на странице — по порядку каталога. */
  const nomer = (kod: string) => KATALOG.findIndex((t) => t.kod === kod) + 1;
  return (
    <OgeStranica
      d={T}
      url={URL}
      crumbs={[
        { label: 'Главная', href: '/' },
        { label: OGE_GLAVNAYA.crumb, href: OGE_HREF },
      ]}
      spisok={KATALOG.map((t) => ({ name: t.nazvanie }))}
    >
      <nav className="oge-oglavlenie" aria-label="На странице">
        <a className="btn btn--secondary btn--sm" href="#tipy">
          Типы задач · {KATALOG.length}
        </a>
        <a className="btn btn--secondary btn--sm" href="#trenazher">
          Тренажёр
        </a>
        <a className="btn btn--secondary btn--sm" href="#oshibki">
          Частые ошибки
        </a>
      </nav>

      <section id="tipy" className="oge-razdel" aria-labelledby="chp-tipy-z">
        <h2 id="chp-tipy-z" className="oge-razdel__z">
          Типы задач
        </h2>
        <p className="oge-razdel__lid">
          Все виды задания 7 из задачника — в четырёх группах. У каждого типа: что дано, что
          спрашивают, ловушка и пример из задачника с разбором по шагам.
        </p>
        {GRUPPY.map((g) => (
          <section key={g.kod} className="chp-gruppa" aria-labelledby={`chp-g-${g.kod}`}>
            <h3 id={`chp-g-${g.kod}`} className="chp-gruppa__z">
              {g.nazvanie}
            </h3>
            <p className="chp-gruppa__lid">{g.lid}</p>
            <ol className="oge-voprosy">
              {KATALOG.filter((t) => t.gruppa === g.kod).map((t) => {
                const n = nomer(t.kod);
                const p = primer(t.kod);
                const z = sobrat(p.kod, p.dannye as never);
                return (
                  <KartochkaVoprosa key={t.kod} nomer={n} metka={`Тип ${n}`}>
                    <h4 className="chp-tip__z" id={`tip-${t.kod}`}>
                      {t.nazvanie}
                    </h4>
                    <dl className="chp-tip__pasport">
                      <dt>Дано</dt>
                      <dd>
                        <Tekst s={t.dano} />
                      </dd>
                      <dt>Спрашивают</dt>
                      <dd>
                        <Tekst s={t.sprosit} />
                      </dd>
                      <dt>Ответ</dt>
                      <dd>
                        <Tekst s={t.format} />
                      </dd>
                      <dt>Ловушка</dt>
                      <dd>
                        <Tekst s={t.lovushka} />
                      </dd>
                    </dl>
                    <div className="chp-tip__primer">
                      <p className="chp-tip__istochnik">Пример из задачника: {p.gde}</p>
                      <UslovieZadachi z={z} />
                      <details className="chp-razbor">
                        <summary>Разбор и ответ</summary>
                        <Reshenie
                          shagi={z.reshenie}
                          otvet={pokazOtveta(z.klyuch.otvet, z.klyuch.tip === 'cifry')}
                        />
                      </details>
                    </div>
                  </KartochkaVoprosa>
                );
              })}
            </ol>
          </section>
        ))}
      </section>

      <section id="trenazher" className="oge-razdel" aria-labelledby="chp-tren-z">
        <h2 id="chp-tren-z" className="oge-razdel__z">
          Тренажёр
        </h2>
        <p className="oge-razdel__lid">
          Задачи всех типов задачника с новыми числами. Выберите тип или решайте вперемешку; ответ —
          номер варианта или число, как в бланке.
        </p>
        <PryamayaTrenazher />
      </section>

      <section id="oshibki" className="oge-razdel" aria-labelledby="chp-osh-z">
        <h2 id="chp-osh-z" className="oge-razdel__z">
          Частые ошибки
        </h2>
        <p className="oge-razdel__lid">Что запомнить, чтобы не терять балл на простом задании.</p>
        <ul className="chp-oshibki">
          {OSHIBKI.map((o) => (
            <li key={o.z} className="stk-glass">
              <strong>{o.z}</strong>
              <Tekst s={o.t} />
            </li>
          ))}
        </ul>
      </section>
    </OgeStranica>
  );
}
