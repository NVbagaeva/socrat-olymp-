/**
 * База, №7: соответствия по графикам функций — угловые коэффициенты
 * прямых, поведение функции на отрезке и на интервалах, знаки функции и
 * производной в точках, касательные и графики производных.
 *
 * Кривые — гладкий сплайн по узлам на целой сетке (lib/proizvodnaya/
 * spline.ts, тот же, что у графиков профиля): между узлами кривая
 * монотонна, экстремумы — ровно в узлах. Рисунки — движок ris7.ts.
 *
 * solve сопоставляет по тому, как задача собрана (номер класса у каждого
 * графика); proverka заново читает каждый график численно (значения,
 * разности, производная) и перебирает 24 сопоставления — подходить
 * должно ровно одно.
 */

import { konechna, tex, zapis } from '../chisla';
import { etap, num, otvetStroka, podobrat, spisok, vopros } from '../kirpichi';
import {
  BUKVY_LAT,
  BUKVY_RU,
  blokSootv,
  peremeshat,
  sopostavleniya,
  spisokSootv,
  tablicaSootv,
} from '../sootvetstvie';
import type { HintStep, Params, Prototip } from '../types';
import { postroit } from '@/lib/proizvodnaya/spline';
import type { Uzel } from '@/lib/proizvodnaya/types';
import type { Rng } from '@/lib/veroyatnost/generator';
import { grafik, paneli, type Panel } from './ris7';

const TEKST_POSLE = 'В таблице под каждой буквой укажите соответствующий номер.';

/* ── Числа ────────────────────────────────────────────────────── */

/** Значение p/q в TeX: конечная дробь — десятичной записью, иначе — дробью. */
export function drobTex(p: number, q: number): string {
  if (konechna(p, q)) return tex(zapis(p, q));
  const znak = p * q < 0 ? '-' : '';
  return `${znak}\\dfrac{${Math.abs(p)}}{${Math.abs(q)}}`;
}

/** Угловой коэффициент по клеткам: вертикальный катет треугольника под
    прямой к горизонтальному, со знаком наклона; без «/1». */
function kTex(p: number, q: number): string {
  if (q === 1) return `\\dfrac{${p}}{1} = ${p}`;
  const znak = p < 0 ? '-' : '';
  return `${znak}\\dfrac{${Math.abs(p)}}{${q}} = ${drobTex(p, q)}`;
}

/** Одинаковые по знаку значения отличаются хотя бы вдвое: соответствие читается на глаз. */
function razlichimy(v: readonly number[]): boolean {
  for (let i = 0; i < v.length; i += 1)
    for (let j = i + 1; j < v.length; j += 1) {
      const a = v[i] ?? 0;
      const b = v[j] ?? 0;
      if (a === b) return false;
      if (a * b > 0 && Math.max(Math.abs(a), Math.abs(b)) < 2 * Math.min(Math.abs(a), Math.abs(b)))
        return false;
    }
  return v.some((x) => x > 0) && v.some((x) => x < 0);
}

const proizv = (f: (x: number) => number, x: number): number => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5;

function edinstvennoe(verno: boolean[][]): string {
  const vse = sopostavleniya(verno);
  if (vse.length !== 1) throw new Error(`сопоставлений ${vse.length}, а нужно одно`);
  return vse[0] ?? '';
}

/** Ответ по классам: элемент i получил характеристику c[i]; s[j] — характеристика на месте j. */
const otvetPoKlassam = (c: readonly number[], s: readonly number[]): string =>
  c.map((k) => String(s.indexOf(k) + 1)).join('');

function hintySootv(
  bukvy: readonly string[],
  chto: string,
  pravye: readonly string[],
  otvet: string,
  sdvig: number,
  comment: string,
  numerovat = true,
): HintStep[] {
  const metka = (t: string, k: number) => (numerovat ? `${k + 1}) ${t}` : t);
  return [0, 1].map((i) => {
    const j = Number(otvet[i] ?? '1') - 1;
    return vopros(
      `Что подходит к ${chto} ${bukvy[i]}?`,
      metka(pravye[j] ?? '', j),
      pravye.map(metka),
      sdvig + i,
      comment,
    );
  });
}

/* ── P05. Прямые y = kx + b и угловые коэффициенты ─────────────── */

const K_PRYAMYH: readonly (readonly [number, number])[] = [
  [2, 3],
  [-3, 4],
  [4, 1],
  [-5, 2],
  [3, 4],
  [-1, 3],
  [-1, 1],
  [5, 2],
  [1, 2],
  [-2, 1],
  [3, 1],
  [-3, 2],
  [1, 3],
  [3, 2],
  [2, 1],
  [-4, 1],
  [-2, 3],
  [1, 1],
  [-1, 2],
  [-3, 1],
];

interface Pryamaya {
  p: number;
  q: number;
  x1: number;
  y1: number;
}

function pryamye(params: Params): Pryamaya[] {
  const ki = spisok(params, 'ki');
  const x1 = spisok(params, 'x1');
  const y1 = spisok(params, 'y1');
  return ki.map((i, n) => {
    const [p, q] = K_PRYAMYH[i] ?? [1, 1];
    return { p, q, x1: x1[n] ?? 0, y1: y1[n] ?? 0 };
  });
}

const fPryamoy = (l: Pryamaya) => (x: number) => l.y1 + (l.p / l.q) * (x - l.x1);
const OKNO_MAL = { x0: -3, x1: 3, y0: -3, y1: 3 };

