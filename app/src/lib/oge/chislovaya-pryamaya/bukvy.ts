/**
 * Задание 7, группы «Буквы на прямой» и «Свойства неравенств»: число a
 * на прямой, два числа m и n, разности трёх чисел, модули, степени,
 * обратные числа; сравнение дробей с одинаковым числителем и свойства
 * неравенств. Каждый тип — данные (Dannye…), сборка задачи по данным
 * (sobrat…) и случайные данные (sluchayn…).
 *
 * Ответ считается только по данным и точно: положения точек — целые
 * числа или десятичные дроби (drob.ts), подстановки — целыми.
 */

import type { Sluchay } from '@/lib/oge/chisla';
import { drob, naEkran, obratnoe, pol, sravnit, stepen, texTochno, type Drob } from './drob';
import { edinstvennyy, f, klyuchNomera, poka, vSkobkah } from './obshchee';
import { bukva, celyeShtrikhi, poPoryadku, pryamayaBezShtrikhov } from './risunok';
import type { Pryamaya, Zadacha } from './tipy';

const texD = texTochno;

/* ══ Число a на прямой: какое утверждение верно ═════════════════ */

/** Утверждение «a − c < 0», «c − a > 0»… */
export interface UtvA {
  vid: 'a-c' | 'c-a';
  znak: '<' | '>';
  c: number;
}

export interface DannyeChisloA {
  /** Положение a по рисунку (между целыми, не на штрихе). */
  a: Drob;
  utv: readonly UtvA[];
}

const texUtvA = (u: UtvA) => (u.vid === 'a-c' ? `a-${u.c}${u.znak}0` : `${u.c}-a${u.znak}0`);
/** «a − c < 0» ⇔ «a < c»; «c − a < 0» ⇔ «a > c». */
const ravnosilnoA = (u: UtvA): '<' | '>' => (u.vid === 'a-c' ? u.znak : u.znak === '<' ? '>' : '<');
const vernoA = (a: Drob, u: UtvA) => sravnit(a, drob(u.c)) === (ravnosilnoA(u) === '<' ? -1 : 1);

export function sobratChisloA(d: DannyeChisloA): Zadacha {
  const k = pol(d.a);
  if (sravnit(d.a, drob(k)) === 0) throw new Error('chislo-a: a на штрихе');
  const verny = d.utv.map((u) => vernoA(d.a, u));
  const j = edinstvennyy(verny, 'chislo-a');
  const N = Math.max(9, k + 3);
  const risunok: Pryamaya = {
    ot: -0.6,
    do: N + 0.9,
    shtrikhi: celyeShtrikhi(0, N, [0, 1]),
    tochki: [bukva(naEkran(d.a), 'a')],
    opisanie: `Координатная прямая с делениями через единицу, подписаны 0 и 1. Отмеченное число — между ${k} и ${k + 1}.`,
  };
  return {
    tip: 'chislo-a',
    tekst: 'На координатной прямой отмечено число $a$.',
    risunok,
    vopros: 'Какое из утверждений для этого числа является верным?',
    varianty: d.utv.map((u) => f(texUtvA(u))),
    klyuch: klyuchNomera(j),
    reshenie: [
      `По рисунку число $a$ лежит между ${k} и ${k + 1}: ${f(`${k}<a<${k + 1}`)}.`,
      ...d.utv.map(
        (u, i) =>
          `${i + 1}) ${f(`${texUtvA(u)}\\;\\Leftrightarrow\\;a${ravnosilnoA(u)}${u.c}`)} — ${verny[i] ? 'верно' : 'неверно'}.`,
      ),
      `Верное утверждение — под номером ${j + 1}.`,
    ],
  };
}

export function sluchaynoeChisloA(r: Sluchay): DannyeChisloA {
  return poka(
    r,
    (r) => {
      const k = r.ot(3, 8);
      const a = drob(10 * k + r.ot(2, 8), 10);
      const vse: UtvA[] = [];
      for (const vid of ['a-c', 'c-a'] as const)
        for (const znak of ['<', '>'] as const)
          for (let c = Math.max(1, k - 1); c <= k + 2; c += 1) vse.push({ vid, znak, c });
      const vernye = vse.filter((u) => vernoA(a, u));
      const nevernye = vse.filter((u) => !vernoA(a, u));
      const utv = [r.iz(vernye), ...r.peremeshat(nevernye).slice(0, 3)];
      /* Два равносильных утверждения в одном списке — подсказка; не берём. */
      const klyuchi = new Set(utv.map((u) => `${ravnosilnoA(u)}${u.c}`));
      if (klyuchi.size !== 4) return null;
      return { a, utv: r.peremeshat(utv) };
    },
    'chislo-a',
  );
}

