/**
 * База, №6, группы C и D: посчитать каждый вариант и выбрать
 * наименьший (наибольший) — рейтинг по формуле, фундамент, поезд или
 * машина, пряжа, доставка с условиями, перевозка груза, аренда авто,
 * тарифы, доход салона, кредит; прыжки в воду — номера спортсменов.
 *
 * Деньги считаются в целых рублях (копейках там, где есть доли);
 * proverka пересчитывает варианты заново в плавающей точке.
 */

import { etap, num, otvetStroka, podobrat, spisok, syuzhet, vopros } from '../kirpichi';
import { blokSootv } from '../sootvetstvie';
import type { Params, Prototip } from '../types';
import { bl, ch, cht, sravnit, tabl, type Variant } from './obshchee';

/** Округлить к записи бланка: пересчёт в плавающей точке. */
const okr = (x: number): string => {
  const m = Math.round(x * 100);
  return bl(m, 100);
};

const BUKVY = ['А', 'Б', 'В', 'Г'];

/* ── P12. Рейтинг по формуле ───────────────────────────────────── */

interface FormulaRejtinga {
  tovar: string;
  /** Чьи показатели: «моделей автомобилей». */
  modeley: string;
  shapka: string[];
  /** Показатели: [имя в формуле, столбец таблицы, от, до]. */
  pokazateli: readonly (readonly [string, string, number, number])[];
  /** Цена: шаг 100, от и до (сотни); нет — 0. */
  cena?: readonly [number, number];
  formula: string;
  /** Рейтинг в сотых по показателям (цена — в рублях последним элементом). */
  r: (x: readonly number[]) => number;
  vykladka: (x: readonly number[]) => string;
  vstuplenie: string;
}

const FORMULY_12: FormulaRejtinga[] = [
  {
    tovar: 'автомобиля',
    modeley: 'трёх моделей автомобилей',
    shapka: [
      'Модель автомобиля',
      'Безопасность',
      'Комфорт',
      'Функциональность',
      'Качество',
      'Дизайн',
    ],
    pokazateli: [
      ['S', 'безопасность', 1, 5],
      ['C', 'комфорт', 1, 5],
      ['F', 'функциональность', 1, 5],
      ['Q', 'качество', 1, 5],
      ['D', 'дизайн', 1, 5],
    ],
    formula: 'R = \\dfrac{3S + 2C + 2F + 2Q + D}{50}',
    r: ([s = 0, c = 0, f = 0, q = 0, d = 0]) => (3 * s + 2 * c + 2 * f + 2 * q + d) * 2,
    vykladka: ([s = 0, c = 0, f = 0, q = 0, d = 0]) =>
      `\\dfrac{3 \\cdot ${s} + 2 \\cdot ${c} + 2 \\cdot ${f} + 2 \\cdot ${q} + ${d}}{50} = \\dfrac{${3 * s + 2 * c + 2 * f + 2 * q + d}}{50}`,
    vstuplenie:
      'Автомобильный журнал определяет рейтинг автомобилей на основе показателей безопасности $S$, комфорта $C$, функциональности $F$, качества $Q$ и дизайна $D$.',
  },
  {
    tovar: 'фена',
    modeley: 'четырёх моделей фенов',
    shapka: ['Модель фена', 'Средняя цена (руб.)', 'Функциональность', 'Качество', 'Дизайн'],
    pokazateli: [
      ['F', 'функциональность', 0, 4],
      ['Q', 'качество', 0, 4],
      ['D', 'дизайн', 0, 4],
    ],
    cena: [5, 15],
    formula: 'R = 3(F + Q) + D - 0{,}01P',
    r: ([f = 0, q = 0, d = 0, p = 0]) => (3 * (f + q) + d) * 100 - p,
    vykladka: ([f = 0, q = 0, d = 0, p = 0]) =>
      `3 \\cdot (${f} + ${q}) + ${d} - 0{,}01 \\cdot ${cht(p)}`,
    vstuplenie:
      'Рейтинговое агентство определяет рейтинг электрических фенов для волос на основе средней цены $P$ (в рублях за штуку), а также показателей функциональности $F$, качества $Q$ и дизайна $D$.',
  },
  {
    tovar: 'мясорубки',
    modeley: 'четырёх моделей мясорубок',
    shapka: ['Модель мясорубки', 'Цена (руб. за шт.)', 'Функциональность', 'Качество', 'Дизайн'],
    pokazateli: [
      ['F', 'функциональность', 1, 4],
      ['Q', 'качество', 1, 4],
      ['D', 'дизайн', 1, 4],
    ],
    cena: [20, 50],
    formula: 'R = 4(2F + 2Q + D) - 0{,}01P',
    r: ([f = 0, q = 0, d = 0, p = 0]) => 4 * (2 * f + 2 * q + d) * 100 - p,
    vykladka: ([f = 0, q = 0, d = 0, p = 0]) =>
      `4 \\cdot (2 \\cdot ${f} + 2 \\cdot ${q} + ${d}) - 0{,}01 \\cdot ${cht(p)}`,
    vstuplenie:
      'Независимая экспертная лаборатория определяет рейтинг мясорубок на основе коэффициента ценности, равного $0{,}01$ средней цены $P$ (в рублях за штуку), показателей функциональности $F$, качества $Q$ и дизайна $D$.',
  },
  {
    tovar: 'микроволновой печи',
    modeley: 'четырёх моделей микроволновых печей',
    shapka: ['Модель печи', 'Средняя цена (руб.)', 'Функциональность', 'Качество', 'Дизайн'],
    pokazateli: [
      ['F', 'функциональность', 0, 4],
      ['Q', 'качество', 0, 4],
      ['D', 'дизайн', 0, 4],
    ],
    cena: [20, 50],
    formula: 'R = 8(F + Q) + 4D - 0{,}01P',
    r: ([f = 0, q = 0, d = 0, p = 0]) => (8 * (f + q) + 4 * d) * 100 - p,
    vykladka: ([f = 0, q = 0, d = 0, p = 0]) =>
      `8 \\cdot (${f} + ${q}) + 4 \\cdot ${d} - 0{,}01 \\cdot ${cht(p)}`,
    vstuplenie:
      'Рейтинговое агентство определяет рейтинг микроволновых печей на основе средней цены $P$ (в рублях за штуку), а также показателей функциональности $F$, качества $Q$ и дизайна $D$.',
  },
];

function modeli12(p: Params): number[][] {
  const f = syuzhet(FORMULY_12, p);
  const x = spisok(p, 'x');
  const k = f.pokazateli.length + (f.cena === undefined ? 0 : 1);
  const n = f.cena === undefined ? 3 : 4;
  return Array.from({ length: n }, (_, i) => x.slice(i * k, i * k + k));
}