export const P05_07: Prototip = {
  id: 'P05',
  gruppa: 'B',
  title: 'Прямые и угловые коэффициенты',
  tip: 'cifry',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const ki = rng.sample(
          K_PRYAMYH.map((_, i) => i),
          4,
        );
        const x1: number[] = [];
        const y1: number[] = [];
        for (const i of ki) {
          const [p, q] = K_PRYAMYH[i] ?? [1, 1];
          x1.push(rng.int(-3, 3 - q));
          y1.push(rng.int(-3 - Math.min(0, p), 3 - Math.max(0, p)));
        }
        return { ki, x1, y1, s: peremeshat(rng, 4) } as Params;
      },
      (params) => {
        const l = pryamye(params);
        /* Прямая не лежит на оси и проходит через окно заметной частью. */
        const vidno = (x: Pryamaya) => {
          const f = fPryamoy(x);
          let n = 0;
          for (let t = -3; t <= 3; t += 0.05) if (Math.abs(f(t)) <= 2.8) n += 1;
          return n * 0.05 * Math.hypot(1, x.p / x.q) >= 4;
        };
        if (!l.every(vidno)) return false;
        return razlichimy(l.map((x) => x.p / x.q));
      },
    );
  },
  text: () =>
    `На рисунках изображены графики функций вида $y = kx + b$. Установите соответствие между графиками функций и угловыми коэффициентами прямых. ${TEKST_POSLE}`,
  risunok(params) {
    const l = pryamye(params);
    const s = spisok(params, 's');
    const ris = paneli(
      l.map((x, i) => ({
        metka: `${BUKVY_RU[i]})`,
        p: { okno: OKNO_MAL, cell: 14, krivye: [{ f: fPryamoy(x) }] } satisfies Panel,
      })),
      2,
      'Четыре прямые на клетчатой плоскости',
    );
    return blokSootv(
      ris,
      spisokSootv(
        'Угловые коэффициенты',
        s.map((i, j) => `${j + 1}) $${drobTex(l[i]?.p ?? 0, l[i]?.q ?? 1)}$`),
      ),
    );
  },
  solve(params) {
    const l = pryamye(params);
    const s = spisok(params, 's');
    const otvet = otvetPoKlassam([0, 1, 2, 3], s);
    const pravye = s.map((i) => `$${drobTex(l[i]?.p ?? 0, l[i]?.q ?? 1)}$`);
    return {
      otvet,
      etapy: [
        etap(
          'Знак коэффициента',
          'Прямая идёт вверх слева направо — $k > 0$, вниз — $k < 0$. Чем круче прямая, тем больше $|k|$.',
        ),
        etap(
          'Считаем по клеткам',
          'Берём две точки прямой в узлах сетки: $k$ — изменение $y$, делённое на изменение $x$.',
          ...l.map(
            (x, i) =>
              `${BUKVY_RU[i]}) точки $(${x.x1}; ${x.y1})$ и $(${x.x1 + x.q}; ${x.y1 + x.p})$, катеты треугольника под прямой $${Math.abs(x.p)}$ и $${x.q}$: $k = ${kTex(x.p, x.q)}$ — номер ${s.indexOf(i) + 1}.`,
          ),
        ),
        etap('Записываем ответ', otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          `Какой знак у углового коэффициента прямой ${BUKVY_RU[0]})?`,
          (l[0]?.p ?? 0) > 0 ? 'положительный' : 'отрицательный',
          ['положительный', 'отрицательный', 'равен нулю'],
          (l[0]?.x1 ?? 0) + 3,
          'Если прямая идёт вниз слева направо, коэффициент отрицательный.',
        ),
        ...hintySootv(
          BUKVY_RU.map((b) => `${b})`),
          'прямой',
          pravye,
          otvet,
          (l[1]?.y1 ?? 0) + 3,
          'Выбери две точки прямой в узлах сетки и раздели изменение $y$ на изменение $x$.',
        ),
      ],
    };
  },
  proverka(params) {
    const l = pryamye(params);
    const s = spisok(params, 's');
    return edinstvennoe(
      l.map((x) => {
        const f = fPryamoy(x);
        const k = f(1) - f(0);
        return s.map((i) => Math.abs(k - (l[i]?.p ?? 0) / (l[i]?.q ?? 1)) < 1e-9);
      }),
    );
  },
};

/* ── Общее для кривых по узлам ────────────────────────────────── */

/** Значения в узлах: соседние различаются на 1–3, все в пределах ±gran — без резких зубцов. */
function progulka(rng: Rng, n: number, gran: number): number[] {
  const u = [rng.int(-gran, gran)];
  while (u.length < n) {
    const pred = u[u.length - 1] ?? 0;
    const vybor = [-3, -2, -1, 1, 2, 3].map((d) => pred + d).filter((y) => Math.abs(y) <= gran);
    u.push(rng.pick(vybor));
  }
  return u;
}

function krivaya(xs: readonly number[], ys: readonly number[], m?: Record<number, number>) {
  const uzly: Uzel[] = xs.map((x, i) => ({
    x,
    y: ys[i] ?? 0,
    ...(m?.[x] === undefined ? {} : { m: m[x] }),
  }));
  return postroit(uzly);
}

/** Числовые признаки кривой на отрезке [a; b] (выборкой). */
function priznaki(f: (x: number) => number, a: number, b: number, otkrytyy = false) {
  const n = 80;
  const t0 = otkrytyy ? a + 0.02 : a;
  const t1 = otkrytyy ? b - 0.02 : b;
  const v = Array.from({ length: n + 1 }, (_, i) => f(t0 + ((t1 - t0) * i) / n));
  const d = v.slice(1).map((x, i) => x - (v[i] ?? 0));
  return {
    vozr: d.every((x) => x > 1e-9),
    ubyv: d.every((x) => x < -1e-9),
    pol: v.every((x) => x > 1e-9),
    otr: v.every((x) => x < -1e-9),
  };
}

const PRIZNAKI = ['otr', 'pol', 'ubyv', 'vozr'] as const;

/** Номер единственного верного признака (0 — отрицательна, 1 — положительна, 2 — убывает, 3 — возрастает); −1 — не один. */
function klass(f: (x: number) => number, a: number, b: number, otkrytyy = false): number {
  const p = priznaki(f, a, b, otkrytyy);
  const vernye = PRIZNAKI.map((k, i) => (p[k] ? i : -1)).filter((i) => i >= 0);
  return vernye.length === 1 ? (vernye[0] ?? -1) : -1;
}

/* ── P06. Графики на отрезке ──────────────────────────────────── */

const X7 = [-3, -2, -1, 0, 1, 2, 3];
const OTREZKI_06: readonly (readonly [number, number])[] = [
  [-1, 1],
  [-1, 1],
  [0, 2],
  [-2, 0],
];

const tOtr = (a: number, b: number): string => `$[${a}; ${b}]$`;

function harOtrezka(i: number, a: number, b: number): string {
  const o = tOtr(a, b);
  return (
    [
      `функция принимает отрицательное значение в каждой точке отрезка ${o}`,
      `функция принимает положительное значение в каждой точке отрезка ${o}`,
      `функция убывает на отрезке ${o}`,
      `функция возрастает на отрезке ${o}`,
    ][i] ?? ''
  );
}

function krivye06(params: Params) {
  const u = spisok(params, 'u');
  return [0, 1, 2, 3].map((i) => krivaya(X7, u.slice(i * 7, i * 7 + 7)));
}

