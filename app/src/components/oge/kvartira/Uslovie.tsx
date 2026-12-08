import type { Plan } from '@/lib/oge/kvartira/tipy';
import type { Nomera, Vopros } from '@/lib/oge/kvartira/zadachi';
import { PlanKvartiry } from './PlanKvartiry';

const KOMNAT = { 1: 'однокомнатной', 2: 'двухкомнатной', 3: 'трёхкомнатной' } as const;

/** Общий текст условия заданий 1–5: первая фраза одна у всех планов. */
export function tekstUsloviya(plan: Plan): string {
  return `На рисунке изображён план ${KOMNAT[plan.komnat]} квартиры в многоэтажном жилом доме. Сторона одной клетки на плане соответствует ${String(plan.kletka).replace('.', ',')} м, а условные обозначения двери и окна приведены в правой части рисунка.`;
}

/** План и текст условия — шапка пяти вопросов. */
export function UslovieKvartiry({ plan, nomera }: { plan: Plan; nomera: Nomera }) {
  return (
    <div className="kv-uslovie">
      <div className="kv-uslovie__plan">
        <PlanKvartiry plan={plan} nomera={nomera} podpis={`План квартиры: ${plan.imya}`} />
      </div>
      <p className="kv-uslovie__tekst">
        {tekstUsloviya(plan)} {plan.opisanie}
      </p>
    </div>
  );
}

/** Текст вопроса с таблицей: объекты задания 1 или таблица задания 5. */
export function TekstVoprosa({ v }: { v: Vopros }) {
  if (v.tablica5 !== undefined) {
    const t = v.tablica5;
    return (
      <>
        <p className="kv-vopros__tekst">{t.uslovie}</p>
        <div className="kv-tablica-obertka">
          <table className="kv-tablica">
            <thead>
              <tr>
                {t.kolonki.map((k) => (
                  <th key={k} scope="col">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.stroki.map((r) => (
                <tr key={r[0]}>
                  {r.map((c, i) => (i === 0 ? <th key={i} scope="row">{c}</th> : <td key={i}>{c}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="kv-vopros__tekst">{v.tekst}</p>
      </>
    );
  }
  return (
    <>
      <p className="kv-vopros__tekst">{v.tekst}</p>
      {v.obekty !== undefined ? (
        <div className="kv-tablica-obertka">
          <table className="kv-tablica kv-tablica--obekty">
            <tbody>
              <tr>
                <th scope="row">Объекты</th>
                {v.obekty.map((o) => (
                  <td key={o}>{o}</td>
                ))}
              </tr>
              <tr>
                <th scope="row">Цифры</th>
                {v.obekty.map((o) => (
                  <td key={o} />
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}

/** Разбор по шагам. */
export function Reshenie({ shagi }: { shagi: readonly string[] }) {
  return (
    <ol className="kv-reshenie">
      {shagi.map((s, i) => (
        <li key={i}>{s}</li>
      ))}
    </ol>
  );
}