export const P12_06: Prototip = {
  id: 'P12',
  gruppa: 'C',
  title: 'Рейтинг товара по формуле',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    return podobrat(
      () => {
        const v = rng.int(0, FORMULY_12.length - 1);
        const f = FORMULY_12[v] ?? FORMULY_12[0];
        const n = f?.cena === undefined ? 3 : 4;
        const x: number[] = [];
        for (let i = 0; i < n; i += 1) {
          for (const [, , ot, d] of f?.pokazateli ?? []) x.push(rng.int(ot, d));
          if (f?.cena !== undefined) x.push(rng.int(f.cena[0], f.cena[1]) * 100);
        }
        return { v, x, max: rng.int(0, 1) } as Params;
      },
      (p) => {
        const f = syuzhet(FORMULY_12, p);
        const r = modeli12(p).map(f.r);
        return new Set(r).size === r.length && r.every((x) => x > 0);
      },
    );
  },
  text(p) {
    const f = syuzhet(FORMULY_12, p);
    return `${f.vstuplenie} Рейтинг $R$ вычисляется по формуле $${f.formula}$. В таблице даны показатели ${f.modeley}. Найдите ${num(p, 'max') === 1 ? 'наивысший' : 'наименьший'} рейтинг ${f.tovar} из представленных в таблице моделей.`;
  },
  risunok(p) {
    const f = syuzhet(FORMULY_12, p);
    return tabl(
      f.shapka,
      modeli12(p).map((x, i) => {
        const pok = x.slice(0, f.pokazateli.length).map(String);
        return f.cena === undefined
          ? [BUKVY[i] ?? '', ...pok]
          : [BUKVY[i] ?? '', ch(x[f.pokazateli.length] ?? 0), ...pok];
      }),
    );
  },
  solve(p) {
    const f = syuzhet(FORMULY_12, p);
    const varianty: Variant[] = modeli12(p).map((x, i) => ({
      kto: `модель ${BUKVY[i]}`,
      raschet: `R = ${f.vykladka(x)} = ${cht(f.r(x), 100)}`,
      m: f.r(x),
      n: 100,
    }));
    const r = sravnit(varianty, num(p, 'max') === 0, {
      zagolovok: 'Считаем рейтинг каждой модели',
      vopros1: `Чему равен рейтинг модели ${BUKVY[0]}?`,
      vopros2: `У какой модели ${num(p, 'max') === 1 ? 'наивысший' : 'наименьший'} рейтинг?`,
      comment: 'Подставь показатели модели в формулу; сначала скобки и умножение.',
      sdvig: spisok(p, 'x')[0] ?? 0,
    });
    return { otvet: r.otvet, etapy: r.etapy, hints: r.hints };
  },
  proverka(p) {
    const f = syuzhet(FORMULY_12, p);
    const zn = modeli12(p).map((x) => {
      const [a = 0, b = 0, c = 0, d = 0, e = 0] = x;
      if (f.cena === undefined) return (3 * a + 2 * b + 2 * c + 2 * d + e) / 50;
      if (f.formula.startsWith('R = 3')) return 3 * (a + b) + c - 0.01 * d;
      if (f.formula.startsWith('R = 4')) return 4 * (2 * a + 2 * b + c) - 0.01 * d;
      return 8 * (a + b) + 4 * c - 0.01 * d;
    });
    return okr(num(p, 'max') === 1 ? Math.max(...zn) : Math.min(...zn));
  },
};

/* ── P13. Фундамент: камень или бетон ──────────────────────────── */

export const P13_06: Prototip = {
  id: 'P13',
  gruppa: 'C',
  title: 'Фундамент: каменный или бетонный',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => ({
        tk: rng.int(7, 10),
        mk: rng.int(6, 10),
        ts: rng.int(5, 9),
        ms: rng.int(4, 7) * 10,
        ck: rng.int(15, 20) * 100,
        cs: rng.int(70, 80) * 10,
        cm: rng.int(22, 28) * 10,
      }),
      (p) => {
        const [a, b] = varianty13(p).map((v) => v.m);
        return a !== b && Math.abs((a ?? 0) - (b ?? 0)) < 6000;
      },
    );
  },
  text(p) {
    return `При строительстве дома фирма использует один из типов фундамента: каменный или бетонный. Для каменного фундамента необходимо $${num(p, 'tk')}$ тонн природного камня и $${num(p, 'mk')}$ мешков цемента. Для бетонного фундамента необходимо $${num(p, 'ts')}$ тонн щебня и $${num(p, 'ms')}$ мешков цемента. Тонна камня стоит $${cht(num(p, 'ck'))}$ рублей, щебень стоит $${cht(num(p, 'cs'))}$ рублей за тонну, а мешок цемента стоит $${cht(num(p, 'cm'))}$ рублей. Сколько рублей будет стоить материал для фундамента, если выбрать наиболее дешёвый вариант?`;
  },
  solve(p) {
    const r = sravnit(varianty13(p), true, {
      zagolovok: 'Считаем оба варианта',
      vopros1: 'Сколько стоит каменный фундамент?',
      vopros2: 'Какой вариант дешевле?',
      comment: 'Камень и цемент считаются отдельно, потом складываются.',
      sdvig: num(p, 'tk'),
    });
    return { otvet: r.otvet, etapy: r.etapy, hints: r.hints };
  },
  proverka(p) {
    const k = num(p, 'tk') * num(p, 'ck') + num(p, 'mk') * num(p, 'cm');
    const b = num(p, 'ts') * num(p, 'cs') + num(p, 'ms') * num(p, 'cm');
    return bl(Math.min(k, b));
  },
};

function varianty13(p: Params): Variant[] {
  const [tk, mk, ts, ms, ck, cs, cm] = ['tk', 'mk', 'ts', 'ms', 'ck', 'cs', 'cm'].map((k) =>
    num(p, k),
  ) as [number, number, number, number, number, number, number];
  return [
    {
      kto: 'каменный',
      raschet: `${tk} \\cdot ${cht(ck)} + ${mk} \\cdot ${cht(cm)} = ${cht(tk * ck)} + ${cht(mk * cm)} = ${cht(tk * ck + mk * cm)}`,
      m: tk * ck + mk * cm,
    },
    {
      kto: 'бетонный',
      raschet: `${ts} \\cdot ${cht(cs)} + ${ms} \\cdot ${cht(cm)} = ${cht(ts * cs)} + ${cht(ms * cm)} = ${cht(ts * cs + ms * cm)}`,
      m: ts * cs + ms * cm,
    },
  ];
}

/* ── P14. Поезд или машина ─────────────────────────────────────── */

const GORODA_14 = [
  ['Санкт-Петербурга', 'Вологду'],
  ['Москвы', 'Нижний Новгород'],
  ['Екатеринбурга', 'Тюмень'],
  ['Казани', 'Самару'],
] as const;
const SEMYA = [
  { n: 2, slovo: 'двух человек', na: 'двоих' },
  { n: 3, slovo: 'трёх человек', na: 'троих' },
  { n: 4, slovo: 'четырёх человек', na: 'четверых' },
] as const;