export const P06_07: Prototip = {
  id: 'P06',
  gruppa: 'B',
  title: 'Графики и характеристики на отрезке',
  tip: 'cifry',
  zadach: 30,
  generate(rng) {
    const ot = num({ o: rng.int(0, OTREZKI_06.length - 1) }, 'o');
    const [a, b] = OTREZKI_06[ot] ?? [-1, 1];
    const poKlassam: number[][] = [[], [], [], []];
    for (let t = 0; t < 4000 && poKlassam.some((x) => x.length === 0); t += 1) {
      const ys = progulka(rng, X7.length, 2);
      if (ys.slice(1).some((y, i) => y === ys[i])) continue;
      const c = klass(krivaya(X7, ys).y, a, b);
      if (c >= 0 && poKlassam[c]?.length === 0) poKlassam[c] = ys;
    }
    if (poKlassam.some((x) => x.length === 0)) throw new Error('кривые не подобрались');
    const c = peremeshat(rng, 4);
    return { o: ot, u: c.flatMap((k) => poKlassam[k] ?? []), c, s: peremeshat(rng, 4) };
  },
  text(params) {
    const [a, b] = OTREZKI_06[num(params, 'o')] ?? [-1, 1];
    return `Установите соответствие между графиками функций и характеристиками этих функций на отрезке ${tOtr(a, b)}. ${TEKST_POSLE}`;
  },
  risunok(params) {
    const [a, b] = OTREZKI_06[num(params, 'o')] ?? [-1, 1];
    const s = spisok(params, 's');
    const ris = paneli(
      krivye06(params).map((k, i) => ({
        metka: `${BUKVY_RU[i]})`,
        p: { okno: OKNO_MAL, cell: 14, krivye: [{ f: k.y }] } satisfies Panel,
      })),
      2,
      'Четыре графика функций на клетчатой плоскости',
    );
    return blokSootv(
      ris,
      spisokSootv(
        'Характеристики',
        s.map((k, j) => `${j + 1}) ${harOtrezka(k, a, b)}`),
      ),
    );
  },
  solve(params) {
    const [a, b] = OTREZKI_06[num(params, 'o')] ?? [-1, 1];
    const c = spisok(params, 'c');
    const s = spisok(params, 's');
    const otvet = otvetPoKlassam(c, s);
    const pravye = s.map((k) => harOtrezka(k, a, b));
    const pochemu = [
      `весь кусок графика над отрезком ${tOtr(a, b)} лежит ниже оси $Ox$, но то поднимается, то опускается`,
      `весь кусок графика над отрезком ${tOtr(a, b)} лежит выше оси $Ox$, но то поднимается, то опускается`,
      `на отрезке ${tOtr(a, b)} график идёт вниз и пересекает ось $Ox$`,
      `на отрезке ${tOtr(a, b)} график идёт вверх и пересекает ось $Ox$`,
    ];
    return {
      otvet,
      etapy: [
        etap(
          'Смотрим только на отрезок',
          `Отмечаем на оси $Ox$ точки $${a}$ и $${b}$ и смотрим на кусок графика между ними. «Возрастает» — идёт вверх слева направо, «положительна» — лежит выше оси $Ox$.`,
        ),
        etap(
          'Сопоставляем',
          ...c.map((k, i) => `${BUKVY_RU[i]}) ${pochemu[k] ?? ''} — номер ${s.indexOf(k) + 1}.`),
          otvetStroka(otvet),
        ),
      ],
      hints: hintySootv(
        BUKVY_RU.map((x) => `${x})`),
        'графику',
        pravye,
        otvet,
        c[0] ?? 0,
        `Смотри только на кусок графика между $x = ${a}$ и $x = ${b}$.`,
      ),
    };
  },
  proverka(params) {
    const [a, b] = OTREZKI_06[num(params, 'o')] ?? [-1, 1];
    const s = spisok(params, 's');
    return edinstvennoe(
      krivye06(params).map((k) => {
        const p = priznaki(k.y, a, b);
        return s.map((j) => p[PRIZNAKI[j] ?? 'otr']);
      }),
    );
  },
};

/* ── P07. Формулы функций на отрезке ──────────────────────────── */

const OTREZKI_07: readonly (readonly [number, number])[] = [
  [2, 7],
  [1, 5],
  [0, 6],
  [-1, 3],
  [-3, 2],
  [0, 4],
  [1, 6],
  [-2, 4],
];

/** a·x² + b·x + c в TeX. */
function mnogochlen(a: number, b: number, c: number): string {
  const chleny: string[] = [];
  const dobavit = (k: number, x: string) => {
    if (k === 0) return;
    const abs = Math.abs(k);
    const telo = x === '' ? String(abs) : `${abs === 1 ? '' : abs}${x}`;
    chleny.push(chleny.length === 0 ? (k < 0 ? `-${telo}` : telo) : `${k < 0 ? '-' : '+'} ${telo}`);
  };
  dobavit(a, 'x^2');
  dobavit(b, 'x');
  dobavit(c, '');
  return chleny.length === 0 ? '0' : chleny.join(' ');
}

/** Функция 07: [a, b, c] — коэффициенты, обратный порядок для линейной «15 − 7x». */
interface Fn07 {
  a: number;
  b: number;
  c: number;
  obratno: boolean;
}

function fn07(params: Params): Fn07[] {
  const f = spisok(params, 'f');
  return [0, 1, 2, 3].map((i) => ({
    a: f[i * 4] ?? 0,
    b: f[i * 4 + 1] ?? 0,
    c: f[i * 4 + 2] ?? 0,
    obratno: f[i * 4 + 3] === 1,
  }));
}

const znachenie07 = (g: Fn07) => (x: number) => g.a * x * x + g.b * x + g.c;
const formula07 = (g: Fn07): string =>
  g.a === 0 && g.obratno
    ? `y = ${g.c} - ${Math.abs(g.b) === 1 ? '' : Math.abs(g.b)}x`
    : `y = ${mnogochlen(g.a, g.b, g.c)}`;

function sozdat07(rng: Rng, klassF: number, a: number, b: number): number[] {
  if (klassF >= 2) {
    /* Линейная: пересекает ось внутри отрезка. */
    const k = rng.int(1, 7) * (klassF === 3 ? 1 : -1);
    const lo = Math.min(-k * b, -k * a);
    const hi = Math.max(-k * b, -k * a);
    if (hi - lo < 2) return [];
    const sv = rng.int(lo + 1, hi - 1);
    const obratno = k < 0 && sv > 0 && rng.next() < 0.6 ? 1 : 0;
    return [0, k, sv, obratno];
  }
  /* Квадратичная: вершина внутри отрезка, весь кусок по одну сторону от оси. */
  const vetvi = rng.pick([1, 2, -1, -2]);
  const h = rng.int(a + 1, b - 1);
  const v = rng.int(1, 4) * (klassF === 1 ? 1 : -1);
  if (Math.sign(vetvi) !== Math.sign(v)) return [];
  return [vetvi, -2 * vetvi * h, vetvi * h * h + v, 0];
}

