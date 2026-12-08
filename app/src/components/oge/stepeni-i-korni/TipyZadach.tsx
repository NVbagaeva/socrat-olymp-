import { KartochkaVoprosa, Reshenie, Tekst, TekstVoprosa } from '@/components/oge/Razbor';
import { PRIMERY } from '@/content/oge/stepeni-i-korni/primery';
import { pokazOtveta } from '@/lib/oge/chisla';
import { GRUPPY, TIPY, type GruppaId } from '@/lib/oge/stepeni-i-korni/tipy';
import { reshit } from '@/lib/oge/stepeni-i-korni/zadachi';

/** Тон группы — как у групп типов в банке ЕГЭ (stk-ton--*). */
const TON: Record<GruppaId, string> = {
  bukvy: 'stk-ton--blue',
  korni: 'stk-ton--terra',
  stepeni: 'stk-ton--green',
};

/**
 * «Типы задач» задания 8: три группы, в каждой — типы задачника
 * раскрывающимися карточками (как «Типы задач по группам» банка ЕГЭ).
 * В карточке — что дано, как решать, формат ответа, ловушка и пример
 * из задачника, решённый той же моделью, что тренажёр. Серверный
 * компонент: весь текст и формулы — в HTML, без JS.
 */
export function TipyZadach() {
  /* Сквозной номер типа — по порядку в каталоге. */
  const nomerTipa = (id: string) => TIPY.findIndex((t) => t.id === id) + 1;
  return (
    <div className="sk-gruppy">
      {GRUPPY.map((g) => {
        const tipy = TIPY.filter((t) => t.gruppa === g.id);
        return (
          <section
            key={g.id}
            className={`sk-gruppa stk-glass ${TON[g.id]}`}
            aria-labelledby={`sk-gr-${g.id}`}
          >
            <header className="sk-gruppa__shapka">
              <span className="stk-znak" aria-hidden="true">
                <Tekst s={`$${g.znak}$`} />
              </span>
              <span className="sk-gruppa__tekst">
                <h3 id={`sk-gr-${g.id}`} className="sk-gruppa__nazvanie">
                  {g.nazvanie}
                </h3>
                <span className="sk-gruppa__opisanie">
                  {g.opisanie} · {tipy.length} {tipy.length < 5 ? 'типа' : 'типов'}
                </span>
              </span>
            </header>
            <div className="sk-tipy">
              {tipy.map((t) => {
                const nomer = nomerTipa(t.id);
                const pr = PRIMERY.find((p) => p.p.tip === t.id && p.naStranice === true)!;
                const z = reshit(pr.p);
                return (
                  <details key={t.id} id={`tip-${t.id}`} className="sk-tip">
                    <summary className="sk-tip__summary stk-summary">
                      <span className="sk-tip__nomer" aria-hidden="true">
                        {nomer}
                      </span>
                      <span className="sk-tip__text">
                        <span className="sk-tip__nazvanie">{t.nazvanie}</span>
                        <Tekst s={`$${t.vid}$`} className="sk-tip__vid" />
                      </span>
                      <span className="stk-shevron" aria-hidden="true" />
                    </summary>
                    <div className="sk-tip__telo">
                      <dl className="sk-fakty">
                        <div>
                          <dt>Дано</dt>
                          <dd>
                            <Tekst s={t.dano} />
                          </dd>
                        </div>
                        <div>
                          <dt>Как решать</dt>
                          <dd>
                            <Tekst s={t.pravilo} />
                          </dd>
                        </div>
                        <div>
                          <dt>Ответ</dt>
                          <dd>{t.format}</dd>
                        </div>
                      </dl>
                      <p className="sk-lovushka">
                        <b>Ловушка.</b> <Tekst s={t.lovushka} />
                      </p>
                      <p className="sk-primer__metka">Пример из задачника · {pr.istochnik}</p>
                      <ol className="oge-voprosy sk-primer">
                        <KartochkaVoprosa nomer={nomer} metka="Задание 8">
                          <TekstVoprosa s={z.tekst} />
                          <Reshenie shagi={z.reshenie} otvet={pokazOtveta(z.klyuch.otvet)} />
                        </KartochkaVoprosa>
                      </ol>
                    </div>
                  </details>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