export const P14_06: Prototip = {
  id: 'P14',
  gruppa: 'C',
  title: 'Поезд или своя машина',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => ({
        g: rng.int(0, GORODA_14.length - 1),
        s: rng.int(0, 2),
        b: rng.int(60, 150) * 10,
        l: rng.int(7, 12),
        d: rng.int(3, 9) * 100,
        c: rng.int(45, 62),
      }),
      (p) => {
        const [a, b] = varianty14(p).map((v) => v.m);
        return a !== b && Math.abs((a ?? 0) - (b ?? 0)) < 2000;
      },
    );
  },
  text(p) {
    const [ot, v] = syuzhet(GORODA_14, p, 'g');
    const s = SEMYA[num(p, 's')] ?? SEMYA[1];
    return `Семья из ${s.slovo} планирует поехать из ${ot} в ${v}. Можно ехать поездом, а можно — на своей машине. Билет на поезд на одного человека стоит $${cht(num(p, 'b'))}$ рублей. Автомобиль расходует $${num(p, 'l')}$ литров бензина на $100$ километров пути, расстояние по шоссе равно $${num(p, 'd')}$ км, а цена бензина равна $${num(p, 'c')}$ рублей за литр. Сколько рублей придётся заплатить за наиболее дешёвую поездку на ${s.na}?`;
  },
  solve(p) {
    const r = sravnit(varianty14(p), true, {
      zagolovok: 'Считаем оба способа',
      vopros1: 'Сколько стоят билеты на поезд на всю семью?',
      vopros2: 'Какой способ дешевле?',
      comment: 'Билет — на одного человека: умножь на число членов семьи.',
      sdvig: num(p, 'l'),
    });
    return { otvet: r.otvet, etapy: r.etapy, hints: r.hints };
  },
  proverka(p) {
    const s = SEMYA[num(p, 's')] ?? SEMYA[1];
    const poezd = s.n * num(p, 'b');
    const mashina = (num(p, 'd') / 100) * num(p, 'l') * num(p, 'c');
    return okr(Math.min(poezd, mashina));
  },
};

function varianty14(p: Params): Variant[] {
  const s = SEMYA[num(p, 's')] ?? SEMYA[1];
  const b = num(p, 'b');
  const l = num(p, 'l');
  const d = num(p, 'd');
  const c = num(p, 'c');
  const litry = (l * d) / 100;
  return [
    { kto: 'поезд', raschet: `${s.n} \\cdot ${cht(b)} = ${cht(s.n * b)}`, m: s.n * b },
    {
      kto: 'машина',
      raschet: `\\dfrac{${d}}{100} \\cdot ${l} = ${litry}\\ \\text{л},\\ ${litry} \\cdot ${c} = ${cht(litry * c)}`,
      m: litry * c,
    },
  ];
}

/* ── P15. Пряжа: готовая или окрасить ──────────────────────────── */

export const P15_06: Prototip = {
  id: 'P15',
  gruppa: 'C',
  title: 'Пряжа: купить цветную или окрасить',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const za = rng.pick([50, 100]);
        return {
          g: rng.int(4, 12) * 100,
          za,
          cg: rng.int(za === 50 ? 5 : 6, za === 50 ? 8 : 10) * 10,
          dn: rng.int(1, 3) * 10,
          kr: rng.int(2, 6) * 10,
          ob: rng.pick([200, 300, 400, 500]),
        };
      },
      (p) => {
        const [a, b] = varianty15(p).map((v) => v.m);
        return a !== b;
      },
    );
  },
  text(p) {
    const za = num(p, 'za');
    return `Для того чтобы связать свитер, хозяйке нужно $${num(p, 'g')}$ граммов шерстяной пряжи синего цвета. Можно купить синюю пряжу по цене $${num(p, 'cg')}$ рублей за $${za}$ граммов, а можно купить неокрашенную пряжу по цене $${num(p, 'cg') - num(p, 'dn')}$ рублей за $${za}$ граммов и окрасить её. Один пакетик краски стоит $${num(p, 'kr')}$ рублей и рассчитан на окраску $${num(p, 'ob')}$ граммов пряжи. Какой вариант дешевле? В ответе напишите, сколько рублей будет стоить эта покупка.`;
  },
  solve(p) {
    const r = sravnit(varianty15(p), true, {
      zagolovok: 'Считаем оба варианта',
      vopros1: 'Сколько стоит готовая синяя пряжа?',
      vopros2: 'Какой вариант дешевле?',
      comment: `Сначала узнай, сколько раз по $${num(p, 'za')}$ г содержится в нужной массе.`,
      sdvig: num(p, 'g') / 100,
    });
    const g = num(p, 'g');
    const ob = num(p, 'ob');
    const pak = Math.ceil(g / ob);
    return {
      otvet: r.otvet,
      etapy: [
        etap(
          'Сколько пакетиков краски',
          `$${g} : ${ob}${g % ob === 0 ? ` = ${pak}` : ` \\approx ${(g / ob).toFixed(1).replace('.', '{,}')}`}$ — ${g % ob === 0 ? '' : 'краску покупают целыми пакетиками, округляем вверх: '}нужно $${pak}$.`,
        ),
        ...r.etapy,
      ],
      hints: r.hints,
    };
  },
  proverka(p) {
    const k = num(p, 'g') / num(p, 'za');
    const gotovaya = k * num(p, 'cg');
    const okrasit =
      k * (num(p, 'cg') - num(p, 'dn')) +
      Math.ceil(num(p, 'g') / num(p, 'ob') - 1e-9) * num(p, 'kr');
    return okr(Math.min(gotovaya, okrasit));
  },
};

function varianty15(p: Params): Variant[] {
  const g = num(p, 'g');
  const za = num(p, 'za');
  const cg = num(p, 'cg');
  const cn = cg - num(p, 'dn');
  const kr = num(p, 'kr');
  const ob = num(p, 'ob');
  const k = g / za;
  const pak = Math.ceil(g / ob);
  return [
    { kto: 'готовая синяя пряжа', raschet: `${k} \\cdot ${cg} = ${cht(k * cg)}`, m: k * cg },
    {
      kto: 'неокрашенная пряжа и краска',
      raschet: `${k} \\cdot ${cn} + ${pak} \\cdot ${kr} = ${cht(k * cn)} + ${cht(pak * kr)} = ${cht(k * cn + pak * kr)}`,
      m: k * cn + pak * kr,
    },
  ];
}

/* ── P16. Доставка с условиями ─────────────────────────────────── */

const TOVARY_16 = [
  {
    vstuplenie: (n: number) =>
      `Для группы иностранных гостей требуется купить $${n}$ путеводителей. Нужные путеводители нашлись в трёх интернет-магазинах. Цена путеводителя и условия доставки всей покупки приведены в таблице.`,
    kto: 'Интернет-магазин',
    cenaZa: 'Цена путеводителя (руб. за шт.)',
    kolvo: [10, 16],
    cena: [24, 32],
    shagCeny: 10,
    dostavka: [150, 450],
    shagDost: 50,
    edinic: (n: number) => n,
    opis: (n: number) => `$${n}$ путеводителей`,
  },
  {
    vstuplenie: (n: number) =>
      `Строительный подрядчик планирует купить $${n}$ тонн облицовочного кирпича у одного из трёх поставщиков. Один кирпич весит $5$ кг. Цена кирпича и условия доставки всей покупки приведены в таблице.`,
    kto: 'Поставщик',
    cenaZa: 'Цена кирпича (руб. за шт.)',
    kolvo: [5, 20],
    cena: [44, 66],
    shagCeny: 1,
    dostavka: [40, 100],
    shagDost: 100,
    edinic: (n: number) => (n * 1000) / 5,
    opis: (n: number) => `$${n} \\cdot 1000 : 5 = ${cht((n * 1000) / 5)}$ кирпичей`,
  },
  {
    vstuplenie: (n: number) =>
      `Строительная фирма планирует купить $${n}$ м³ пеноблоков у одного из трёх поставщиков. Цены и условия доставки приведены в таблице.`,
    kto: 'Поставщик',
    cenaZa: 'Стоимость пеноблоков (руб. за 1 м³)',
    kolvo: [40, 80],
    cena: [24, 30],
    shagCeny: 100,
    dostavka: [60, 120],
    shagDost: 100,
    edinic: (n: number) => n,
    opis: (n: number) => `$${n}$ м³`,
  },
] as const;

