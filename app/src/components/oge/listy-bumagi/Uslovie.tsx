import { Tekst, TablicaUsloviya, TekstVoprosa } from '@/components/oge/Razbor';
import { A, chislo } from '@/lib/oge/listy-bumagi/formaty';
import type { Raskladka, Uslovie } from '@/lib/oge/listy-bumagi/tipy';
import type { Vopros } from '@/lib/oge/listy-bumagi/zadachi';
import { ListA0 } from './ListA0';
import './listy-bumagi.css';

/** Общий текст условия — как у ФИПИ (задачник, примеры прототипов). */
export const TEKST_USLOVIYA =
  'Общепринятые форматы листов бумаги обозначают буквой А и цифрой: А0, А1, А2 и так далее. Лист формата А0 имеет форму прямоугольника, площадь которого равна 1 кв. м. Если лист формата А0 разрезать пополам параллельно меньшей стороне, получается два равных листа формата А1. Если лист А1 разрезать так же пополам, получается два листа формата А2. И так далее. Отношение большей стороны к меньшей стороне листа каждого формата одно и то же, поэтому листы всех форматов подобны. Это сделано специально для того, чтобы пропорции текста и его расположение на листе сохранялись при уменьшении или увеличении шрифта при изменении формата листа.';

/** «…четырёх листов, имеющих форматы А0, А2, А3 и А5.» */
export function tekstTablicy(u: Uslovie): string {
  const f = u.stroki
    .map((s) => s.format)
    .sort((a, b) => a - b)
    .map(A);
  return `В таблице даны размеры (с точностью до мм) четырёх листов, имеющих форматы ${f.slice(0, -1).join(', ')} и ${f[f.length - 1]}.`;
}

/** Рисунок, текст и таблица условия — шапка пяти вопросов. */
export function UslovieListov({ raskladka, uslovie }: { raskladka: Raskladka; uslovie: Uslovie }) {
  return (
    <div className="oge-uslovie stk-glass">
      <figure className="oge-risunok">
        <ListA0 raskladka={raskladka} />
      </figure>
      <p className="oge-uslovie__tekst">
        <Tekst s={TEKST_USLOVIYA} />
      </p>
      <p className="oge-uslovie__tekst">
        <Tekst s={tekstTablicy(uslovie)} />
      </p>
      <TablicaUsloviya
        kolonki={['Номер листа', 'Длина (мм)', 'Ширина (мм)']}
        stroki={uslovie.stroki.map((s, i) => [String(i + 1), chislo(s.dlina), chislo(s.shirina)])}
      />
    </div>
  );
}

/** Вопрос: текст и, в задании 1, таблица для заполнения. */
export function VoprosListov({ v }: { v: Vopros }) {
  return (
    <>
      <TekstVoprosa s={v.tekst} />
      {v.formaty !== undefined ? (
        <TablicaUsloviya
          zapolnit
          stroki={[
            ['Формат', ...v.formaty],
            ['Номер листа', ...v.formaty.map(() => '')],
          ]}
        />
      ) : null}
    </>
  );
}