export const P07_07: Prototip = {
  id: 'P07',
  gruppa: 'B',
  title: 'Формулы функций и характеристики на отрезке',
  tip: 'cifry',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const o = rng.int(0, OTREZKI_07.length - 1);
        const [a, b] = OTREZKI_07[o] ?? [0, 4];
        const c = peremeshat(rng, 4);
        const f = c.flatMap((k) => sozdat07(rng, k, a, b));
        return { o, f, c, s: peremeshat(rng, 4) } as Params;
      },
      (params) => {
        if (spisok(params, 'f').length !== 16) return false;
        const [a, b] = OTREZKI_07[num(params, 'o')] ?? [0, 4];
        const c = spisok(params, 'c');
        return fn07(params).every((g, i) => klass(znachenie07(g), a, b) === c[i]);
      },
    );
  },
  text(params) {
    const [a, b] = OTREZKI_07[num(params, 'o')] ?? [0, 4];
    return `Установите соответствие между функциями и характеристиками этих функций на отрезке ${tOtr(a, b)}. ${TEKST_POSLE}`;
  },
  risunok(params) {
    const [a, b] = OTREZKI_07[num(params, 'o')] ?? [0, 4];
    const s = spisok(params, 's');
    return tablicaSootv(
      ['Функции', 'Характеристики'],
      fn07(params).map((g, i) => `${BUKVY_RU[i]}) $${formula07(g)}$`),
      s.map((k, j) => `${j + 1}) ${harOtrezka(k, a, b)}`),
    );
  },
  solve(params) {
    const [a, b] = OTREZKI_07[num(params, 'o')] ?? [0, 4];
    const c = spisok(params, 'c');
    const s = spisok(params, 's');
    const otvet = otvetPoKlassam(c, s);
    const pravye = s.map((k) => harOtrezka(k, a, b));
    const stroki = fn07(params).map((g, i) => {
      const f = znachenie07(g);
      const nomer = s.indexOf(c[i] ?? 0) + 1;
      if (g.a === 0) {
        return `${BUKVY_RU[i]}) $${formula07(g)}$ — линейная, $k = ${g.b}$: функция ${g.b > 0 ? 'возрастает' : 'убывает'}; $y(${a}) = ${f(a)}$, $y(${b}) = ${f(b)}$ — знаки разные. Номер ${nomer}.`;
      }
      const h = -g.b / (2 * g.a);
      return `${BUKVY_RU[i]}) $${formula07(g)}$ — парабола, вершина при $x = ${h}$ внутри отрезка, значение в ней $${f(h)}$, ветви ${g.a > 0 ? 'вверх' : 'вниз'}: на всём отрезке $y ${g.a > 0 ? '>' : '<'} 0$, но функция не монотонна. Номер ${nomer}.`;
    });
    return {
      otvet,
      etapy: [
        etap(
          'Прямые',
          'У функции $y = kx + b$ знак $k$ говорит, возрастает она или убывает. Значения на концах отрезка показывают, меняет ли она знак.',
        ),
        etap(
          'Параболы',
          'Вершина параболы $y = ax^2 + bx + c$ — при $x = -\\dfrac{b}{2a}$. Если вершина внутри отрезка, функция там не монотонна; знак всего куска определяет значение в вершине и направление ветвей.',
        ),
        etap('Сопоставляем', ...stroki, otvetStroka(otvet)),
      ],
      hints: hintySootv(
        BUKVY_RU.map((x) => `${x})`),
        'функции',
        pravye,
        otvet,
        c[1] ?? 0,
        'Посчитай значения функции на концах отрезка и, для параболы, в вершине.',
      ),
    };
  },
  proverka(params) {
    const [a, b] = OTREZKI_07[num(params, 'o')] ?? [0, 4];
    const s = spisok(params, 's');
    return edinstvennoe(
      fn07(params).map((g) => {
        const p = priznaki(znachenie07(g), a, b);
        return s.map((j) => p[PRIZNAKI[j] ?? 'otr']);
      }),
    );
  },
};

/* ── P08. Интервалы (a; b) … (d; e) на графике ────────────────── */

const X15 = Array.from({ length: 15 }, (_, i) => i - 1);
const BUKVY_INT = ['a', 'b', 'c', 'd', 'e'] as const;

function harIntervala(i: number): string {
  return (
    [
      'значение функции отрицательно в каждой точке интервала',
      'значение функции положительно в каждой точке интервала',
      'функция убывает на интервале',
      'функция возрастает на интервале',
    ][i] ?? ''
  );
}

/**
 * Допустимые соседства интервалов: общий конец (a; b) и (b; c) — одно
 * значение. Возрастающему (убывающему) нужен переход через ноль, так что,
 * например, «положительна» не может идти прямо перед «возрастает».
 * Индексы — как в PRIZNAKI: 0 отр, 1 пол, 2 убыв, 3 возр.
 */
const STYK_08: readonly (readonly number[])[] = [
  [1, 3],
  [0, 2],
  [0, 3],
  [1, 2],
];

/** Узлы графика под заданный порядок классов интервалов; null — не вышло. */
function stroit08(rng: Rng, c: readonly number[]): Params | null {
  /* Значения на концах интервалов. */
  const v: number[] = [];
  for (let i = 0; i <= 4; i += 1) {
    const sleva = c[i - 1];
    const sprava = c[i];
    const ok = (x: number) => {
      if (sleva === 0 && x > 0) return false;
      if (sleva === 1 && x < 0) return false;
      if (sleva === 2 && x >= 0) return false;
      if (sleva === 3 && x <= 0) return false;
      if (sprava === 0 && x > 0) return false;
      if (sprava === 1 && x < 0) return false;
      if (sprava === 2 && x <= 0) return false;
      if (sprava === 3 && x >= 0) return false;
      if ((sleva === 1 || sprava === 1) && x > 2) return false;
      if ((sleva === 0 || sprava === 0) && x < -2) return false;
      return true;
    };
    const vse = [-3, -2, -1, 0, 1, 2, 3].filter(ok);
    if (vse.length === 0) return null;
    v.push(rng.pick(vse));
  }
  /* Внутренние узлы интервалов. */
  const kuski: number[][] = [];
  for (let i = 0; i < 4; i += 1) {
    const a = v[i] ?? 0;
    const b = v[i + 1] ?? 0;
    const k = c[i] ?? 0;
    if (k === 1) kuski.push([a, rng.int(Math.max(a, b) + 1, 3)]);
    else if (k === 0) kuski.push([a, rng.int(-3, Math.min(a, b) - 1)]);
    else {
      const L = Math.abs(b - a) >= 3 && rng.next() < 0.5 ? 3 : 2;
      if (Math.abs(b - a) < L) return null;
      const shag = (b - a) / L;
      const kusok = [a];
      for (let j = 1; j < L; j += 1) kusok.push(Math.round(a + shag * j));
      if (kusok.slice(1).some((y, j) => y === kusok[j]) || kusok[kusok.length - 1] === b)
        return null;
      kuski.push(kusok);
    }
  }
  const seredina = [...kuski.flat(), v[4] ?? 0];
  const dlina = seredina.length - 1;
  const t0 = rng.int(2, 13 - dlina);
  const t: number[] = [t0];
  for (const kusok of kuski) t.push((t[t.length - 1] ?? 0) + kusok.length);
  /* Узлы до a и после e — случайные, соседние не равны. */
  const u: number[] = [];
  for (let x = -1; x < t0; x += 1) u.push(0);
  u.push(...seredina);
  while (u.length < X15.length) u.push(0);
  for (let i = t0; i >= 0; i -= 1) {
    const sosed = u[i + 1] ?? 0;
    const vybor = [-3, -2, -1, 1, 2, 3].map((d) => sosed + d).filter((y) => y >= -3 && y <= 3);
    u[i] = rng.pick(vybor);
  }
  for (let i = t0 + 2 + dlina; i < X15.length; i += 1) {
    const sosed = u[i - 1] ?? 0;
    const vybor = [-3, -2, -1, 1, 2, 3].map((d) => sosed + d).filter((y) => y >= -3 && y <= 3);
    u[i] = rng.pick(vybor);
  }
  const f = krivaya(X15, u).y;
  const proveren = [0, 1, 2, 3].map((i) => klass(f, t[i] ?? 0, t[i + 1] ?? 0, true));
  if (proveren.some((k, i) => k !== c[i])) return null;
  return { u, t, c: [...c], s: peremeshat(rng, 4) };
}