/** Условия поставщиков: 0 — нет, 1 — бесплатно свыше X, 2 — скидка 50% свыше X. */
function varianty16(p: Params): Variant[] {
  const t = syuzhet(TOVARY_16, p);
  const n = t.edinic(num(p, 'n'));
  const c = spisok(p, 'c');
  const d = spisok(p, 'd');
  const u = spisok(p, 'u');
  const x = spisok(p, 'x');
  return [0, 1, 2].map((i) => {
    const tovar = n * (c[i] ?? 0);
    const dost = d[i] ?? 0;
    const porog = x[i] ?? 0;
    const srabotalo = (u[i] ?? 0) > 0 && tovar > porog;
    const dostItog = !srabotalo ? dost : u[i] === 1 ? 0 : dost / 2;
    const poyasnenie =
      (u[i] ?? 0) === 0
        ? ''
        : srabotalo
          ? `\\ (${cht(tovar)} > ${cht(porog)}:\\ \\text{${u[i] === 1 ? 'доставка бесплатно' : 'доставка за полцены'}})`
          : `\\ (${cht(tovar)} \\leqslant ${cht(porog)}:\\ \\text{скидки нет})`;
    return {
      kto: `${t.kto.toLowerCase()} ${BUKVY[i]}`,
      raschet: `${cht(n)} \\cdot ${cht(c[i] ?? 0)} + ${cht(dostItog)} = ${cht(tovar + dostItog)}${poyasnenie}`,
      m: tovar + dostItog,
    };
  });
}

export const P16_06: Prototip = {
  id: 'P16',
  gruppa: 'C',
  title: 'Покупка с доставкой и условиями',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    return podobrat(
      () => {
        const v = rng.int(0, TOVARY_16.length - 1);
        const t = TOVARY_16[v] ?? TOVARY_16[0];
        const n = rng.int(t.kolvo[0], t.kolvo[1]);
        const c = [0, 1, 2].map(() => rng.int(t.cena[0], t.cena[1]) * t.shagCeny);
        const d = [0, 1, 2].map(() => rng.int(t.dostavka[0], t.dostavka[1]) * t.shagDost);
        const u = [0, rng.int(1, 2), rng.int(1, 2)];
        const ed = t.edinic(n);
        /* Порог рядом с суммой заказа: то выше, то ниже. */
        const okrPorog = (v: number) => {
          const shag = v > 50000 ? 5000 : 100;
          return Math.round(v / shag) * shag;
        };
        const x = c.map((ci, i) => (i === 0 ? 0 : okrPorog(ed * ci * (1 + rng.int(-8, 8) / 100))));
        return { v, n, c, d, u, x } as Params;
      },
      (p) => {
        const vs = varianty16(p).map((v) => v.m);
        const min = Math.min(...vs);
        const c = spisok(p, 'c');
        const x = spisok(p, 'x');
        const t = syuzhet(TOVARY_16, p);
        const n = t.edinic(num(p, 'n'));
        const srabotalo = [1, 2].filter((i) => n * (c[i] ?? 0) > (x[i] ?? 0)).length;
        return (
          vs.filter((v) => v === min).length === 1 &&
          srabotalo === 1 &&
          x.every((v, i) => i === 0 || n * (c[i] ?? 0) !== v)
        );
      },
    );
  },
  text(p) {
    const t = syuzhet(TOVARY_16, p);
    return `${t.vstuplenie(num(p, 'n'))} Во сколько рублей обойдётся наиболее дешёвый вариант покупки с доставкой?`;
  },
  risunok(p) {
    const t = syuzhet(TOVARY_16, p);
    const c = spisok(p, 'c');
    const d = spisok(p, 'd');
    const u = spisok(p, 'u');
    const x = spisok(p, 'x');
    return tabl(
      [t.kto, t.cenaZa, 'Стоимость доставки (руб.)', 'Дополнительные условия'],
      [0, 1, 2].map((i) => [
        BUKVY[i] ?? '',
        ch(c[i] ?? 0),
        ch(d[i] ?? 0),
        u[i] === 0
          ? 'Нет'
          : u[i] === 1
            ? `Доставка бесплатная, если сумма заказа превышает ${ch(x[i] ?? 0)} руб.`
            : `Доставка со скидкой 50%, если сумма заказа превышает ${ch(x[i] ?? 0)} руб.`,
      ]),
    );
  },
  solve(p) {
    const t = syuzhet(TOVARY_16, p);
    const r = sravnit(varianty16(p), true, {
      zagolovok: 'Считаем каждого поставщика',
      vopros1: `Сколько стоит покупка с доставкой: ${t.kto.toLowerCase()} А?`,
      vopros2: 'Где дешевле всего?',
      comment: 'Сначала стоимость товара, потом проверь условие на доставку.',
      sdvig: num(p, 'n'),
    });
    return {
      otvet: r.otvet,
      etapy: [etap('Сколько покупаем', `Нужно ${t.opis(num(p, 'n'))}.`), ...r.etapy],
      hints: r.hints,
    };
  },
  proverka(p) {
    const t = syuzhet(TOVARY_16, p);
    const n = t.edinic(num(p, 'n'));
    const c = spisok(p, 'c');
    const d = spisok(p, 'd');
    const u = spisok(p, 'u');
    const x = spisok(p, 'x');
    const summy = c.map((ci, i) => {
      const s = n * ci;
      if (u[i] === 1 && s > (x[i] ?? 0)) return s;
      if (u[i] === 2 && s > (x[i] ?? 0)) return s + 0.5 * (d[i] ?? 0);
      return s + (d[i] ?? 0);
    });
    return okr(Math.min(...summy));
  },
};

/* ── P17. Перевозка груза ──────────────────────────────────────── */

const GRUZ = [3, 4, 5.5, 6, 8, 10, 12];