/* ══ Два числа: какое утверждение верно / неверно ═══════════════ */

export type VidVyrazheniya = 'summa' | 'raznost' | 'proizv' | 'kvLevyy' | 'kvPravyy';

/** Утверждение «x + y > 0», «x²y < 0»… про буквы x, y с рисунка. */
export interface UtvDva {
  vid: VidVyrazheniya;
  x: string;
  y: string;
  znak: '<' | '>';
}

export interface ChisloNaPryamoy {
  imya: string;
  /** Положение по рисунку — целое (им же делается подстановка). */
  x: number;
}

export interface DannyeDvaChisla {
  tochki: readonly [ChisloNaPryamoy, ChisloNaPryamoy];
  utv: readonly UtvDva[];
  /** Что ищем: верное утверждение или неверное. */
  ishchem: 'verno' | 'neverno';
}

function texVyr(u: Pick<UtvDva, 'vid' | 'x' | 'y'>): string {
  switch (u.vid) {
    case 'summa':
      return `${u.x}+${u.y}`;
    case 'raznost':
      return `${u.x}-${u.y}`;
    case 'proizv':
      return `${u.x}${u.y}`;
    case 'kvLevyy':
      return `${u.x}^2${u.y}`;
    case 'kvPravyy':
      return `${u.x}${u.y}^2`;
  }
}

/** Подстановка и значение: «-1+2 = 1». */
function podstanovka(u: Pick<UtvDva, 'vid'>, X: number, Y: number): [string, number] {
  const st = (n: number) => (n < 0 ? `(${n})^2` : `${n}^2`);
  switch (u.vid) {
    case 'summa':
      return [`${X}+${vSkobkah(Y)}`, X + Y];
    case 'raznost':
      return [`${X}-${vSkobkah(Y)}`, X - Y];
    case 'proizv':
      return [`${vSkobkah(X)}\\cdot${vSkobkah(Y)}`, X * Y];
    case 'kvLevyy':
      return [`${st(X)}\\cdot${vSkobkah(Y)}`, X * X * Y];
    case 'kvPravyy':
      return [`${vSkobkah(X)}\\cdot${st(Y)}`, X * Y * Y];
  }
}

function znachenieBukvy(tochki: DannyeDvaChisla['tochki'], imya: string): number {
  const t = tochki.find((p) => p.imya === imya);
  if (t === undefined) throw new Error(`dva-chisla: нет буквы ${imya}`);
  return t.x;
}

const vernoDva = (d: Pick<DannyeDvaChisla, 'tochki'>, u: UtvDva) => {
  const v = podstanovka(u, znachenieBukvy(d.tochki, u.x), znachenieBukvy(d.tochki, u.y))[1];
  return u.znak === '<' ? v < 0 : v > 0;
};

/** Рисунок двух чисел: штрих нуля, точки на своих местах. */
function risunokDvuh(tochki: DannyeDvaChisla['tochki']): Pryamaya {
  const xs = tochki.map((t) => t.x);
  const lo = Math.min(0, ...xs);
  const hi = Math.max(0, ...xs);
  const pole = (hi - lo) * 0.22 + 0.4;
  return {
    ot: lo - pole,
    do: hi + pole * 1.2,
    shtrikhi: [{ x: 0, podpis: { vid: 'chislo', s: '0' } }],
    tochki: tochki.map((t) => bukva(t.x, t.imya)),
    opisanie:
      'Координатная прямая с отмеченным нулём и двумя числами: одно левее нуля, другое правее.',
  };
}

/** «m < 0 < n, причём |m| < |n|» — что видно на рисунке. */
function chtoVidno(tochki: DannyeDvaChisla['tochki']): string {
  const [l, p] = [...tochki].sort((a, b) => a.x - b.x) as [ChisloNaPryamoy, ChisloNaPryamoy];
  const blizhe = Math.abs(l.x) < Math.abs(p.x);
  return `По рисунку ${f(`${l.imya}<0<${p.imya}`)}, причём ${
    blizhe ? f(`|${l.imya}|<|${p.imya}|`) : f(`|${l.imya}|>|${p.imya}|`)
  }: ${f(blizhe ? p.imya : l.imya)} дальше от нуля.`;
}