export const P08_07: Prototip = {
  id: 'P08',
  gruppa: 'B',
  title: 'Интервалы на графике функции',
  tip: 'cifry',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const c = rng.sample([0, 1, 2, 3], 4);
        if (c.slice(1).some((k, i) => !STYK_08[c[i] ?? 0]?.includes(k))) return null;
        return stroit08(rng, c);
      },
      (p) => p !== null,
    ) as Params;
  },
  text: () =>
    `На рисунке изображён график функции $y = f(x)$. Числа $a$, $b$, $c$, $d$ и $e$ задают на оси $Ox$ интервалы. Пользуясь графиком, поставьте в соответствие каждому интервалу характеристику функции. ${TEKST_POSLE}`,
  risunok(params) {
    const k = krivaya(X15, spisok(params, 'u'));
    const t = spisok(params, 't');
    const s = spisok(params, 's');
    const ris = grafik(
      {
        okno: { x0: -2, x1: 14, y0: -4, y1: 4 },
        cell: 17,
        krivye: [{ f: k.y, ot: -1, do: 13 }],
        metki: t.map((x, i) => ({ x, t: BUKVY_INT[i] ?? '', verh: k.y(x) < 0 })),
      },
      'График функции и пять отмеченных точек на оси абсцисс',
    );
    return blokSootv(
      ris,
      tablicaSootv(
        ['Интервалы', 'Характеристики'],
        [0, 1, 2, 3].map((i) => `${BUKVY_RU[i]}) $(${BUKVY_INT[i]}; ${BUKVY_INT[i + 1]})$`),
        s.map((k2, j) => `${j + 1}) ${harIntervala(k2)}`),
      ),
    );
  },
  solve(params) {
    const c = spisok(params, 'c');
    const s = spisok(params, 's');
    const otvet = otvetPoKlassam(c, s);
    const pravye = s.map(harIntervala);
    const pochemu = [
      'график целиком ниже оси $Ox$, но не монотонен',
      'график целиком выше оси $Ox$, но не монотонен',
      'график идёт вниз и пересекает ось $Ox$',
      'график идёт вверх и пересекает ось $Ox$',
    ];
    return {
      otvet,
      etapy: [
        etap(
          'Смотрим на каждый интервал',
          'На каждом интервале верна ровно одна характеристика: где график и над осью, и монотонен, подошли бы две — таких интервалов в задаче нет.',
          ...c.map(
            (k, i) =>
              `${BUKVY_RU[i]}) $(${BUKVY_INT[i]}; ${BUKVY_INT[i + 1]})$: ${pochemu[k] ?? ''} — номер ${s.indexOf(k) + 1}.`,
          ),
        ),
        etap('Записываем ответ', otvetStroka(otvet)),
      ],
      hints: hintySootv(
        [0, 1, 2, 3].map((i) => `$(${BUKVY_INT[i]}; ${BUKVY_INT[i + 1]})$`),
        'интервалу',
        pravye,
        otvet,
        (spisok(params, 'u')[0] ?? 0) + 3,
        'Посмотри, где лежит кусок графика относительно оси $Ox$ и куда он идёт.',
      ),
    };
  },
  proverka(params) {
    const k = krivaya(X15, spisok(params, 'u'));
    const t = spisok(params, 't');
    const s = spisok(params, 's');
    return edinstvennoe(
      [0, 1, 2, 3].map((i) => {
        const p = priznaki(k.y, t[i] ?? 0, t[i + 1] ?? 0, true);
        return s.map((j) => p[PRIZNAKI[j] ?? 'otr']);
      }),
    );
  },
};

/* ── P09. Знаки функции и производной в точках ─────────────────── */

const X13 = Array.from({ length: 13 }, (_, i) => i - 6);

const ZNAK_SLOVO = { 1: 'положительно', [-1]: 'отрицательно', 0: 'равно $0$' } as Record<
  number,
  string
>;

function harTochki(sf: number, sd: number): string {
  const a = `значение функции в точке ${ZNAK_SLOVO[sf] ?? ''}`;
  const b = `значение производной функции в точке ${ZNAK_SLOVO[sd] ?? ''}`;
  return sf === sd ? `${a} и ${b}` : `${a}, а ${b}`;
}

/** Классы узлов: [знак f, знак f′] по узловым значениям (между узлами кривая монотонна). */
function klassUzla(u: readonly number[], i: number): [number, number] | null {
  const y = u[i] ?? 0;
  const d0 = y - (u[i - 1] ?? 0);
  const d1 = (u[i + 1] ?? 0) - y;
  if (d0 === 0 || d1 === 0) return null;
  const sd = d0 * d1 < 0 ? 0 : Math.sign(d0);
  const sf = Math.sign(y);
  return sf === 0 && sd === 0 ? null : [sf, sd];
}

export const P09_07: Prototip = {
  id: 'P09',
  gruppa: 'C',
  title: 'Знаки функции и производной в точках',
  tip: 'cifry',
  zadach: 36,
  generate(rng) {
    return podobrat(
      () => {
        const r = rng.int(0, 1);
        const u = progulka(rng, X13.length, 4);
        if (u.slice(1).some((y, i) => y === u[i])) return null;
        const kandidaty = X13.map((x, i) => ({
          x,
          i,
          k: i > 0 && i < 12 && x !== 0 && x !== 1 ? klassUzla(u, i) : null,
        })).filter((q) => q.k !== null && (r === 1 || (q.k[0] !== 0 && q.k[1] !== 0)));
        for (let t = 0; t < 40; t += 1) {
          const v = rng.sample(kandidaty, 4).sort((a, b) => a.x - b.x);
          if (v.slice(1).some((q, i) => q.x - (v[i]?.x ?? 0) < 2)) continue;
          const kl = v.map((q) => `${q.k?.[0]}${q.k?.[1]}`);
          if (new Set(kl).size !== 4) continue;
          const nuli = v.filter((q) => q.k?.[0] === 0 || q.k?.[1] === 0).length;
          if (r === 1 && nuli < 2) continue;
          return {
            r,
            u,
            xs: v.map((q) => q.x),
            sf: v.map((q) => q.k?.[0] ?? 0),
            sd: v.map((q) => q.k?.[1] ?? 0),
            s: peremeshat(rng, 4),
          } as Params;
        }
        return null;
      },
      (p) => p !== null,
    ) as Params;
  },
  text: () =>
    `На рисунке изображён график функции $y = f(x)$ и отмечены точки $A$, $B$, $C$ и $D$ на оси $Ox$. Пользуясь графиком, поставьте в соответствие каждой точке характеристики функции и её производной. ${TEKST_POSLE}`,
  risunok(params) {
    const u = spisok(params, 'u');
    const k = krivaya(X13, u);
    const xs = spisok(params, 'xs');
    const sf = spisok(params, 'sf');
    const sd = spisok(params, 'sd');
    const s = spisok(params, 's');
    const ris = grafik(
      {
        okno: { x0: -7, x1: 7, y0: -5, y1: 5 },
        cell: 17,
        krivye: [{ f: k.y, ot: -6, do: 6 }],
        metki: xs.map((x, i) => ({ x, t: BUKVY_LAT[i] ?? '', doY: k.y(x), verh: k.y(x) < 0 })),
        podpis: { x: -6.2, y: 4.3, t: 'y = f(x)' },
      },
      'График функции и четыре отмеченные точки на оси абсцисс',
    );
    return blokSootv(
      ris,
      tablicaSootv(
        ['Точки', 'Характеристики'],
        BUKVY_LAT.map((b) => `$${b}$`),
        s.map((i, j) => `${j + 1}) ${harTochki(sf[i] ?? 0, sd[i] ?? 0)}`),
      ),
    );
  },
  solve(params) {
    const sf = spisok(params, 'sf');
    const sd = spisok(params, 'sd');
    const s = spisok(params, 's');
    const otvet = otvetPoKlassam([0, 1, 2, 3], s);
    const pravye = s.map((i) => harTochki(sf[i] ?? 0, sd[i] ?? 0));
    const fSlovo = (z: number) =>
      z > 0
        ? 'график выше оси $Ox$: $f > 0$'
        : z < 0
          ? 'график ниже оси $Ox$: $f < 0$'
          : 'график пересекает ось $Ox$: $f = 0$';
    const dSlovo = (z: number) =>
      z > 0
        ? "функция возрастает: $f' > 0$"
        : z < 0
          ? "функция убывает: $f' < 0$"
          : "вершина графика (экстремум): $f' = 0$";
    return {
      otvet,
      etapy: [
        etap(
          'Правила',
          'Знак значения функции — где график: выше оси $Ox$ — плюс, ниже — минус, на оси — ноль.',
          'Знак производной — куда идёт график: вверх — плюс, вниз — минус, в вершине горки или ямки — ноль.',
        ),
        etap(
          'Читаем точки',
          ...BUKVY_LAT.map(
            (b, i) =>
              `$${b}$: ${fSlovo(sf[i] ?? 0)}; ${dSlovo(sd[i] ?? 0)} — номер ${s.indexOf(i) + 1}.`,
          ),
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Каков знак производной в точке $A$?',
          ZNAK_SLOVO[sd[0] ?? 0] ?? '',
          [ZNAK_SLOVO[1] ?? '', ZNAK_SLOVO[-1] ?? '', ZNAK_SLOVO[0] ?? ''],
          (sf[0] ?? 0) + 2,
          'Производная положительна, где функция возрастает, и равна нулю в вершинах горок и ямок.',
        ),
        ...hintySootv(
          BUKVY_LAT.map((b) => `$${b}$`),
          'точке',
          pravye,
          otvet,
          (sd[1] ?? 0) + 2,
          'Определи по отдельности знак функции и знак производной.',
        ),
      ],
    };
  },
  proverka(params) {
    const k = krivaya(X13, spisok(params, 'u'));
    const xs = spisok(params, 'xs');
    const sf = spisok(params, 'sf');
    const sd = spisok(params, 'sd');
    const s = spisok(params, 's');
    const znak = (v: number, eps: number) => (Math.abs(v) < eps ? 0 : Math.sign(v));
    return edinstvennoe(
      xs.map((x) => {
        const zf = znak(k.y(x), 1e-9);
        const zd = znak(proizv(k.y, x), 1e-3);
        return s.map((i) => sf[i] === zf && sd[i] === zd);
      }),
    );
  },
};

