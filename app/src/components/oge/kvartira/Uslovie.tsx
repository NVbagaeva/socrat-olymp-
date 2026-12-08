import { Tekst, TablicaUsloviya, TekstVoprosa } from '@/components/oge/Razbor';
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
    <div className="oge-uslovie stk-glass">
      <figure className="oge-risunok">
        <PlanKvartiry plan={plan} nomera={nomera} podpis={`План квартиры: ${plan.imya}`} />
      </figure>
      <p className="oge-uslovie__tekst">
        <Tekst s={`${tekstUsloviya(plan)} ${plan.opisanie}`} />
      </p>
    </div>
  );
}

/** Вопрос «Квартиры»: текст и таблица (объекты задания 1 или таблица задания 5). */
export function VoprosKvartiry({ v }: { v: Vopros }) {
  if (v.tablica5 !== undefined) {
    const t = v.tablica5;
    return (
      <>
        <TekstVoprosa s={t.uslovie} />
        <TablicaUsloviya kolonki={t.kolonki} stroki={t.stroki} />
        <TekstVoprosa s={v.tekst} />
      </>
    );
  }
  return (
    <>
      <TekstVoprosa s={v.tekst} />
      {v.obekty !== undefined ? (
        <TablicaUsloviya
          zapolnit
          stroki={[
            ['Объекты', ...v.obekty],
            ['Цифры', ...v.obekty.map(() => '')],
          ]}
        />
      ) : null}
    </>
  );
}