export function sobratDvaChisla(d: DannyeDvaChisla): Zadacha {
  const [u, v] = d.tochki;
  if (
    u.x === 0 ||
    v.x === 0 ||
    Math.sign(u.x) === Math.sign(v.x) ||
    Math.abs(u.x) === Math.abs(v.x)
  ) {
    throw new Error('dva-chisla: нужны числа разных знаков и разных модулей');
  }
  const verny = d.utv.map((t) => vernoDva(d, t) === (d.ishchem === 'verno'));
  const j = edinstvennyy(verny, 'dva-chisla');
  return {
    tip: 'dva-chisla',
    tekst: `На координатной прямой отмечены числа ${f(u.imya)} и ${f(v.imya)}.`,
    risunok: risunokDvuh(d.tochki),
    vopros: `Какое из приведённых утверждений для этих чисел ${
      d.ishchem === 'verno' ? '**верно**' : '**неверно**'
    }?`,
    varianty: d.utv.map((t) => f(`${texVyr(t)}${t.znak}0`)),
    klyuch: klyuchNomera(j),
    reshenie: [
      chtoVidno(d.tochki),
      `Подставим числа, которые подходят под рисунок: ${f(`${u.imya}=${u.x}`)}, ${f(`${v.imya}=${v.x}`)}.`,
      ...d.utv.map((t, i) => {
        const [pod, val] = podstanovka(
          t,
          znachenieBukvy(d.tochki, t.x),
          znachenieBukvy(d.tochki, t.y),
        );
        const ok = vernoDva(d, t);
        return `${i + 1}) ${f(`${texVyr(t)}=${pod}=${val}${val < 0 ? '<' : '>'}0`)} — ${ok ? 'верно' : 'неверно'}.`;
      }),
      `${d.ishchem === 'verno' ? 'Верно' : 'Неверно'} утверждение ${j + 1}.`,
    ],
  };
}

const PARY_BUKV = [
  ['m', 'n'],
  ['a', 'b'],
  ['x', 'y'],
] as const;
/** Модули: одно число заметно дальше от нуля (не меньше чем вдвое). */
const MODULI = [
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 1],
  [3, 1],
  [4, 1],
  [2, 5],
  [5, 2],
] as const;

function sluchaynyePary(r: Sluchay): [ChisloNaPryamoy, ChisloNaPryamoy] {
  const [p, q] = r.iz(PARY_BUKV);
  const [s, t] = r.iz(MODULI);
  /* Какое из двух отрицательное — первое или второе. */
  return r.ot(0, 1) === 0
    ? [
        { imya: p, x: -s },
        { imya: q, x: t },
      ]
    : [
        { imya: p, x: s },
        { imya: q, x: -t },
      ];
}

export function sluchaynyeDvaChisla(r: Sluchay): DannyeDvaChisla {
  return poka(
    r,
    (r) => {
      const tochki = sluchaynyePary(r);
      const [u, v] = [tochki[0].imya, tochki[1].imya];
      const ishchem = r.iz(['verno', 'neverno'] as const);
      const vyrazheniya: Omit<UtvDva, 'znak'>[] = r
        .peremeshat([
          { vid: 'summa', x: u, y: v },
          { vid: 'raznost', x: u, y: v },
          { vid: 'raznost', x: v, y: u },
          { vid: 'proizv', x: u, y: v },
          { vid: 'kvLevyy', x: u, y: v },
          { vid: 'kvPravyy', x: u, y: v },
        ] as const)
        .slice(0, 4);
      const j = r.ot(0, 3);
      /* Знак ставится так, чтобы искомым было ровно одно утверждение. */
      const utv = vyrazheniya.map((e, i): UtvDva => {
        const nuzhnoVerno = (i === j) === (ishchem === 'verno');
        const polozh = vernoDva({ tochki }, { ...e, znak: '>' });
        return { ...e, znak: polozh === nuzhnoVerno ? '>' : '<' };
      });
      return { tochki, utv, ishchem };
    },
    'dva-chisla',
  );
}

/* ══ Два числа и модули: «m < n и |m| < |n|» ════════════════════ */

export interface DannyeModuli {
  tochki: readonly [ChisloNaPryamoy, ChisloNaPryamoy];
  /** Порядок вариантов: 0 — как в примере ФИПИ, 1 — как в тренажёре. */
  poryadok: 0 | 1;
}

const PORYADKI_MODULEY = [
  [
    ['<', '<'],
    ['>', '<'],
    ['<', '>'],
    ['>', '>'],
  ],
  [
    ['<', '<'],
    ['<', '>'],
    ['>', '>'],
    ['>', '<'],
  ],
] as const;