export const P17_06: Prototip = {
  id: 'P17',
  gruppa: 'C',
  title: 'Перевозка груза: число машин',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const g = rng
          .sample(
            GRUZ.map((_, i) => i),
            3,
          )
          .sort((a, b) => a - b);
        const c = g.map((i) => Math.round(((GRUZ[i] ?? 4) * rng.int(70, 90)) / 10) * 100);
        return { m: rng.int(30, 60), d: rng.int(4, 15) * 100, g, c } as Params;
      },
      (p) => {
        const vs = varianty17(p).map((v) => v.m);
        const min = Math.min(...vs);
        const g = spisok(p, 'g');
        /* Хотя бы у одной фирмы машины загружены не полностью. */
        return (
          vs.filter((v) => v === min).length === 1 &&
          g.some((i) => (num(p, 'm') * 10) % ((GRUZ[i] ?? 1) * 10) !== 0)
        );
      },
    );
  },
  text(p) {
    return `Для транспортировки $${num(p, 'm')}$ тонн груза на $${cht(num(p, 'd'))}$ км можно воспользоваться услугами одной из трёх фирм-перевозчиков. Стоимость перевозки и грузоподъёмность автомобилей каждого перевозчика указаны в таблице. Сколько рублей придётся заплатить за самую дешёвую перевозку?`;
  },
  risunok(p) {
    const g = spisok(p, 'g');
    const c = spisok(p, 'c');
    return tabl(
      [
        'Перевозчик',
        'Стоимость перевозки одним автомобилем (руб. на 100 км)',
        'Грузоподъёмность одного автомобиля (тонны)',
      ],
      g.map((i, k) => [BUKVY[k] ?? '', ch(c[k] ?? 0), ch((GRUZ[i] ?? 0) * 10, 10)]),
    );
  },
  solve(p) {
    const r = sravnit(varianty17(p), true, {
      zagolovok: 'Сколько машин и сколько это стоит',
      vopros1: 'Сколько стоит перевозка у перевозчика А?',
      vopros2: 'Какой перевозчик дешевле?',
      comment: 'Число машин округляется вверх: неполная машина всё равно едет.',
      sdvig: num(p, 'm'),
    });
    return { otvet: r.otvet, etapy: r.etapy, hints: r.hints };
  },
  proverka(p) {
    const g = spisok(p, 'g');
    const c = spisok(p, 'c');
    const summy = g.map(
      (i, k) => Math.ceil(num(p, 'm') / (GRUZ[i] ?? 1) - 1e-9) * (c[k] ?? 0) * (num(p, 'd') / 100),
    );
    return okr(Math.min(...summy));
  },
};

function varianty17(p: Params): Variant[] {
  const m = num(p, 'm');
  const d = num(p, 'd');
  const g = spisok(p, 'g');
  const c = spisok(p, 'c');
  return g.map((i, k) => {
    const gp = GRUZ[i] ?? 1;
    const mashin = Math.ceil(m / gp - 1e-9);
    const ck = c[k] ?? 0;
    return {
      kto: `перевозчик ${BUKVY[k]}`,
      raschet: `${m} : ${cht(gp * 10, 10)} \\to ${mashin}\\ \\text{маш.},\\ ${mashin} \\cdot ${cht(ck)} \\cdot ${d / 100} = ${cht(mashin * ck * (d / 100))}`,
      m: mashin * ck * (d / 100),
    };
  });
}

/* ── P18. Аренда автомобиля и топливо ─────────────────────────── */

const TOPLIVO = [
  ['Дизельное', 'дизельного топлива'],
  ['Бензин', 'бензина'],
  ['Газ', 'газа'],
] as const;

export const P18_06: Prototip = {
  id: 'P18',
  gruppa: 'C',
  title: 'Аренда автомобиля и топливо',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => ({
        d: rng.int(3, 9) * 100,
        r: [rng.int(5, 8), rng.int(8, 12), rng.int(12, 17)],
        a: [rng.int(32, 45) * 100, rng.int(25, 34) * 100, rng.int(26, 34) * 100],
        c: [rng.int(25, 34), rng.int(33, 42), rng.int(16, 22)],
      }),
      (p) => {
        const vs = varianty18(p).map((v) => v.m);
        const min = Math.min(...vs);
        return vs.filter((v) => v === min).length === 1;
      },
    );
  },
  text(p) {
    const c = spisok(p, 'c');
    return `Клиент хочет арендовать автомобиль на сутки для поездки протяжённостью $${num(p, 'd')}$ км. В таблице приведены характеристики автомобилей и стоимость их аренды. Помимо аренды, клиент обязан оплатить топливо для автомобиля на всю поездку. Цена дизельного топлива — $${c[0]}$ рублей за литр, бензина — $${c[1]}$ рублей за литр, газа — $${c[2]}$ рублей за литр. Сколько рублей заплатит клиент за аренду и топливо, если выберет самый дешёвый вариант?`;
  },
  risunok(p) {
    const r = spisok(p, 'r');
    const a = spisok(p, 'a');
    return tabl(
      ['Автомобиль', 'Топливо', 'Расход топлива (л на 100 км)', 'Арендная плата (руб. за 1 сутки)'],
      [0, 1, 2].map((i) => [BUKVY[i] ?? '', TOPLIVO[i]?.[0] ?? '', String(r[i]), ch(a[i] ?? 0)]),
    );
  },
  solve(p) {
    const r = sravnit(varianty18(p), true, {
      zagolovok: 'Аренда плюс топливо',
      vopros1: 'Сколько стоит поездка на автомобиле А?',
      vopros2: 'Какой автомобиль выгоднее?',
      comment: 'Литры: расход на 100 км умножь на число сотен километров.',
      sdvig: num(p, 'd') / 100,
    });
    return { otvet: r.otvet, etapy: r.etapy, hints: r.hints };
  },
  proverka(p) {
    const r = spisok(p, 'r');
    const a = spisok(p, 'a');
    const c = spisok(p, 'c');
    return okr(
      Math.min(
        ...[0, 1, 2].map((i) => (a[i] ?? 0) + ((r[i] ?? 0) * num(p, 'd') * (c[i] ?? 0)) / 100),
      ),
    );
  },
};

function varianty18(p: Params): Variant[] {
  const d = num(p, 'd');
  const r = spisok(p, 'r');
  const a = spisok(p, 'a');
  const c = spisok(p, 'c');
  return [0, 1, 2].map((i) => {
    const litry = ((r[i] ?? 0) * d) / 100;
    const toplivo = litry * (c[i] ?? 0);
    return {
      kto: `автомобиль ${BUKVY[i]}`,
      raschet: `${r[i]} \\cdot ${d / 100} = ${litry}\\ \\text{л},\\ ${cht(a[i] ?? 0)} + ${litry} \\cdot ${c[i]} = ${cht((a[i] ?? 0) + toplivo)}`,
      m: (a[i] ?? 0) + toplivo,
    };
  });
}

/* ── P19. Интернет-тарифы ──────────────────────────────────────── */

/** Цена в десятых долях рубля → запись. */
const r10 = (x: number) => ch(x, 10);

