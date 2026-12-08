import type { Metadata } from 'next';
import { OgeStranica } from '@/components/oge/OgeStranica';
import { KartochkaVoprosa, Reshenie } from '@/components/oge/Razbor';
import { PlanMestnostiTrenazher } from '@/components/oge/plan-mestnosti/PlanMestnostiTrenazher';
import { UsloviePlana, VoprosPlana } from '@/components/oge/plan-mestnosti/Uslovie';
import { KARTY } from '@/content/oge/plan-mestnosti/karty';
import { RAZBOR } from '@/content/oge/plan-mestnosti/razbor';
import { OGE_GLAVNAYA, OGE_PLAN_MESTNOSTI as T, OGE_PRAKTIKA } from '@/content/oge/seo';
import { OGE_HREF, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { pokazOtveta } from '@/lib/oge/chisla';
import { ogStranicy } from '@/lib/og';
import { ogeHref } from '@/lib/paths';

const BLOK = OGE_ZADANIYA[0]!;
const URL = ogeHref(BLOK.kod, 'plan-mestnosti');

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

const VOPROSOV = RAZBOR.reduce((s, z) => s + z.punkty.length, 0);

/**
 * Задания 1–5, сюжет «План местности»: разбор обеих задач ФИПИ из
 * задачника (карта без клеток и карта на клетках, все вопросы и ответы)
 * и тренажёр на семи картах.
 */
export default function PlanMestnostiPage() {
  return (
    <OgeStranica
      d={T}
      url={URL}
      crumbs={[
        { label: 'Главная', href: '/' },
        { label: OGE_GLAVNAYA.crumb, href: OGE_HREF },
        { label: OGE_PRAKTIKA.crumb, href: ogeZadanieHref(BLOK) },
      ]}
      spisok={RAZBOR.flatMap((z) => z.punkty).map((p) => ({
        name: `${p.nomer}. ${p.vopros.tekst}`,
      }))}
    >
      <nav className="oge-oglavlenie" aria-label="На странице">
        <a className="btn btn--secondary btn--sm" href="#razbor">
          Разбор задач ФИПИ
        </a>
        <a className="btn btn--secondary btn--sm" href="#trenazher">
          Тренажёр · {KARTY.length} карт
        </a>
      </nav>

      <section id="razbor" className="oge-razdel" aria-labelledby="pm-razbor-z">
        <h2 id="pm-razbor-z" className="oge-razdel__z">
          Разбор задач ФИПИ
        </h2>
        <p className="oge-razdel__lid">
          Две задачи из открытого банка ФИПИ — карта без клеток, где длины даны в тексте, и карта на
          клетках — и все {VOPROSOV} вопросов к ним: расстояния по шоссе и по прямой, время в пути,
          самый быстрый маршрут, бензин и покупки.
        </p>
        {RAZBOR.map((z, k) => (
          <div key={z.karta.id} className="pm-zadacha">
            <h3 className="pm-zadacha__z">{z.nazvanie}</h3>
            <UsloviePlana karta={z.karta} nomera={z.nomera} skorosti={z.skorosti} />
            <ol className="oge-voprosy">
              {z.punkty.map((p, i) => (
                <KartochkaVoprosa
                  key={`${k}-${i}`}
                  nomer={i + 1}
                  metka={`${p.nomer} · Задание ${p.vopros.zadanie}`}
                >
                  <VoprosPlana v={p.vopros} />
                  <Reshenie
                    shagi={p.vopros.reshenie}
                    otvet={pokazOtveta(p.vopros.klyuch.otvet, p.vopros.klyuch.tip === 'cifry')}
                  />
                </KartochkaVoprosa>
              ))}
            </ol>
          </div>
        ))}
      </section>

      <section id="trenazher" className="oge-razdel" aria-labelledby="pm-tren-z">
        <h2 id="pm-tren-z" className="oge-razdel__z">
          Тренажёр
        </h2>
        <p className="oge-razdel__lid">
          Пять вопросов — как задания 1–5 на экзамене. Карта, номера пунктов, скорости и цены каждый
          раз новые.
        </p>
        <PlanMestnostiTrenazher />
      </section>

      <p className="oge-istochnik">
        Задачи ФИПИ — по «Задачнику ОГЭ 2026» Е. А. Ширяевой; ответы к ним решены и проверены на
        сайте. Остальные карты нарисованы для сайта.
      </p>
    </OgeStranica>
  );
}