export function sobratModuli(d: DannyeModuli): Zadacha {
  const [u, v] = d.tochki;
  if (u.x === v.x || Math.abs(u.x) === Math.abs(v.x))
    throw new Error('moduli: равные числа или модули');
  const varianty = PORYADKI_MODULEY[d.poryadok];
  const verny = varianty.map(
    ([z1, z2]) =>
      (z1 === '<' ? u.x < v.x : u.x > v.x) &&
      (z2 === '<' ? Math.abs(u.x) < Math.abs(v.x) : Math.abs(u.x) > Math.abs(v.x)),
  );
  const j = edinstvennyy(verny, 'moduli');
  const levee = u.x < v.x;
  const blizhe = Math.abs(u.x) < Math.abs(v.x);
  return {
    tip: 'moduli',
    tekst: `На координатной прямой отмечены числа ${f(u.imya)} и ${f(v.imya)}.`,
    risunok: risunokDvuh(d.tochki),
    vopros: 'Какое из следующих утверждений верно?',
    varianty: varianty.map(
      ([z1, z2]) => `${f(`${u.imya}${z1}${v.imya}`)} и ${f(`|${u.imya}|${z2}|${v.imya}|`)}`,
    ),
    klyuch: klyuchNomera(j),
    reshenie: [
      `Число ${f(u.imya)} ${levee ? 'левее' : 'правее'} числа ${f(v.imya)}, поэтому ${f(
        `${u.imya}${levee ? '<' : '>'}${v.imya}`,
      )}.`,
      `Модуль — расстояние от нуля. ${f(u.imya)} ${blizhe ? 'ближе' : 'дальше'} к нулю, чем ${f(v.imya)}, поэтому ${f(
        `|${u.imya}|${blizhe ? '<' : '>'}|${v.imya}|`,
      )}.`,
      `Проверим подстановкой: ${f(`${u.imya}=${u.x}`)}, ${f(`${v.imya}=${v.x}`)}; ${f(
        `|${u.x}|=${Math.abs(u.x)}`,
      )}, ${f(`|${v.x}|=${Math.abs(v.x)}`)}.`,
      `Оба условия выполнены в варианте ${j + 1}.`,
    ],
  };
}

export function sluchaynyeModuli(r: Sluchay): DannyeModuli {
  return { tochki: sluchaynyePary(r), poryadok: r.iz([0, 1] as const) };
}

/* ══ Три числа: какая из разностей отрицательна / положительна ══ */

export interface DannyeRaznosti {
  tochki: readonly ChisloNaPryamoy[];
  /** Разности «первое минус второе». */
  raznosti: readonly (readonly [string, string])[];
  ishchem: 'otric' | 'polozh';
}

export function sobratRaznosti(d: DannyeRaznosti): Zadacha {
  const x = (imya: string) => znachenieBukvy(d.tochki as DannyeDvaChisla['tochki'], imya);
  const znaki = d.raznosti.map(([p, q]) => Math.sign(x(p) - x(q)));
  if (znaki.includes(0)) throw new Error('raznosti: совпадают точки');
  const nuzhen = d.ishchem === 'otric' ? -1 : 1;
  const j = edinstvennyy(
    znaki.map((z) => z === nuzhen),
    'raznosti',
  );
  const poPoryadku_ = [...d.tochki].sort((a, b) => a.x - b.x);
  const imena = d.tochki.map((t) => f(t.imya));
  const spisok = d.raznosti.map(([p, q]) => f(`${p}-${q}`));
  const xs = poPoryadku(d.tochki.map((t) => t.x));
  return {
    tip: 'raznosti',
    tekst: `На координатной прямой отмечены числа ${imena.slice(0, -1).join(', ')} и ${imena.at(-1)}.`,
    risunok: pryamayaBezShtrikhov(
      d.tochki.map((t, i) => bukva(xs[i]!, t.imya)),
      `Координатная прямая без делений; слева направо: ${poPoryadku_.map((t) => t.imya).join(', ')}.`,
    ),
    vopros: `Какая из разностей ${spisok.join(', ')} ${d.ishchem === 'otric' ? 'отрицательна' : 'положительна'}?`,
    varianty: [...spisok, 'невозможно определить'],
    klyuch: klyuchNomera(j),
    reshenie: [
      `По рисунку ${f(poPoryadku_.map((t) => t.imya).join('<'))}: правее — значит, больше.`,
      ...d.raznosti.map(([p, q], i) => {
        const z = znaki[i]!;
        return `${i + 1}) ${f(`${p}${z > 0 ? '>' : '<'}${q}`)}, значит, ${f(`${p}-${q}${z > 0 ? '>' : '<'}0`)} — ${
          z > 0 ? 'положительна' : 'отрицательна'
        }.`;
      }),
      `${d.ishchem === 'otric' ? 'Отрицательна' : 'Положительна'} разность ${spisok[j]} — вариант ${j + 1}. Положение точек известно, так что вариант 4 не подходит.`,
    ],
  };
}

const TROYKI = [
  ['r', 's', 't'],
  ['p', 'q', 'r'],
  ['x', 'y', 'z'],
  ['a', 'b', 'c'],
] as const;

