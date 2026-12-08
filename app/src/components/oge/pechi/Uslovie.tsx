import { Tekst, TablicaUsloviya, TekstVoprosa } from '@/components/oge/Razbor';
import { chislo } from '@/lib/oge/chisla';
import type { Nabor } from '@/lib/oge/pechi/tipy';
import type { Vopros } from '@/lib/oge/pechi/zadachi';
import { ChertezhPechi } from './ChertezhPechi';
import { SkhemaParilki } from './SkhemaParilki';
import './pechi.css';

/** Текст условия до таблицы — дословно по образцу ФИПИ, числа из набора. */
export function tekstUsloviya(n: Nabor): string {
  const p = n.parilka;
  return `Хозяин дачного участка строит баню с парным отделением. Парное отделение имеет размеры: длина ${chislo(p.dlina)} м, ширина ${chislo(p.shirina)} м, высота ${chislo(p.vysota)} м. Окон в парном отделении нет, для доступа внутрь планируется дверь шириной ${p.dverShirina} см, высота дверного проёма ${chislo(p.dverVysota)} м. Для прогрева парного отделения можно использовать электрическую или дровяную печь. В таблице представлены характеристики трёх печей.`;
}

export function tekstPosleTablicy(n: Nabor): string {
  return `Для установки дровяной печи дополнительных затрат не потребуется. Установка электрической печи потребует подведения специального кабеля, что обойдётся в ${chislo(n.kabel)} руб.`;
}

/** Таблица печей — столбцы как у ФИПИ. */
export function TablicaPechey({ nabor }: { nabor: Nabor }) {
  return (
    <TablicaUsloviya
      kolonki={['Номер печи', 'Тип', 'Объём помещения (куб. м)', 'Масса (кг)', 'Стоимость (руб.)']}
      stroki={nabor.pechi.map((p) => [
        String(p.nomer),
        p.tip === 'drova' ? 'дровяная' : 'электрическая',
        `${chislo(p.obemMin)} – ${chislo(p.obemMax)}`,
        String(p.massa),
        chislo(p.tsena),
      ])}
    />
  );
}

/** Схема парилки, текст условия и таблица печей — шапка пяти вопросов. */
export function UsloviePechey({ nabor }: { nabor: Nabor }) {
  return (
    <div className="oge-uslovie stk-glass">
      <figure className="oge-risunok pechi-risunok">
        <SkhemaParilki parilka={nabor.parilka} />
        <figcaption className="pechi-podpis-risunka">
          Схема парного отделения (размеры — из условия)
        </figcaption>
      </figure>
      <p className="oge-uslovie__tekst">
        <Tekst s={tekstUsloviya(nabor)} />
      </p>
      <TablicaPechey nabor={nabor} />
      <p className="oge-uslovie__tekst">
        <Tekst s={tekstPosleTablicy(nabor)} />
      </p>
    </div>
  );
}

/** Вопрос «Печей»: текст, таблица для заполнения (задание 1) или чертёж (задание 5). */
export function VoprosPechey({ v, podrobno = false }: { v: Vopros; podrobno?: boolean }) {
  return (
    <>
      <TekstVoprosa s={v.tekst} />
      {v.sootvetstvie !== undefined ? (
        <TablicaUsloviya
          zapolnit
          stroki={[
            [v.sootvetstvie.zagolovok, ...v.sootvetstvie.znacheniya],
            ['Номер печи', ...v.sootvetstvie.znacheniya.map(() => '')],
          ]}
        />
      ) : null}
      {v.arka !== undefined ? (
        <figure className="oge-risunok pechi-risunok">
          <ChertezhPechi arka={v.arka} podrobno={podrobno} />
        </figure>
      ) : null}
    </>
  );
}
