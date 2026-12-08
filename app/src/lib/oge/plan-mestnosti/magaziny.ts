/**
 * Задание про продукты: цены в магазинах четырёх пунктов карты и набор
 * продуктов — где он дешевле всего. Ответ и разбор считаются из
 * таблицы, поэтому подходят и для таблицы ФИПИ (Разбор), и для
 * случайной (тренажёр).
 */

import { chislo, type Sluchay } from '@/lib/oge/chisla';
import { forma } from './geometriya';

export interface Produkt {
  id: string;
  /** Строка таблицы: «Молоко (1 л)». */
  stroka: string;
  /** «2 л молока», «3 батона хлеба». */
  skolko: (n: number) => string;
  /** Цены в тренажёре: от, до, шаг (руб.). */
  ceny: readonly [number, number, number];
}

export const PRODUKTY: readonly Produkt[] = [
  { id: 'moloko', stroka: 'Молоко (1 л)', skolko: (n) => `${n} л молока`, ceny: [33, 49, 1] },
  {
    id: 'hleb',
    stroka: 'Хлеб (1 батон)',
    skolko: (n) => `${n} ${forma(n, 'батон', 'батона', 'батонов')} хлеба`,
    ceny: [15, 34, 1],
  },
  {
    id: 'syr',
    stroka: 'Сыр «Российский» (1 кг)',
    skolko: (n) => `${n} кг сыра «Российский»`,
    ceny: [200, 320, 10],
  },
  {
    id: 'govyadina',
    stroka: 'Говядина (1 кг)',
    skolko: (n) => `${n} кг говядины`,
    ceny: [380, 480, 5],
  },
  {
    id: 'kartofel',
    stroka: 'Картофель (1 кг)',
    skolko: (n) => `${n} кг картофеля`,
    ceny: [20, 40, 1],
  },
  { id: 'sahar', stroka: 'Сахар (1 кг)', skolko: (n) => `${n} кг сахара`, ceny: [55, 85, 1] },
  {
    id: 'yaica',
    stroka: 'Яйца (1 десяток)',
    skolko: (n) => `${n} ${forma(n, 'десяток', 'десятка', 'десятков')} яиц`,
    ceny: [80, 120, 1],
  },
  { id: 'grechka', stroka: 'Гречка (1 кг)', skolko: (n) => `${n} кг гречки`, ceny: [70, 110, 1] },
];

const produkt = (id: string) => PRODUKTY.find((p) => p.id === id)!;

export interface Magazin {
  /** «д. Надеждино» — шапка колонки. */
  kratko: string;
  /** «деревне Надеждино» — «в деревне Надеждино». */
  pr: string;
  /** «Надеждино» — строка разбора. */
  imya: string;
}

export interface TablicaMagazinov {
  magaziny: readonly Magazin[];
  /** Строки: id продукта и цены по магазинам. */
  ceny: readonly { produkt: string; ceny: readonly number[] }[];
  /** Набор: id продукта и количество. */
  nabor: readonly { produkt: string; n: number }[];
}

export interface ZadachaMagazinov {
  /** Абзац до таблицы. */
  uslovie: string;
  kolonki: readonly string[];
  stroki: readonly (readonly string[])[];
  vopros: string;
  otvet: number;
  reshenie: readonly string[];
}

/** «2 л молока, 2 кг говядины и 3 кг картофеля». */
function spisok(chasti: readonly string[]): string {
  return chasti.length < 2
    ? chasti.join('')
    : `${chasti.slice(0, -1).join(', ')} и ${chasti[chasti.length - 1]}`;
}

/** Стоимость набора в каждом магазине. */
export function stoimosti(t: TablicaMagazinov): number[] {
  return t.magaziny.map((_, j) =>
    t.nabor.reduce((s, { produkt: id, n }) => {
      const r = t.ceny.find((c) => c.produkt === id)!;
      return s + n * r.ceny[j]!;
    }, 0),
  );
}

export function zadachaMagazinov(t: TablicaMagazinov, kto: string): ZadachaMagazinov {
  const st = stoimosti(t);
  const min = Math.min(...st);
  const j = st.indexOf(min);
  const m = t.magaziny;
  return {
    uslovie: `В таблице указана стоимость (в рублях) некоторых продуктов в четырёх магазинах, расположенных в ${spisok(m.map((x) => x.pr))}.`,
    kolonki: ['Наименование продукта', ...m.map((x) => x.kratko)],
    stroki: t.ceny.map((r) => [produkt(r.produkt).stroka, ...r.ceny.map(chislo)]),
    vopros: `${kto} хотят купить ${spisok(t.nabor.map(({ produkt: id, n }) => produkt(id).skolko(n)))}. В каком магазине такой набор продуктов будет стоить дешевле всего? В ответ запишите стоимость данного набора в этом магазине.`,
    otvet: min,
    reshenie: [
      'Считаем стоимость всего набора в каждом магазине: количество умножаем на цену и складываем.',
      ...m.map((x, k) => {
        const chleny = t.nabor.map(({ produkt: id, n }) => {
          const c = t.ceny.find((r) => r.produkt === id)!.ceny[k]!;
          return { n, c };
        });
        return `${x.imya}: ${chleny.map(({ n, c }) => `${n} · ${chislo(c)}`).join(' + ')} = ${chleny.map(({ n, c }) => chislo(n * c)).join(' + ')} = ${chislo(st[k]!)} руб.`;
      }),
      `Дешевле всего — в ${m[j]!.pr}: ${chislo(min)} руб.`,
    ],
  };
}

/**
 * Случайная таблица: пять продуктов, набор из трёх. Самый дешёвый
 * магазин — один, с запасом хотя бы в 5 руб., и он не самый дешёвый по
 * каждому продукту набора: без счёта ответ не угадать.
 */
export function sluchaynayaTablica(r: Sluchay, magaziny: readonly Magazin[]): TablicaMagazinov {
  for (let popytka = 0; ; popytka += 1) {
    const vybor = r
      .peremeshat(PRODUKTY.map((_, i) => i))
      .slice(0, 5)
      .sort((a, b) => a - b)
      .map((i) => PRODUKTY[i]!);
    const ceny = vybor.map((p) => {
      const [ot, d, shag] = p.ceny;
      return {
        produkt: p.id,
        ceny: magaziny.map(() => ot + shag * r.ot(0, Math.floor((d - ot) / shag))),
      };
    });
    const nabor = r
      .peremeshat(vybor.map((_, i) => i))
      .slice(0, 3)
      .sort((a, b) => a - b)
      .map((i) => ({ produkt: vybor[i]!.id, n: r.ot(1, 3) }));
    const t: TablicaMagazinov = { magaziny, ceny, nabor };
    const st = stoimosti(t);
    const min = Math.min(...st);
    const j = st.indexOf(min);
    const zapas = Math.min(...st.filter((_, k) => k !== j)) - min;
    const vezdeDeshevle = nabor.every(({ produkt: id }) => {
      const c = ceny.find((x) => x.produkt === id)!.ceny;
      return c[j] === Math.min(...c);
    });
    if ((zapas >= 5 && !vezdeDeshevle) || popytka > 200) return t;
  }
}