export function sluchaynyeRaznosti(r: Sluchay): DannyeRaznosti {
  const imena = r.iz(TROYKI);
  /* Три разных положения с заметными промежутками. */
  const x1 = r.ot(0, 3);
  const x2 = x1 + r.ot(2, 5);
  const x3 = x2 + r.ot(1, 5);
  const polozheniya = r.peremeshat([x1, x2, x3]);
  const tochki = imena.map((imya, i) => ({ imya, x: polozheniya[i]! }));
  const ishchem = r.iz(['otric', 'polozh'] as const);
  const nuzhen = ishchem === 'otric' ? -1 : 1;
  const pary = r.peremeshat([
    [0, 1],
    [0, 2],
    [1, 2],
  ] as const);
  const j = r.ot(0, 2);
  const raznosti = pary.map(([i, k], n) => {
    const [p, q] = [tochki[i]!, tochki[k]!];
    const zn = Math.sign(p.x - q.x);
    /* Искомая — со знаком «nuzhen», остальные — с противоположным. */
    const pryamo = n === j ? zn === nuzhen : zn !== nuzhen;
    return pryamo ? ([p.imya, q.imya] as const) : ([q.imya, p.imya] as const);
  });
  return { tochki, raznosti, ishchem };
}

/* ══ Степени числа a: какое наименьшее ══════════════════════════ */

export interface DannyeStepeni {
  /** Положение a по рисунку (десятичная дробь). */
  a: Drob;
  pokazateli: readonly [number, number, number];
}

const texStepeni = (k: number) => (k === 1 ? 'a' : `a^${k}`);

/** Положение числа словами — для подписи рисунка экранному чтецу. */
const OBLAST_SLOVAMI: Record<string, string> = {
  'a<-1': 'левее минус единицы',
  '-1<a<0': 'между минус единицей и нулём',
  '0<a<1': 'между нулём и единицей',
  'a>1': 'правее единицы',
};

function oblastA(a: Drob): string {
  if (sravnit(a, drob(-1)) < 0) return 'a<-1';
  if (sravnit(a, drob(0)) < 0) return '-1<a<0';
  if (sravnit(a, drob(1)) < 0) return '0<a<1';
  return 'a>1';
}

export function sobratStepeni(d: DannyeStepeni): Zadacha {
  const { a } = d;
  for (const g of [-1, 0, 1])
    if (sravnit(a, drob(g)) === 0) throw new Error('stepeni: a на штрихе');
  const zn = d.pokazateli.map((k) => stepen(a, k));
  const min = zn.reduce((m, z) => (sravnit(z, m) < 0 ? z : m));
  const j = edinstvennyy(
    zn.map((z) => sravnit(z, min) === 0),
    'stepeni',
  );
  const poVozr = d.pokazateli.map((k, i) => ({ k, z: zn[i]! })).sort((p, q) => sravnit(p.z, q.z));
  const ax = naEkran(a);
  /* Штрихи: ноль и ближайшее к a из −1 и 1. */
  const shtr = ax < 0 ? [-1, 0] : [0, 1];
  const lo = Math.min(ax, ...shtr);
  const hi = Math.max(ax, ...shtr);
  return {
    tip: 'stepeni',
    tekst: 'На координатной прямой отмечено число $a$.',
    risunok: {
      ot: lo - 0.7,
      do: hi + 0.9,
      shtrikhi: celyeShtrikhi(shtr[0]!, shtr[1]!, 'vse'),
      tochki: [bukva(ax, 'a', 'verh')],
      opisanie: `Координатная прямая, подписаны ${shtr.join(' и ').replace('-', 'минус ')}; отмеченное число ${OBLAST_SLOVAMI[oblastA(a)]}.`,
    },
    vopros: 'Какое из перечисленных чисел наименьшее?',
    varianty: [...d.pokazateli.map((k) => f(texStepeni(k))), 'нет данных'],
    klyuch: klyuchNomera(j),
    reshenie: [
      `По рисунку ${f(oblastA(a))}. Возьмём число с рисунка: ${f(`a=${texD(a)}`)}.`,
      `Посчитаем: ${d.pokazateli
        .filter((k) => k !== 1)
        .map((k, i, arr) => {
          const z = zn[d.pokazateli.indexOf(k)]!;
          return f(`a^${k}=${texD(z)}`) + (i < arr.length - 1 ? ',' : '.');
        })
        .join(' ')}`,
      `По возрастанию: ${f(poVozr.map((p) => texD(p.z)).join('<'))}, то есть ${f(
        poVozr.map((p) => texStepeni(p.k)).join('<'),
      )}.`,
      `Наименьшее — ${f(texStepeni(d.pokazateli[j]!))}, вариант ${j + 1}. Знак и положение $a$ известны, поэтому «нет данных» не подходит.`,
    ],
  };
}