/* ── P10. Касательные в точках A, B, C, D ─────────────────────── */

const ZNACH_10: readonly (readonly [number, number])[] = [
  [-29, 20],
  [8, 5],
  [-3, 10],
  [7, 10],
  [2, 3],
  [-1, 2],
  [31, 20],
  [-3, 2],
  [3, 10],
  [-7, 10],
  [2, 1],
  [-2, 1],
  [1, 4],
  [-1, 5],
  [6, 5],
  [-6, 5],
  [2, 5],
  [1, 2],
  [-1, 3],
  [4, 3],
  [-9, 5],
  [9, 5],
  [-1, 4],
  [-4, 3],
];

/** Абсциссы точек: между соседними — не меньше трёх клеток. */
const TOCHKI_10: readonly (readonly number[])[] = [
  [-5, -2, 1, 4],
  [-5, -2, 1, 5],
  [-5, -2, 2, 5],
  [-5, -1, 2, 5],
  [-4, -1, 2, 5],
  [-4, -1, 3, 6],
  [-6, -3, 0, 3],
  [-6, -3, 1, 4],
];

function krivaya10(params: Params) {
  const xs = spisok(params, 'xs');
  const vi = spisok(params, 'vi');
  const ys = spisok(params, 'ys');
  const v = vi.map((i) => (ZNACH_10[i]?.[0] ?? 0) / (ZNACH_10[i]?.[1] ?? 1));
  const x0 = (xs[0] ?? 0) - 1.5;
  const x9 = (xs[3] ?? 0) + 1.5;
  const uzly: Uzel[] = [
    { x: x0, y: (ys[0] ?? 0) - 1.5 * (v[0] ?? 0), m: v[0] ?? 0 },
    ...xs.map((x, i) => ({ x, y: ys[i] ?? 0, m: v[i] ?? 0 })),
    { x: x9, y: (ys[3] ?? 0) + 1.5 * (v[3] ?? 0), m: v[3] ?? 0 },
  ];
  return { s: postroit(uzly), v, xs, ys, ot: x0, do: x9 };
}

export const P10_07: Prototip = {
  id: 'P10',
  gruppa: 'C',
  title: 'Касательные в точках и значения производной',
  tip: 'cifry',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const vi = rng.sample(
          ZNACH_10.map((_, i) => i),
          4,
        );
        const xs = [...rng.pick(TOCHKI_10)];
        const ys = xs.map(() => rng.int(-3, 3));
        if (ys.slice(1).some((y, i) => y === ys[i])) return null;
        return { vi, xs, ys, s: peremeshat(rng, 4) } as Params;
      },
      (params) => {
        if (params === null) return false;
        const k = krivaya10(params);
        if (!razlichimy(k.v)) return false;
        const vyb = Array.from({ length: 121 }, (_, i) => k.s.y(k.ot + ((k.do - k.ot) * i) / 120));
        /* Кривая в окне высотой 10 клеток, касательная — не дальше от точки, чем график. */
        return Math.max(...vyb) < 4.5 && Math.min(...vyb) > -4.5;
      },
    ) as Params;
  },
  text: () =>
    `На рисунке изображены график функции и касательные, проведённые к нему в точках с абсциссами $A$, $B$, $C$ и $D$. В правом столбце указаны значения производной функции в точках $A$, $B$, $C$ и $D$. Пользуясь графиком, поставьте в соответствие каждой точке значение производной функции в ней. В таблице для каждой точки укажите номер соответствующего значения производной.`,
  risunok(params) {
    const k = krivaya10(params);
    const s = spisok(params, 's');
    const vi = spisok(params, 'vi');
    const ris = grafik(
      {
        okno: { x0: -7, x1: 7, y0: -5, y1: 5 },
        cell: 17,
        edinicy: false,
        krivye: [{ f: k.s.y, ot: k.ot, do: k.do }],
        kasatelnye: k.xs.map((x, i) => ({ x, y: k.ys[i] ?? 0, k: k.v[i] ?? 0 })),
        metki: k.xs.map((x, i) => ({
          x,
          t: BUKVY_LAT[i] ?? '',
          doY: k.ys[i] ?? 0,
          verh: (k.ys[i] ?? 0) < 0,
        })),
      },
      'График функции и касательные к нему в четырёх точках',
    );
    return blokSootv(
      ris,
      tablicaSootv(
        ['Точки', 'Значения производной'],
        BUKVY_LAT.map((b) => `$${b}$`),
        s.map(
          (i, j) =>
            `${j + 1}) $${drobTex(ZNACH_10[vi[i] ?? 0]?.[0] ?? 0, ZNACH_10[vi[i] ?? 0]?.[1] ?? 1)}$`,
        ),
      ),
    );
  },
  solve(params) {
    const k = krivaya10(params);
    const s = spisok(params, 's');
    const vi = spisok(params, 'vi');
    const otvet = otvetPoKlassam([0, 1, 2, 3], s);
    const zn = (i: number) =>
      drobTex(ZNACH_10[vi[i] ?? 0]?.[0] ?? 0, ZNACH_10[vi[i] ?? 0]?.[1] ?? 1);
    const pravye = s.map((i) => `$${zn(i)}$`);
    const pol = [0, 1, 2, 3]
      .filter((i) => (k.v[i] ?? 0) > 0)
      .sort((a, b) => (k.v[a] ?? 0) - (k.v[b] ?? 0));
    const otr = [0, 1, 2, 3]
      .filter((i) => (k.v[i] ?? 0) < 0)
      .sort((a, b) => (k.v[b] ?? 0) - (k.v[a] ?? 0));
    return {
      otvet,
      etapy: [
        etap(
          'Производная — наклон касательной',
          'Значение производной в точке равно угловому коэффициенту касательной: касательная идёт вверх — производная положительна, вниз — отрицательна; чем круче, тем больше модуль.',
        ),
        etap(
          'Делим по знаку и крутизне',
          `Касательные вверх: ${pol.map((i) => `$${BUKVY_LAT[i]}$`).join(', ') || 'нет'}; вниз: ${otr.map((i) => `$${BUKVY_LAT[i]}$`).join(', ') || 'нет'}.`,
          'Внутри каждой группы более крутой касательной — значение с большим модулем.',
          ...BUKVY_LAT.map((b, i) => `$${b}$: $${zn(i)}$ — номер ${s.indexOf(i) + 1}.`),
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'В какой точке касательная идёт вниз круче всего?',
          `$${BUKVY_LAT[otr[otr.length - 1] ?? 0]}$`,
          BUKVY_LAT.map((b) => `$${b}$`),
          (k.xs[0] ?? 0) + 6,
          'Круче всего — касательная с наибольшим наклоном по модулю.',
        ),
        ...hintySootv(
          BUKVY_LAT.map((b) => `$${b}$`),
          'точке',
          pravye,
          otvet,
          (k.xs[1] ?? 0) + 6,
          'Сначала знак (вверх или вниз), потом крутизна.',
        ),
      ],
    };
  },
  proverka(params) {
    const k = krivaya10(params);
    const s = spisok(params, 's');
    const vi = spisok(params, 'vi');
    return edinstvennoe(
      k.xs.map((x) => {
        const d = proizv(k.s.y, x);
        return s.map(
          (i) =>
            Math.abs(d - (ZNACH_10[vi[i] ?? 0]?.[0] ?? 0) / (ZNACH_10[vi[i] ?? 0]?.[1] ?? 1)) <
            1e-4,
        );
      }),
    );
  },
};