export const P19_06: Prototip = {
  id: 'P19',
  gruppa: 'D',
  title: 'Тарифы интернета: трафик за месяц',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const n1 = rng.pick([100, 200, 300]);
        const n2 = rng.pick([500, 700, 1000]);
        return {
          a0: rng.int(3, 5) * 5,
          n1,
          f1: rng.int(n1 / 10 - 2, n1 / 10 + 4) * 10,
          a1: rng.int(3, 5) * 5,
          n2,
          f2: rng.int(n2 / 10 - 8, n2 / 10 - 2) * 10,
          a2: rng.int(4, 6) * 5,
          u: rng.int(n1 / 10 + 5, n2 / 10 - 5) * 10,
        };
      },
      (p) => {
        const vs = varianty19(p).map((v) => v.m);
        const min = Math.min(...vs);
        return vs.filter((v) => v === min).length === 1 && new Set(vs).size === 3;
      },
    );
  },
  text(p) {
    return `Интернет-провайдер предлагает три тарифных плана. Пользователь предполагает, что его трафик составит $${num(p, 'u')}$ Мб в месяц, и исходя из этого выбирает наиболее дешёвый тарифный план. Сколько рублей должен будет заплатить пользователь за месяц, если его трафик действительно будет равен $${num(p, 'u')}$ Мб?`;
  },
  risunok(p) {
    const n1 = num(p, 'n1');
    const n2 = num(p, 'n2');
    return tabl(
      ['Тарифный план', 'Абонентская плата', 'Плата за трафик'],
      [
        ['План «0»', 'Нет', `${r10(num(p, 'a0'))} руб. за 1 Мб`],
        [
          `План «${n1}»`,
          `${ch(num(p, 'f1'))} руб. за ${n1} Мб трафика в месяц`,
          `${r10(num(p, 'a1'))} руб. за 1 Мб сверх ${n1} Мб`,
        ],
        [
          `План «${n2}»`,
          `${ch(num(p, 'f2'))} руб. за ${n2} Мб трафика в месяц`,
          `${r10(num(p, 'a2'))} руб. за 1 Мб сверх ${n2} Мб`,
        ],
      ],
    );
  },
  solve(p) {
    const r = sravnit(varianty19(p), true, {
      zagolovok: 'Считаем стоимость каждого плана',
      vopros1: 'Сколько стоит месяц на плане «0»?',
      vopros2: 'Какой план дешевле?',
      comment: 'Плата за мегабайты сверх включённых — только за превышение.',
      sdvig: num(p, 'u') / 10,
    });
    return { otvet: r.otvet, etapy: r.etapy, hints: r.hints };
  },
  proverka(p) {
    const u = num(p, 'u');
    const plan = (f: number, n: number, a: number) => f + Math.max(0, u - n) * (a / 10);
    return okr(
      Math.min(
        plan(0, 0, num(p, 'a0')),
        plan(num(p, 'f1'), num(p, 'n1'), num(p, 'a1')),
        plan(num(p, 'f2'), num(p, 'n2'), num(p, 'a2')),
      ),
    );
  },
};

function varianty19(p: Params): Variant[] {
  const u = num(p, 'u');
  const n1 = num(p, 'n1');
  const n2 = num(p, 'n2');
  const f1 = num(p, 'f1');
  const f2 = num(p, 'f2');
  const a0 = num(p, 'a0');
  const a1 = num(p, 'a1');
  const v0 = u * a0;
  const v1 = f1 * 10 + (u - n1) * a1;
  return [
    { kto: 'план «0»', raschet: `${u} \\cdot ${cht(a0, 10)} = ${cht(v0, 10)}`, m: v0, n: 10 },
    {
      kto: `план «${n1}»`,
      raschet: `${cht(f1)} + (${u} - ${n1}) \\cdot ${cht(a1, 10)} = ${cht(v1, 10)}`,
      m: v1,
      n: 10,
    },
    {
      kto: `план «${n2}»`,
      raschet: `${cht(f2)}\\ (\\text{трафик не больше ${n2} Мб})`,
      m: f2 * 10,
      n: 10,
    },
  ];
}

/* ── P20. Телефонные тарифы ────────────────────────────────────── */

export const P20_06: Prototip = {
  id: 'P20',
  gruppa: 'D',
  title: 'Тарифы связи: минуты разговора',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const n = rng.int(30, 45) * 10;
        return {
          a0: rng.pick([5, 6, 7, 8, 10]),
          n,
          f: rng.int(15, 30) * 10,
          a1: rng.pick([4, 5, 6, 8, 10, 15]),
          b: rng.int(25, 45) * 10 + rng.pick([0, 5, 9]),
          u: n + rng.int(5, 25) * 10,
        };
      },
      (p) => {
        const vs = varianty20(p).map((v) => v.m);
        const min = Math.min(...vs);
        return vs.filter((v) => v === min).length === 1 && new Set(vs).size === 3;
      },
    );
  },
  text(p) {
    return `Телефонная компания предоставляет на выбор три тарифных плана. Абонент предполагает, что общая длительность разговоров составит $${num(p, 'u')}$ минут в месяц, и исходя из этого выбирает наиболее дешёвый тарифный план. Сколько рублей должен будет заплатить абонент за месяц, если общая длительность разговоров действительно будет равна $${num(p, 'u')}$ минутам?`;
  },
  risunok(p) {
    const n = num(p, 'n');
    return tabl(
      ['Тарифный план', 'Абонентская плата (в месяц)', 'Плата за 1 минуту разговора'],
      [
        ['«Повременный»', 'Нет', `${r10(num(p, 'a0'))} руб.`],
        [
          '«Комбинированный»',
          `${ch(num(p, 'f'))} руб. за ${n} мин.`,
          `${r10(num(p, 'a1'))} руб. (сверх ${n} мин. в месяц)`,
        ],
        ['«Безлимитный»', `${ch(num(p, 'b'))} руб. в месяц`, 'Нет'],
      ],
    );
  },
  solve(p) {
    const r = sravnit(varianty20(p), true, {
      zagolovok: 'Считаем стоимость каждого тарифа',
      vopros1: 'Сколько стоит месяц на «Повременном» тарифе?',
      vopros2: 'Какой тариф дешевле?',
      comment: 'На «Комбинированном» доплата идёт только за минуты сверх включённых.',
      sdvig: num(p, 'u') / 10,
    });
    return { otvet: r.otvet, etapy: r.etapy, hints: r.hints };
  },
  proverka(p) {
    const u = num(p, 'u');
    return okr(
      Math.min(
        (u * num(p, 'a0')) / 10,
        num(p, 'f') + (Math.max(0, u - num(p, 'n')) * num(p, 'a1')) / 10,
        num(p, 'b'),
      ),
    );
  },
};

function varianty20(p: Params): Variant[] {
  const u = num(p, 'u');
  const n = num(p, 'n');
  const v0 = u * num(p, 'a0');
  const v1 = num(p, 'f') * 10 + (u - n) * num(p, 'a1');
  return [
    {
      kto: '«Повременный»',
      raschet: `${u} \\cdot ${cht(num(p, 'a0'), 10)} = ${cht(v0, 10)}`,
      m: v0,
      n: 10,
    },
    {
      kto: '«Комбинированный»',
      raschet: `${cht(num(p, 'f'))} + (${u} - ${n}) \\cdot ${cht(num(p, 'a1'), 10)} = ${cht(v1, 10)}`,
      m: v1,
      n: 10,
    },
    { kto: '«Безлимитный»', raschet: cht(num(p, 'b')), m: num(p, 'b') * 10, n: 10 },
  ];
}