export function sluchaynyeStepeni(r: Sluchay): DannyeStepeni {
  const oblast = r.ot(0, 3);
  const des = r.ot(2, 8);
  const a10 = [-(10 + des), -des, des, 10 + des][oblast]!;
  const pokazateli = r.iz([
    [1, 2, 3],
    [2, 3, 4],
  ] as const);
  return { a: drob(a10, 10), pokazateli };
}

/* ══ Обратные числа: расположить 1/x, 1/y и 1 по возрастанию ════ */

/** Элемент списка: обратное к первой букве, ко второй или единица. */
export type ChlenObr = 'u' | 'v' | '1';

export interface ChisloDrob {
  imya: string;
  x: Drob;
}

export interface DannyeObratnye {
  tochki: readonly [ChisloDrob, ChisloDrob];
  varianty: readonly (readonly ChlenObr[])[];
}

export function sobratObratnye(d: DannyeObratnye): Zadacha {
  const [u, v] = d.tochki;
  for (const t of d.tochki) {
    if (t.x.p === 0 || sravnit(t.x, drob(1)) === 0) throw new Error('obratnye: точка в 0 или 1');
  }
  const znach = (c: ChlenObr) => (c === 'u' ? obratnoe(u.x) : c === 'v' ? obratnoe(v.x) : drob(1));
  const tex = (c: ChlenObr) =>
    c === 'u' ? `\\frac{1}{${u.imya}}` : c === 'v' ? `\\frac{1}{${v.imya}}` : '1';
  const verny = d.varianty.map(
    (s) => sravnit(znach(s[0]!), znach(s[1]!)) < 0 && sravnit(znach(s[1]!), znach(s[2]!)) < 0,
  );
  const j = edinstvennyy(verny, 'obratnye');
  const cep = [
    { t: u.imya, z: u.x },
    { t: v.imya, z: v.x },
    { t: '0', z: drob(0) },
    { t: '1', z: drob(1) },
  ].sort((p, q) => sravnit(p.z, q.z));
  const xs = [naEkran(u.x), naEkran(v.x)];
  const lo = Math.min(0, ...xs);
  const hi = Math.max(1, ...xs);
  const pole = (hi - lo) * 0.18;
  const pravilo = (t: ChisloDrob) => {
    if (t.x.p < 0) return f(`${t.imya}<0\\;\\Rightarrow\\;\\frac{1}{${t.imya}}<0`);
    if (sravnit(t.x, drob(1)) < 0)
      return f(`0<${t.imya}<1\\;\\Rightarrow\\;\\frac{1}{${t.imya}}>1`);
    return f(`${t.imya}>1\\;\\Rightarrow\\;0<\\frac{1}{${t.imya}}<1`);
  };
  return {
    tip: 'obratnye',
    tekst: `Расположите в порядке возрастания числа ${f(`\\frac{1}{${u.imya}}`)}, ${f(`\\frac{1}{${v.imya}}`)} и 1.`,
    risunok: {
      ot: lo - pole - 0.15,
      do: hi + pole + 0.25,
      shtrikhi: celyeShtrikhi(0, 1, 'vse'),
      tochki: d.tochki.map((t) => bukva(naEkran(t.x), t.imya, 'verh')),
      opisanie: 'Координатная прямая с подписанными 0 и 1 и двумя отмеченными числами.',
    },
    varianty: d.varianty.map((s) => f(s.map(tex).join(',\\ '))),
    klyuch: klyuchNomera(j),
    reshenie: [
      `По рисунку ${f(cep.map((c) => c.t).join('<'))}. Отсюда: ${pravilo(u)}; ${pravilo(v)}.`,
      `Проверим числами с рисунка: ${f(`${u.imya}=${texD(u.x)}`)}, ${f(`${v.imya}=${texD(v.x)}`)}. Тогда ${f(
        `\\frac{1}{${u.imya}}=${texD(obratnoe(u.x))}`,
      )}, ${f(`\\frac{1}{${v.imya}}=${texD(obratnoe(v.x))}`)}.`,
      `По возрастанию: ${f(d.varianty[j]!.map(tex).join('<'))} — вариант ${j + 1}.`,
    ],
  };
}

/** Числа, обратные к которым — конечные десятичные дроби. */
const MEZHDU_0_1 = ['0,2', '0,25', '0,4', '0,5', '0,8'];
const BOLSHE_1 = ['1,25', '1,6', '2', '2,5'];
const MENSHE_0 = ['-0,5', '-0,8', '-1,25', '-2', '-0,4'];

function izStroki(s: string): Drob {
  const [c, d = ''] = s.replace('-', '').split(',');
  const p = Number(`${c}${d}`);
  return drob(s.startsWith('-') ? -p : p, 10 ** d.length);
}

