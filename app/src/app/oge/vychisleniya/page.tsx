import type { Metadata } from 'next';
import { OgeStranica } from '@/components/oge/OgeStranica';
import { KartochkaVoprosa, Reshenie, Tekst } from '@/components/oge/Razbor';
import { UslovieVychisleniya } from '@/components/oge/vychisleniya/Uslovie';
import { VychisleniyaTrenazher } from '@/components/oge/vychisleniya/VychisleniyaTrenazher';
import { OGE_GLAVNAYA } from '@/content/oge/seo';
import { OGE_VYCHISLENIYA as T } from '@/content/oge/vychisleniya/seo';
import { OSHIBKI, ZAPOMNIT } from '@/content/oge/vychisleniya/pamyatka';
import { primerTipa } from '@/content/oge/vychisleniya/zadachnik';
import { OGE_HREF, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { GRUPPY, TIPY } from '@/lib/oge/vychisleniya/tipy';
import { ogStranicy } from '@/lib/og';

const BLOK = OGE_ZADANIYA.find((z) => z.kod === 'vychisleniya')!;
const URL = ogeZadanieHref(BLOK);

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

/** Сквозной номер типа на странице: 1–20 в порядке каталога. */
const NOMER = new Map(TIPY.map((t, i) => [t.kod, i + 1]));

/**
 * Задание 6 ОГЭ «Дроби и степени»: каталог двадцати типов задачника
 * по группам, у каждого — пример из задачника с разбором по
 * действиям; тренажёр по типам; памятка и текст для поиска.
 */
export default function VychisleniyaPage() {
  return (
    <OgeStranica
      d={T}
      url={URL}
      crumbs={[
        { label: 'Главная', href: '/' },
        { label: OGE_GLAVNAYA.crumb, href: OGE_HREF },
      ]}
      spisok={TIPY.map((t) => ({ name: `${NOMER.get(t.kod)}. ${t.nazvanie}` }))}
    >
      <nav className="oge-oglavlenie" aria-label="На странице">
        <a className="btn btn--secondary btn--sm" href="#tipy">
          Типы задач · {TIPY.length}
        </a>
        <a className="btn btn--secondary btn--sm" href="#trenazher">
          Тренажёр
        </a>
        <a className="btn btn--secondary btn--sm" href="#zapomnit">
          Что запомнить
        </a>
      </nav>

      <section id="tipy" className="oge-razdel" aria-labelledby="vych-tipy-z">
        <h2 id="vych-tipy-z" className="oge-razdel__z">
          Типы задач
        </h2>
        <p className="oge-razdel__lid">
          Все виды задания 6, что встречаются в прототипах ФИПИ: что дано, что спрашивают, в чём
          ловушка и пример из задачника с разбором по действиям.
        </p>

        <ul className="vych-katalog">
          {GRUPPY.map((g) => (
            <li key={g.kod} className="vych-katalog__gruppa">
              <h3 className="vych-katalog__z">{g.nazvanie}</h3>
              <p className="vych-katalog__opisanie">{g.opisanie}</p>
              <ol className="vych-katalog__spisok">
                {TIPY.filter((t) => t.gruppa === g.kod).map((t) => (
                  <li key={t.kod}>
                    <a className="vych-katalog__ssylka" href={`#tip-${t.kod}`}>
                      <span className="vych-katalog__nomer">{NOMER.get(t.kod)}</span>
                      <span>{t.nazvanie}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>

        {GRUPPY.map((g) => (
          <section key={g.kod} className="vych-gruppa" aria-labelledby={`vych-g-${g.kod}`}>
            <h3 id={`vych-g-${g.kod}`} className="vych-gruppa__z">
              {g.nazvanie}
            </h3>
            <p className="vych-gruppa__opisanie">{g.opisanie}.</p>
            <ol className="oge-voprosy vych-razbor">
              {TIPY.filter((t) => t.gruppa === g.kod).map((t) => {
                const pr = primerTipa(t.kod);
                return (
                  <KartochkaVoprosa key={t.kod} nomer={NOMER.get(t.kod)!} metka={t.nazvanie}>
                    <div id={`tip-${t.kod}`} className="vych-tip">
                      <dl className="vych-svoystva">
                        <dt>Вид</dt>
                        <dd>
                          <Tekst s={t.vid} />
                        </dd>
                        <dt>Дано</dt>
                        <dd>
                          <Tekst s={t.dano} />
                        </dd>
                        <dt>Спрашивают</dt>
                        <dd>
                          <Tekst s={t.sprosit} />
                        </dd>
                        <dt>В бланк</dt>
                        <dd>
                          <Tekst s={t.otvet} />
                        </dd>
                        <dt>Ловушка</dt>
                        <dd className="vych-svoystva__lovushka">
                          <Tekst s={t.lovushka} />
                        </dd>
                        <dt>В задачнике</dt>
                        <dd>
                          <Tekst s={t.istochnik} />
                        </dd>
                      </dl>
                    </div>
                    <div className="vych-primer">
                      <p className="vych-primer__metka">Пример · {pr.mesto}</p>
                      <UslovieVychisleniya z={pr.zadacha} />
                      <Reshenie shagi={pr.zadacha.reshenie} otvet={pr.zadacha.otvet} />
                    </div>
                  </KartochkaVoprosa>
                );
              })}
            </ol>
          </section>
        ))}
      </section>

      <section id="trenazher" className="oge-razdel" aria-labelledby="vych-tren-z">
        <h2 id="vych-tren-z" className="oge-razdel__z">
          Тренажёр
        </h2>
        <p className="oge-razdel__lid">
          Задачи всех двадцати типов с новыми числами. Выберите тип или решайте вперемешку — ответ
          проверяется по правилам бланка, под каждой задачей есть разбор.
        </p>
        <VychisleniyaTrenazher />
      </section>

      <section id="zapomnit" className="oge-razdel" aria-labelledby="vych-zap-z">
        <h2 id="vych-zap-z" className="oge-razdel__z">
          Что запомнить
        </h2>
        <div className="vych-pamyatka">
          <div className="vych-pamyatka__blok stk-glass">
            <h3 className="vych-pamyatka__z">Правила</h3>
            <ul className="vych-pamyatka__spisok">
              {ZAPOMNIT.map((s) => (
                <li key={s}>
                  <Tekst s={s} />
                </li>
              ))}
            </ul>
          </div>
          <div className="vych-pamyatka__blok stk-glass">
            <h3 className="vych-pamyatka__z">Частые ошибки</h3>
            <ul className="vych-pamyatka__spisok">
              {OSHIBKI.map((s) => (
                <li key={s}>
                  <Tekst s={s} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </OgeStranica>
  );
}