/* ── P21. Мебельный салон: доход ───────────────────────────────── */

const MEBEL = [
  {
    mn: 'буфетов',
    rod: 'буфета',
    imena: ['Буфет «Анисим»', 'Буфет «Валерьян»', 'Буфет «Гордей»', 'Буфет «Мстислав»'],
  },
  {
    mn: 'гардеробов',
    rod: 'гардероба',
    imena: ['Гардероб «Антонина»', 'Гардероб «Галина»', 'Гардероб «Инна»', 'Гардероб «Лидия»'],
  },
  {
    mn: 'диванов',
    rod: 'дивана',
    imena: ['Диван «Аврора»', 'Диван «Вега»', 'Диван «Бриз»', 'Диван «Орион»'],
  },
  {
    mn: 'комодов',
    rod: 'комода',
    imena: ['Комод «Альт»', 'Комод «Барс»', 'Комод «Гранд»', 'Комод «Нота»'],
  },
] as const;
const FIRMY = ['«Альфа»', '«Альфа»', '«Бета»', '«Омикрон»'];

export const P21_06: Prototip = {
  id: 'P21',
  gruppa: 'D',
  title: 'Доход мебельного салона в процентах',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => ({
        v: rng.int(0, MEBEL.length - 1),
        porog: 20000,
        pr: [rng.int(10, 14) * 5, rng.int(4, 8) * 5, rng.int(6, 9) * 5, rng.int(8, 12) * 5],
        c: [
          rng.int(120, 195) * 100,
          rng.int(205, 260) * 100,
          rng.int(150, 210) * 100,
          rng.int(130, 180) * 100,
        ],
      }),
      (p) => {
        const vs = varianty21(p).map((v) => v.m);
        const max = Math.max(...vs);
        return vs.filter((v) => v === max).length === 1;
      },
    );
  },
  text(p) {
    const m = syuzhet(MEBEL, p);
    return `Мебельный салон заключает договоры с производителями мебели. В договорах указывается, сколько процентов от выручки поступает в доход мебельного салона. В прейскуранте приведены стоимости четырёх ${m.mn}. Определите, от продажи какого ${m.rod} салон получит в доход наибольшую сумму. В ответ запишите, сколько рублей поступит в доход салона от продажи этого ${m.rod}.`;
  },
  risunok(p) {
    const m = syuzhet(MEBEL, p);
    const pr = spisok(p, 'pr');
    const c = spisok(p, 'c');
    const t1 = tabl(
      ['Фирма-производитель', 'Процент от выручки, поступающий в доход салона', 'Примечания'],
      [
        ['«Альфа»', `${ch(pr[0] ?? 0, 10)}%`, 'Изделия стоимостью до 20 000 руб.'],
        ['«Альфа»', `${ch(pr[1] ?? 0, 10)}%`, 'Изделия стоимостью свыше 20 000 руб.'],
        ['«Бета»', `${ch(pr[2] ?? 0, 10)}%`, 'Все изделия'],
        ['«Омикрон»', `${ch(pr[3] ?? 0, 10)}%`, 'Все изделия'],
      ],
    );
    const t2 = tabl(
      ['Фирма-производитель', 'Изделие', 'Стоимость (руб.)'],
      m.imena.map((im, i) => [FIRMY[i] ?? '', im, ch(c[i] ?? 0)]),
    );
    return blokSootv(t1, t2);
  },
  solve(p) {
    const r = sravnit(varianty21(p), false, {
      zagolovok: 'Доход от каждого изделия',
      vopros1: 'Какой доход принесёт первое изделие?',
      vopros2: 'Какое изделие выгоднее всего салону?',
      comment: 'У «Альфы» процент зависит от стоимости изделия: до или свыше 20 000 руб.',
      sdvig: num(p, 'v'),
    });
    return { otvet: r.otvet, etapy: r.etapy, hints: r.hints };
  },
  proverka(p) {
    const pr = spisok(p, 'pr').map((x) => x / 10);
    const c = spisok(p, 'c');
    const dohod = [
      ((c[0] ?? 0) * ((c[0] ?? 0) > 20000 ? (pr[1] ?? 0) : (pr[0] ?? 0))) / 100,
      ((c[1] ?? 0) * ((c[1] ?? 0) > 20000 ? (pr[1] ?? 0) : (pr[0] ?? 0))) / 100,
      ((c[2] ?? 0) * (pr[2] ?? 0)) / 100,
      ((c[3] ?? 0) * (pr[3] ?? 0)) / 100,
    ];
    return okr(Math.max(...dohod));
  },
};

function varianty21(p: Params): Variant[] {
  const m = syuzhet(MEBEL, p);
  const pr = spisok(p, 'pr');
  const c = spisok(p, 'c');
  return m.imena.map((im, i) => {
    const ci = c[i] ?? 0;
    const proc = i < 2 ? (ci > 20000 ? (pr[1] ?? 0) : (pr[0] ?? 0)) : (pr[i] ?? 0);
    /* Доход в сотых рубля: ci · proc/10 / 100 = ci · proc / 1000. */
    return {
      kto: im,
      raschet: `${cht(ci)} \\cdot ${cht(proc, 1000)} = ${cht(ci * proc, 1000)}`,
      m: ci * proc,
      n: 1000,
    };
  });
}

/* ── P22. Смартфон в кредит ────────────────────────────────────── */

const SALONY = ['Эпсилон', 'Дельта', 'Омикрон'];

export const P22_06: Prototip = {
  id: 'P22',
  gruppa: 'D',
  title: 'Покупка в кредит: первый взнос и платежи',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const baza = rng.int(100, 200) * 100;
        return {
          c: [0, 1, 2].map(() => baza + rng.int(-10, 15) * 100),
          v: [0, 1, 2].map(() => rng.int(3, 6) * 5),
          s: [0, 1, 2].map(() => rng.pick([6, 12, 12])),
          k: rng.int(4, 12),
        } as Params;
      },
      (p) => {
        const vs = varianty22(p).map((v) => v.m);
        const min = Math.min(...vs);
        return vs.filter((v) => v === min).length === 1;
      },
    );
  },
  text: () =>
    'В трёх салонах сотовой связи один и тот же смартфон продаётся в кредит на разных условиях. Условия приведены в таблице. Определите, в каком из салонов покупка обойдётся дешевле всего (с учётом переплаты). В ответ запишите стоимость этой покупки в рублях.',
  risunok(p) {
    const c = spisok(p, 'c');
    const v = spisok(p, 'v');
    const s = spisok(p, 's');
    return tabl(
      [
        'Салон',
        'Стоимость смартфона (руб.)',
        'Первоначальный взнос (в % от стоимости)',
        'Срок кредита (мес.)',
        'Сумма ежемесячного платежа (руб.)',
      ],
      SALONY.map((im, i) => [im, ch(c[i] ?? 0), String(v[i]), String(s[i]), ch(platezh22(p, i))]),
    );
  },
  solve(p) {
    const r = sravnit(varianty22(p), true, {
      zagolovok: 'Взнос плюс все платежи',
      vopros1: 'Сколько стоит покупка в салоне «Эпсилон»?',
      vopros2: 'Где дешевле всего?',
      comment:
        'Первоначальный взнос — процент от стоимости; к нему прибавь все ежемесячные платежи.',
      sdvig: num(p, 'k'),
    });
    return { otvet: r.otvet, etapy: r.etapy, hints: r.hints };
  },
  proverka(p) {
    const c = spisok(p, 'c');
    const v = spisok(p, 'v');
    const s = spisok(p, 's');
    return okr(
      Math.min(
        ...[0, 1, 2].map((i) => ((c[i] ?? 0) * (v[i] ?? 0)) / 100 + (s[i] ?? 0) * platezh22(p, i)),
      ),
    );
  },
};