export function sluchaynyeObratnye(r: Sluchay): DannyeObratnye {
  const [p, q] = r.iz([...PARY_BUKV, ['a', 'c']] as const);
  /* Расположения из задачника: 0<x<1<y, x<0<1<y, 1<x<y, x<0<y<1. */
  const vid = r.ot(0, 3);
  let x: Drob;
  let y: Drob;
  if (vid === 0) {
    x = izStroki(r.iz(MEZHDU_0_1));
    y = izStroki(r.iz(BOLSHE_1));
  } else if (vid === 1) {
    x = izStroki(r.iz(MENSHE_0));
    y = izStroki(r.iz(BOLSHE_1));
  } else if (vid === 2) {
    const [s, t] = r.peremeshat(BOLSHE_1);
    [x, y] =
      sravnit(izStroki(s!), izStroki(t!)) < 0
        ? [izStroki(s!), izStroki(t!)]
        : [izStroki(t!), izStroki(s!)];
  } else {
    x = izStroki(r.iz(MENSHE_0));
    y = izStroki(r.iz(MEZHDU_0_1));
  }
  const tochki: [ChisloDrob, ChisloDrob] = [
    { imya: p, x },
    { imya: q, x: y },
  ];
  const vse: ChlenObr[][] = [
    ['u', 'v', '1'],
    ['u', '1', 'v'],
    ['v', 'u', '1'],
    ['v', '1', 'u'],
    ['1', 'u', 'v'],
    ['1', 'v', 'u'],
  ];
  const znach = (c: ChlenObr) => (c === 'u' ? obratnoe(x) : c === 'v' ? obratnoe(y) : drob(1));
  const vozr = (s: ChlenObr[]) =>
    sravnit(znach(s[0]!), znach(s[1]!)) < 0 && sravnit(znach(s[1]!), znach(s[2]!)) < 0;
  const vernyy = vse.find(vozr)!;
  const nevernye = r.peremeshat(vse.filter((s) => !vozr(s))).slice(0, 3);
  return { tochki, varianty: r.peremeshat([vernyy, ...nevernye]) };
}

/* ══ Сравнение дробей с одинаковым числителем ═══════════════════ */

export interface DannyeSravnenieDrobey {
  /** Общий числитель. */
  k: number;
  /** Условие на знаменатели: a < b или a > b. */
  znak: '<' | '>';
}

export function sobratSravnenieDrobey(d: DannyeSravnenieDrobey): Zadacha {
  if (d.k <= 0) throw new Error('sravnenie-drobey: числитель должен быть положительным');
  const A = `\\frac{${d.k}}{a}`;
  const B = `\\frac{${d.k}}{b}`;
  /* Подстановка a, b с тем же порядком: 1 и 2 (или 2 и 1). */
  const [a, b] = d.znak === '<' ? [1, 2] : [2, 1];
  const za = drob(d.k, a);
  const zb = drob(d.k, b);
  const s = sravnit(za, zb);
  const varianty = [`${A}>${B}`, `${A}<${B}`, `${A}=${B}`];
  const j = s > 0 ? 0 : s < 0 ? 1 : 2;
  return {
    tip: 'sravnenie-drobey',
    tekst: `Сравните числа ${f(A)} и ${f(B)}, если $a$, $b$ — положительные числа и ${f(`a${d.znak}b`)}.`,
    varianty: [...varianty.map(f), 'невозможно определить'],
    klyuch: klyuchNomera(j),
    reshenie: [
      'Числители одинаковые, знаменатели положительные: больше та дробь, у которой знаменатель меньше.',
      `${f(`a${d.znak}b`)}, поэтому ${f(varianty[j]!)}.`,
      `Проверим: пусть ${f(`a=${a}`)}, ${f(`b=${b}`)}. Тогда ${f(`\\frac{${d.k}}{${a}}=${texD(za)}`)}, ${f(
        `\\frac{${d.k}}{${b}}=${texD(zb)}`,
      )}, ${f(`${texD(za)}${s > 0 ? '>' : '<'}${texD(zb)}`)}.`,
      `Верно сравнение ${j + 1}. Знаки чисел известны, поэтому «невозможно определить» не подходит.`,
    ],
  };
}

export function sluchaynyeSravnenieDrobey(r: Sluchay): DannyeSravnenieDrobey {
  return { k: r.ot(1, 9), znak: r.iz(['<', '>'] as const) };
}

/* ══ Свойства неравенств: какое утверждение неверно, если x < y ══ */

export type VidSvoystva = 'minus' | 'plus' | 'del' | 'umn' | 'delMinus' | 'umnMinus';