/* ── P11. Четыре графика с касательными в x₀ ───────────────────── */

const ZNACH_11: readonly (readonly [number, number])[] = [
  [1, 3],
  [-1, 3],
  [2, 3],
  [-2, 3],
  [1, 2],
  [-1, 2],
  [3, 2],
  [-3, 2],
  [1, 4],
  [-1, 4],
  [3, 4],
  [-3, 4],
  [5, 4],
  [-5, 4],
  [2, 1],
  [-2, 1],
  [3, 1],
  [-3, 1],
  [4, 3],
  [-4, 3],
  [1, 1],
  [-1, 1],
];

const OKNO_11 = { x0: -3, x1: 4, y0: -3, y1: 4 };

interface Kas11 {
  p: number;
  q: number;
  x0: number;
  y0: number;
  /** Вторая точка касательной в узле сетки внутри окна. */
  x2: number;
  y2: number;
  f: (x: number) => number;
}

const vOkne11 = (x: number, y: number) =>
  x >= OKNO_11.x0 && x <= OKNO_11.x1 && y >= OKNO_11.y0 && y <= OKNO_11.y1;

function kasatelnye11(params: Params): Kas11[] {
  const vi = spisok(params, 'vi');
  const x0 = spisok(params, 'x0');
  const y0 = spisok(params, 'y0');
  const kr = spisok(params, 'kr');
  return vi.map((i, n) => {
    const [p, q] = ZNACH_11[i] ?? [1, 1];
    const k = p / q;
    const xa = x0[n] ?? 0;
    const ya = y0[n] ?? 0;
    /* Многочлен с касанием в x₀: y₀ + k·t + c·t² + d·t³, t = x − x₀. */
    const c = (kr[n * 2] ?? 3) / 10;
    const d = (kr[n * 2 + 1] ?? 0) / 40;
    const f = (x: number) => ya + k * (x - xa) + c * (x - xa) ** 2 + d * (x - xa) ** 3;
    const plyus = vOkne11(xa + q, ya + p);
    return { p, q, x0: xa, y0: ya, x2: plyus ? xa + q : xa - q, y2: plyus ? ya + p : ya - p, f };
  });
}

export const P11_07: Prototip = {
  id: 'P11',
  gruppa: 'C',
  title: 'Графики с касательными и значения производной',
  tip: 'cifry',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const vi = rng.sample(
          ZNACH_11.map((_, i) => i),
          4,
        );
        const x0: number[] = [];
        const y0: number[] = [];
        const kr: number[] = [];
        for (const i of vi) {
          const [p, q] = ZNACH_11[i] ?? [1, 1];
          const xa = rng.int(-2, 2);
          const ya = rng.int(-1, 2);
          /* Вторая точка касательной в узле сетки — внутри окна. */
          if (!vOkne11(xa + q, ya + p) && !vOkne11(xa - q, ya - p)) return null;
          x0.push(xa);
          y0.push(ya);
          kr.push(rng.pick([1, -1]) * rng.int(3, 7), rng.int(-3, 3));
        }
        return { vi, x0, y0, kr, s: peremeshat(rng, 4) } as Params;
      },
      (params) => {
        if (params === null) return false;
        const vi = spisok(params, 'vi');
        return razlichimy(vi.map((i) => (ZNACH_11[i]?.[0] ?? 0) / (ZNACH_11[i]?.[1] ?? 1)));
      },
    ) as Params;
  },
  text: () =>
    `На рисунках изображены графики функций и касательные, проведённые к ним в точках с абсциссой $x_0$. Установите соответствие между графиками функций и значениями производной этих функций в точке $x_0$. ${TEKST_POSLE}`,
  risunok(params) {
    const l = kasatelnye11(params);
    const s = spisok(params, 's');
    const ris = paneli(
      l.map((x, i) => ({
        metka: `${BUKVY_RU[i]})`,
        p: {
          okno: OKNO_11,
          cell: 13,
          krivye: [{ f: x.f }],
          kasatelnye: [{ x: x.x0, y: x.y0, k: x.p / x.q, dl: 3 }],
          metki: [{ x: x.x0, t: 'x₀', doY: x.y0, verh: x.y0 < 0 }],
        } satisfies Panel,
      })),
      2,
      'Четыре графика функций с касательными в точке x0',
    );
    return blokSootv(
      ris,
      spisokSootv(
        'Значения производной',
        s.map((i, j) => `${j + 1}) $${drobTex(l[i]?.p ?? 0, l[i]?.q ?? 1)}$`),
      ),
    );
  },
  solve(params) {
    const l = kasatelnye11(params);
    const s = spisok(params, 's');
    const otvet = otvetPoKlassam([0, 1, 2, 3], s);
    const pravye = s.map((i) => `$${drobTex(l[i]?.p ?? 0, l[i]?.q ?? 1)}$`);
    return {
      otvet,
      etapy: [
        etap(
          'Производная — угловой коэффициент касательной',
          "$f'(x_0) = k$: берём две точки касательной в узлах сетки и делим изменение $y$ на изменение $x$.",
        ),
        etap(
          'Считаем',
          ...l.map(
            (x, i) =>
              `${BUKVY_RU[i]}) касательная проходит через $(${x.x0}; ${x.y0})$ и $(${x.x2}; ${x.y2})$, катеты треугольника под ней $${Math.abs(x.p)}$ и $${x.q}$: $k = ${kTex(x.p, x.q)}$ — номер ${s.indexOf(i) + 1}.`,
          ),
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          `Какой знак у производной в точке $x_0$ на графике ${BUKVY_RU[0]})?`,
          (l[0]?.p ?? 0) > 0 ? 'положительный' : 'отрицательный',
          ['положительный', 'отрицательный', 'ноль'],
          (l[0]?.x0 ?? 0) + 3,
          'Знак производной — направление касательной: вверх или вниз слева направо.',
        ),
        ...hintySootv(
          BUKVY_RU.map((b) => `${b})`),
          'графику',
          pravye,
          otvet,
          (l[1]?.y0 ?? 0) + 3,
          'Найди на касательной две точки в узлах сетки.',
        ),
      ],
    };
  },
  proverka(params) {
    const l = kasatelnye11(params);
    const s = spisok(params, 's');
    return edinstvennoe(
      l.map((x) => {
        const d = proizv(x.f, x.x0);
        return s.map((i) => Math.abs(d - (l[i]?.p ?? 0) / (l[i]?.q ?? 1)) < 1e-4);
      }),
    );
  },
};