/** Ежемесячный платёж: остаток с переплатой k–(k+10)% на срок, округлённый до 10 руб. */
function platezh22(p: Params, i: number): number {
  const c = spisok(p, 'c');
  const v = spisok(p, 'v');
  const s = spisok(p, 's');
  const k = num(p, 'k');
  const ostatok = ((c[i] ?? 0) * (100 - (v[i] ?? 0))) / 100;
  return Math.round((ostatok * (1 + (k + i * 3) / 100)) / (s[i] ?? 1) / 10) * 10;
}

function varianty22(p: Params): Variant[] {
  const c = spisok(p, 'c');
  const v = spisok(p, 'v');
  const s = spisok(p, 's');
  return SALONY.map((im, i) => {
    const vznos = ((c[i] ?? 0) * (v[i] ?? 0)) / 100;
    const pl = platezh22(p, i);
    return {
      kto: `«${im}»`,
      raschet: `${cht(c[i] ?? 0)} \\cdot ${cht(v[i] ?? 0, 100)} + ${s[i]} \\cdot ${cht(pl)} = ${cht(vznos)} + ${cht((s[i] ?? 0) * pl)} = ${cht(vznos + (s[i] ?? 0) * pl)}`,
      m: vznos + (s[i] ?? 0) * pl,
    };
  });
}

/* ── P23. Прыжки в воду ────────────────────────────────────────── */

const RIM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** Итог спортсмена в сотых: сумма трёх средних оценок (десятые) × K (десятые). */
function itog23(p: Params, i: number): { sred: number[]; summa: number; itog: number } {
  const o = spisok(p, 'o').slice(i * 7, i * 7 + 7);
  const k = spisok(p, 'k')[i] ?? 0;
  const sred = [...o].sort((a, b) => a - b).slice(2, 5);
  const summa = sred.reduce((a, b) => a + b, 0);
  return { sred, summa, itog: summa * k };
}

export const P23_06: Prototip = {
  id: 'P23',
  gruppa: 'D',
  title: 'Прыжки в воду: итоговый балл',
  tip: 'nomera',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const k = [0, 1, 2].map(() => rng.int(12, 19) * 5);
        const o = Array.from({ length: 21 }, () => rng.int(50, 90));
        const it = [0, 1, 2].map((i) => {
          const s = [...o.slice(i * 7, i * 7 + 7)].sort((a, b) => a - b).slice(2, 5);
          return s.reduce((a, b) => a + b, 0) * (k[i] ?? 0);
        });
        const sr = [...it].sort((a, b) => a - b);
        const j = rng.int(0, 1);
        /* Порог — целое число между двумя соседними итогами (итоги — в сотых). */
        const T = Math.round(((sr[j] ?? 0) + (sr[j + 1] ?? 0)) / 200);
        return { k, o, T } as Params;
      },
      (p) => {
        const T = num(p, 'T') * 100;
        const it = [0, 1, 2].map((i) => itog23(p, i).itog);
        const vyshe = it.filter((x) => x > T).length;
        return vyshe >= 1 && vyshe <= 2 && it.every((x) => Math.abs(x - T) >= 50);
      },
    );
  },
  text(p) {
    return `На соревнованиях по прыжкам в воду судьи выставили оценки от $0$ до $10$ трём спортсменам. Результаты приведены в таблице (К — коэффициент сложности). Итоговый балл вычисляется следующим образом: две наибольшие и две наименьшие оценки отбрасываются, а три оставшиеся складываются, и их сумма умножается на коэффициент сложности. В ответе укажите номера спортсменов, итоговый балл которых больше $${num(p, 'T')}$, без пробелов, запятых и других дополнительных символов.`;
  },
  risunok(p) {
    const o = spisok(p, 'o');
    const k = spisok(p, 'k');
    return tabl(
      ['Номер спортсмена', 'К', ...RIM.map((r) => `${r} судья`)],
      [0, 1, 2].map((i) => [
        String(i + 1),
        ch(k[i] ?? 0, 10),
        ...o.slice(i * 7, i * 7 + 7).map((x) => `${Math.floor(x / 10)},${x % 10}`),
      ]),
    );
  },
  solve(p) {
    const T = num(p, 'T');
    const k = spisok(p, 'k');
    const ok = [1, 2, 3].filter((n) => itog23(p, n - 1).itog > T * 100);
    const otvet = ok.join('');
    return {
      otvet,
      etapy: [
        etap(
          'Три средние оценки',
          'Упорядочиваю оценки каждого спортсмена и отбрасываю по две с краёв.',
          ...[0, 1, 2].map((i) => {
            const it = itog23(p, i);
            return `Спортсмен ${i + 1}: $${it.sred.map((x) => cht(x, 10)).join(' + ')} = ${cht(it.summa, 10)}$, итог $${cht(it.summa, 10)} \\cdot ${cht(k[i] ?? 0, 10)} = ${cht(it.itog, 100)}$ — ${it.itog > T * 100 ? `больше $${T}$` : `не больше $${T}$`}.`;
          }),
        ),
        etap('Записываем номера', otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Какие оценки спортсмена 1 остаются после отбрасывания?',
          itog23(p, 0)
            .sred.map((x) => ch(x, 10))
            .join('; '),
          [
            spisok(p, 'o')
              .slice(0, 3)
              .map((x) => ch(x, 10))
              .join('; '),
            [...spisok(p, 'o').slice(0, 7)]
              .sort((a, b) => b - a)
              .slice(0, 3)
              .map((x) => ch(x, 10))
              .join('; '),
          ],
          T,
          'Расставь семь оценок по возрастанию и убери две первые и две последние.',
        ),
        vopros(
          'Сколько спортсменов набрали больше порога?',
          String(ok.length),
          ['0', '1', '2', '3'],
          T + 1,
          'Сумму трёх средних оценок умножь на коэффициент сложности.',
        ),
      ],
    };
  },
  proverka(p) {
    const o = spisok(p, 'o');
    const k = spisok(p, 'k');
    let s = '';
    for (let i = 0; i < 3; i += 1) {
      const sorted = o
        .slice(i * 7, i * 7 + 7)
        .map((x) => x / 10)
        .sort((a, b) => b - a);
      const ball = ((sorted[2] ?? 0) + (sorted[3] ?? 0) + (sorted[4] ?? 0)) * ((k[i] ?? 0) / 10);
      if (ball > num(p, 'T')) s += String(i + 1);
    }
    return s;
  },
};