export interface UtvSvoystvo {
  vid: VidSvoystva;
  c: number;
}

export interface DannyeSvoystva {
  x: string;
  y: string;
  utv: readonly UtvSvoystvo[];
}

function texSvoystva(u: UtvSvoystvo, x: string, y: string): string {
  switch (u.vid) {
    case 'minus':
      return `${x}-${u.c}<${y}-${u.c}`;
    case 'plus':
      return `${x}+${u.c}<${y}+${u.c}`;
    case 'del':
      return `\\frac{${x}}{${u.c}}<\\frac{${y}}{${u.c}}`;
    case 'umn':
      return `${u.c}${x}<${u.c}${y}`;
    case 'delMinus':
      return `-\\frac{${x}}{${u.c}}<-\\frac{${y}}{${u.c}}`;
    case 'umnMinus':
      return `-${u.c}${x}<-${u.c}${y}`;
  }
}

/** Левая и правая части при x = 1, y = 2 — точно (утверждения линейные). */
function chasti(u: UtvSvoystvo, X: number, Y: number): [Drob, Drob] {
  switch (u.vid) {
    case 'minus':
      return [drob(X - u.c), drob(Y - u.c)];
    case 'plus':
      return [drob(X + u.c), drob(Y + u.c)];
    case 'del':
      return [drob(X, u.c), drob(Y, u.c)];
    case 'umn':
      return [drob(u.c * X), drob(u.c * Y)];
    case 'delMinus':
      return [drob(-X, u.c), drob(-Y, u.c)];
    case 'umnMinus':
      return [drob(-u.c * X), drob(-u.c * Y)];
  }
}

/**
 * Утверждение верно при всех x < y? Обе части — линейные функции с
 * одним и тем же коэффициентом, поэтому хватает одной подстановки
 * x = 1, y = 2.
 */
const vernoSvoystvo = (u: UtvSvoystvo) => {
  const [l, p] = chasti(u, 1, 2);
  return sravnit(l, p) < 0;
};

const DEYSTVIE: Record<VidSvoystva, (c: number) => string> = {
  minus: (c) => `Вычтем ${c} из обеих частей`,
  plus: (c) => `Прибавим ${c} к обеим частям`,
  del: (c) => `Разделим обе части на положительное число ${c}`,
  umn: (c) => `Умножим обе части на положительное число ${c}`,
  delMinus: (c) => `Разделим обе части на отрицательное число ${f(`-${c}`)}`,
  umnMinus: (c) => `Умножим обе части на отрицательное число ${f(`-${c}`)}`,
};

export function sobratSvoystva(d: DannyeSvoystva): Zadacha {
  for (const u of d.utv) if (u.c <= 0) throw new Error('svoystva: c должно быть положительным');
  const verny = d.utv.map((u) => !vernoSvoystvo(u));
  const j = edinstvennyy(verny, 'svoystva');
  return {
    tip: 'svoystva',
    tekst: `Какие из данных утверждений неверны, если ${f(`${d.x}<${d.y}`)}?`,
    varianty: d.utv.map((u) => f(texSvoystva(u, d.x, d.y))),
    klyuch: klyuchNomera(j),
    reshenie: [
      'К обеим частям неравенства можно прибавить и вычесть одно и то же число, умножить и разделить на положительное — знак сохраняется. При умножении или делении на отрицательное число знак меняется на противоположный.',
      ...d.utv.map((u, i) => {
        const ok = vernoSvoystvo(u);
        const t = texSvoystva(u, d.x, d.y);
        return `${i + 1}) ${DEYSTVIE[u.vid](u.c)}: ${ok ? `${f(t)} — верно` : `знак меняется, ${f(t.replace('<', '>'))}, поэтому ${f(t)} — неверно`}.`;
      }),
      `Неверно утверждение ${j + 1}.`,
    ],
  };
}

export function sluchaynyeSvoystva(r: Sluchay): DannyeSvoystva {
  const [x, y] = r.iz([
    ['x', 'y'],
    ['a', 'c'],
    ['a', 'b'],
  ] as const);
  const vernye: VidSvoystva[] = r.peremeshat(['minus', 'plus', 'del', 'umn'] as const).slice(0, 3);
  const nevernoe: VidSvoystva = r.iz(['delMinus', 'umnMinus'] as const);
  const c = () => r.ot(2, 49);
  const malye = () => r.ot(2, 9);
  const utv = r.peremeshat([...vernye, nevernoe]).map((vid): UtvSvoystvo => ({
    vid,
    c:
      vid === 'minus' || vid === 'plus'
        ? c()
        : malye() + (vid === 'del' || vid === 'delMinus' ? r.ot(0, 20) : 0),
  }));
  return { x, y, utv };
}
