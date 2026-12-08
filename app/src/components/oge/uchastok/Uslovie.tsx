import { Tekst, TablicaUsloviya, TekstVoprosa } from '@/components/oge/Razbor';
import { chislo } from '@/lib/oge/chisla';
import type { Plan } from '@/lib/oge/uchastok/tipy';
import { opisanie, type Nomera, type Vopros } from '@/lib/oge/uchastok/zadachi';
import { PlanUchastka } from './PlanUchastka';
import './uchastok.css';

/** Первая фраза условия — как у ФИПИ: что на плане, адрес, сторона клетки. */
export function tekstUsloviya(plan: Plan, nomera: Nomera): string {
  const chto =
    plan.chto === 'uchastok'
      ? 'На плане изображён дачный участок'
      : 'На плане изображено домохозяйство';
  return `${chto} по адресу: ${plan.adres} (сторона каждой клетки на плане равна ${chislo(plan.kletka)} м). ${opisanie(plan, nomera)}`;
}

/** План и текст условия — шапка пяти вопросов. */
export function UslovieUchastka({ plan, nomera }: { plan: Plan; nomera: Nomera }) {
  return (
    <div className="oge-uslovie stk-glass">
      <figure className="oge-risunok">
        <PlanUchastka plan={plan} nomera={nomera} podpis={`План участка: ${plan.adres}`} />
      </figure>
      <p className="oge-uslovie__tekst">
        <Tekst s={tekstUsloviya(plan, nomera)} />
      </p>
    </div>
  );
}

/** Вопрос «Участка»: текст и таблица (объекты задания 1 или таблица задания 5). */
export function VoprosUchastka({ v }: { v: Vopros }) {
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

/** План к разбору вопроса: подсветка объектов, отрезок AB или стороны дома. */
export function RisunokRazbora({ plan, nomera, v }: { plan: Plan; nomera: Nomera; v: Vopros }) {
  return (
    <figure className="oge-risunok uch-razbor-risunok">
      <PlanUchastka
        plan={plan}
        nomera={nomera}
        podsvetka={v.podsvetka}
        {...(v.otrezok === undefined ? {} : { otrezok: v.otrezok })}
        {...(v.vid === 'perimetr' ? { perimetr: v.podsvetka[0] } : {})}
        podpis="План участка с построением к разбору"
      />
    </figure>
  );
}