/* ── P12. Графики функций и графики производных ───────────────── */

/** Функция: [вид, a, h, c] — вид 0: a(x − h)² + c; вид 1: прямая y = a·x + c. */
interface Fn12 {
  vid: number;
  a: number;
  h: number;
  c: number;
}

function fn12(params: Params): Fn12[] {
  const f = spisok(params, 'f');
  return [0, 1, 2, 3].map((i) => ({
    vid: f[i * 4] ?? 0,
    a: f[i * 4 + 1] ?? 0,
    h: f[i * 4 + 2] ?? 0,
    c: f[i * 4 + 3] ?? 0,
  }));
}

const znach12 = (g: Fn12) => (x: number) =>
  g.vid === 0 ? g.a * (x - g.h) ** 2 + g.c : g.a * x + g.c;
/** Производная в виде функции (для рисунка). */
const proizv12 = (g: Fn12) => (x: number) => (g.vid === 0 ? 2 * g.a * (x - g.h) : g.a);

export const P12_07: Prototip = {
  id: 'P12',
  gruppa: 'C',
  title: 'Графики функций и графики производных',
  tip: 'cifry',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const lineynyh = rng.int(0, 1);
        const f: number[] = [];
        for (let i = 0; i < 4; i += 1) {
          if (i < lineynyh) f.push(1, rng.pick([-2, -1, 1, 2]), 0, rng.int(-1, 1));
          else f.push(0, rng.pick([1, -1]), rng.int(-2, 2), rng.int(-2, 2));
        }
        /* Порядок графиков — случайный. */
        const por = peremeshat(rng, 4);
        return {
          f: por.flatMap((i) => f.slice(i * 4, i * 4 + 4)),
          s: peremeshat(rng, 4),
        } as Params;
      },
      (params) => {
        const g = fn12(params);
        /* Производные разные, вершины парабол видны в окне. */
        const klyuchi = g.map((x) => (x.vid === 0 ? `p${x.a}:${x.h}` : `l${x.a}`));
        if (new Set(klyuchi).size !== 4) return false;
        return g.every((x) => x.vid === 1 || Math.abs(x.c) <= 2);
      },
    );
  },
  text: () =>
    `Установите соответствие между графиками функций и графиками их производных. ${TEKST_POSLE}`,
  risunok(params) {
    const g = fn12(params);
    const s = spisok(params, 's');
    const panel = (f: (x: number) => number): Panel => ({
      okno: OKNO_MAL,
      cell: 12,
      krivye: [{ f }],
    });
    return paneli(
      [
        ...g.map((x, i) => ({ metka: `${BUKVY_RU[i]})`, p: panel(znach12(x)) })),
        ...s.map((i, j) => ({
          metka: `${j + 1})`,
          p: panel(proizv12(g[i] ?? { vid: 1, a: 0, h: 0, c: 0 })),
        })),
      ],
      4,
      'Графики четырёх функций и графики их производных',
      ['Графики функций', 'Графики производных'],
    );
  },
  solve(params) {
    const g = fn12(params);
    const s = spisok(params, 's');
    const otvet = otvetPoKlassam([0, 1, 2, 3], s);
    const opis = g.map((x, i) =>
      x.vid === 1
        ? `${BUKVY_RU[i]}) прямая с угловым коэффициентом $${x.a}$: производная постоянна, её график — горизонтальная прямая $y = ${x.a}$ — номер ${s.indexOf(i) + 1}.`
        : `${BUKVY_RU[i]}) парабола с вершиной при $x = ${x.h}$, ветви ${x.a > 0 ? 'вверх' : 'вниз'}: производная равна $0$ при $x = ${x.h}$ и ${x.a > 0 ? 'возрастает (слева от вершины отрицательна, справа положительна)' : 'убывает (слева положительна, справа отрицательна)'} — номер ${s.indexOf(i) + 1}.`,
    );
    return {
      otvet,
      etapy: [
        etap(
          'Как выглядит производная',
          'Где функция возрастает, производная положительна (её график выше оси $Ox$), где убывает — отрицательна. В вершине параболы производная равна нулю: там её график пересекает ось $Ox$.',
          'У линейной функции $y = kx + b$ производная постоянна и равна $k$.',
        ),
        etap('Сопоставляем', ...opis, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          `Где график производной функции ${BUKVY_RU[0]}) пересекает ось $Ox$?`,
          g[0]?.vid === 0 ? `при $x = ${g[0]?.h ?? 0}$` : 'нигде: производная постоянна',
          [
            'при $x = 0$',
            'при $x = 1$',
            'нигде: производная постоянна',
            'при $x = -1$',
            `при $x = ${(g[0]?.h ?? 0) + 2}$`,
          ],
          (g[0]?.h ?? 0) + 2,
          'Производная равна нулю в вершине параболы.',
        ),
        ...hintySootv(
          BUKVY_RU.map((b) => `${b})`),
          'функции',
          s.map((_, j) => `график ${j + 1}`),
          otvet,
          (g[1]?.c ?? 0) + 2,
          'Найди, где производная равна нулю и какого она знака слева и справа.',
          false,
        ),
      ],
    };
  },
  proverka(params) {
    const g = fn12(params);
    const s = spisok(params, 's');
    return edinstvennoe(
      g.map((x) => {
        const f = znach12(x);
        return s.map((i) => {
          const d = proizv12(g[i] ?? { vid: 1, a: 0, h: 0, c: 0 });
          return [-2, -0.5, 1, 2.5].every((t) => Math.abs(proizv(f, t) - d(t)) < 1e-3);
        });
      }),
    );
  },
};
