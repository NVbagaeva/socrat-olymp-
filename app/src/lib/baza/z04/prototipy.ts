/**
 * База, задание №4 «Вычисления по формулам»: прототипы тренажёра.
 *
 * Четыре группы — те, что встречаются в №4 базового ЕГЭ: формулы из
 * экономики (стоимость заказа, такси), из геометрии (площади, средние,
 * медиана, биссектриса), из физики (энергия, ток, теплота) и задачи,
 * где из формулы нужно выразить неизвестную. Числа подбирает генератор
 * так, чтобы ответ был целым или конечной десятичной дробью, корни —
 * извлекались нацело. Тексты — свои, не копии задач открытого банка.
 *
 * Прототип — набор «видов» (Vid): у каждого вида свой генератор чисел,
 * условие, шаги разбора и подсказки. Ответ считается точными дробями
 * (lib/baza/z12/chast2-obshchee.ts), proverka — независимо, в плавающей
 * точке и другим путём (координаты, перебор делителей, иной порядок
 * действий), и переводится в запись бланка через prov().
 */

import { slovo, zapis as zapisDrob } from '../chisla';
import { etap, num, otvetStroka, podobrat, vopros, type Rng } from '../kirpichi';
import type { Etap, GruppaBazy, HintStep, Params, Prototip, Resheno } from '../types';
import { del, koren, minus, plus, q, tq, umn, zq, type Q } from '../z12/chast2-obshchee';

export const GRUPPY_04: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Экономика', znak: 'C = a + bn', ton: 'green' },
  { id: 'B', nazvanie: 'Геометрия', znak: 'S = \\tfrac{a+b}{2}h', ton: 'blue' },
  { id: 'C', nazvanie: 'Физика', znak: 'E = \\tfrac{mv^2}{2}', ton: 'orange' },
  { id: 'D', nazvanie: 'Выразить неизвестную', znak: 'a = \\tfrac{V}{bc}', ton: 'navy' },
];

/* ── Числа ─────────────────────────────────────────────────────── */

/** Десятичное число в TeX: 3.5 → «3{,}5», −2 → «-2». */
const d = (x: number): string => String(x).replace('.', '{,}');
/** То же в скобках, если отрицательное: для подстановки. */
const sk = (x: number): string => (x < 0 ? `(${d(x)})` : d(x));
/** Точная дробь из десятичного числа параметров: 4.5 → 9/2. */
function qd(x: number): Q {
  for (let k = 0; k <= 6; k += 1) {
    const m = Math.round(x * 10 ** k);
    if (Math.abs(m - x * 10 ** k) < 1e-9) return q(m, 10 ** k);
  }
  throw new Error(`не десятичное: ${x}`);
}
const qs = (...xs: Q[]): Q => xs.reduce(plus, q(0));
/** Дробь m/n в TeX как дробь: «\dfrac{5}{6}». */
const fr = (m: number, n: number): string => `\\dfrac{${m}}{${n}}`;
/**
 * Пересчёт в плавающей точке → запись бланка. Ответ №4 бывает с
 * пятью-шестью знаками после запятой (энергия конденсатора), поэтому
 * округляем до восьми знаков; число, не похожее на конечную дробь, —
 * ошибка задачи.
 */
function prov(x: number): string {
  const k = 1e8;
  const r = Math.round(x * k);
  if (!Number.isFinite(x) || Math.abs(x * k - r) > 1e-3 * Math.max(1, Math.abs(r)) * 1e-3) {
    throw new Error(`проверка: ${x} — не конечная дробь`);
  }
  return zapisDrob(r, k);
}

/** Полный квадрат? */
const kvadrat = (n: number): boolean => n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n;
/** Конечна ли дробь. */
const konech = (a: Q): boolean => {
  let n = a[1];
  for (const p of [2, 5]) while (n % p === 0) n /= p;
  return n === 1;
};
/** Дробь записывается не больше чем k знаками после запятой. */
const korotkaya = (a: Q, k: number): boolean => 10 ** k % a[1] === 0;
/** Сумма числовых параметров — для места верного варианта в подсказке. */
const sdvig = (p: Params): number =>
  Object.values(p).reduce<number>(
    (s, v) => s + (typeof v === 'number' ? Math.round(Math.abs(v) * 7) : 0),
    0,
  );

/** Синус угла: дроби, которые встречаются в задачах. */
const SINUSY: readonly (readonly [number, number])[] = [
  [1, 2],
  [1, 3],
  [2, 3],
  [1, 4],
  [3, 4],
  [1, 5],
  [2, 5],
  [3, 5],
  [4, 5],
  [1, 6],
  [5, 6],
  [2, 7],
  [3, 7],
  [5, 7],
  [3, 8],
  [5, 8],
  [7, 8],
  [4, 9],
  [5, 9],
  [7, 9],
  [3, 10],
  [7, 10],
  [9, 10],
  [3, 11],
  [5, 11],
  [5, 12],
  [7, 12],
  [5, 13],
  [12, 13],
  [5, 14],
];

/* ── Вид задачи и сборка прототипа ─────────────────────────────── */

interface Vid {
  gen(rng: Rng): Params;
  text(p: Params): string;
  /** Шаги разбора; строка ответа добавляется к последнему. */
  shagi(p: Params): Etap[];
  otvet(p: Params): Q;
  hints(p: Params, s: number): HintStep[];
  /** Независимый пересчёт в плавающей точке. */
  proverka(p: Params): number;
}

function prototip(
  id: string,
  gruppa: string,
  title: string,
  zadach: number,
  vidy: readonly Vid[],
): Prototip {
  const vid = (p: Params): Vid => {
    const v = vidy[num(p, 'vid')];
    if (v === undefined) throw new Error(`${id}: нет вида ${String(p.vid)}`);
    return v;
  };
  return {
    id,
    gruppa,
    title,
    tip: 'chislo',
    zadach,
    generate(rng) {
      const vid = rng.int(0, vidy.length - 1);
      return { ...(vidy[vid] as Vid).gen(rng), vid };
    },
    text: (p) => vid(p).text(p),
    solve(p): Resheno {
      const w = vid(p);
      const otvet = zq(w.otvet(p));
      const etapy = w.shagi(p);
      const last = etapy[etapy.length - 1];
      if (last === undefined) throw new Error(`${id}: нет шагов`);
      etapy[etapy.length - 1] = { ...last, lines: [...last.lines, otvetStroka(otvet)] };
      return { otvet, etapy, hints: w.hints(p, sdvig(p)) };
    },
    proverka: (p) => prov(vid(p).proverka(p)),
  };
}

/** Перебор троек сторон треугольника. */
function troyki(max: number, goditsya: (a: number, b: number, c: number) => boolean): number[][] {
  const out: number[][] = [];
  for (let a = 2; a <= max; a += 1)
    for (let b = a; b <= max; b += 1)
      for (let c = b; c <= max && c < a + b; c += 1) if (goditsya(a, b, c)) out.push([a, b, c]);
  return out;
}

/** Треугольники с целыми сторонами и целой площадью (стороны до 40). */
const GERON = troyki(40, (a, b, c) => {
  const P = a + b + c;
  if (P % 2 !== 0) return false;
  const p = P / 2;
  const s2 = p * (p - a) * (p - b) * (p - c);
  return s2 > 0 && kvadrat(s2);
});
const ploshchadGerona = (a: number, b: number, c: number): number => {
  const p = (a + b + c) / 2;
  return Math.round(Math.sqrt(p * (p - a) * (p - b) * (p - c)));
};
/** Площадь по координатам: C над стороной AB длины c. */
function ploshchadKoord(a: number, b: number, c: number): number {
  const x = (b * b + c * c - a * a) / (2 * c);
  const y = Math.sqrt(b * b - x * x);
  return (c * y) / 2;
}

/**
 * Тройки a, b, c, где c — особая сторона (против угла, к ней медиана
 * или биссектриса): a ≤ b, c — любая допустимая.
 */
function troykiC(max: number, goditsya: (a: number, b: number, c: number) => boolean): number[][] {
  const out: number[][] = [];
  for (let a = 2; a <= max; a += 1)
    for (let b = a; b <= max; b += 1)
      for (let c = b - a + 1; c < a + b && c <= max; c += 1)
        if (goditsya(a, b, c)) out.push([a, b, c]);
  return out;
}
/** Тройка с особой стороной c: a и b — в случайном порядке. */
function vzyatC(rng: Rng, spisok: readonly number[][]): number[] {
  const [a, b, c] = rng.pick(spisok) as [number, number, number];
  return rng.int(0, 1) === 0 ? [a, b, c] : [b, a, c];
}

/** Стороны из списка с перестановкой: чтобы «a, b, c» шли не по порядку. */
function vzyat(rng: Rng, spisok: readonly number[][]): number[] {
  const t = rng.pick(spisok);
  return rng.sample(t, 3);
}

/* ══ Группа A. Экономика ═════════════════════════════════════════ */

const ZAKAZ = [
  {
    firma: '«Водолей»',
    chto: 'колодца из железобетонных колец',
    n: 'число колец, установленных при рытье колодца',
    vopros: (n: number) => `колодца из ${n} ${slovo(n, ['кольца', 'колец', 'колец'])}`,
    a: [5000, 8000, 500],
    b: [3500, 5000, 100],
    nn: [4, 15],
  },
  {
    firma: '«Ограда»',
    chto: 'установки забора',
    n: 'число секций забора',
    vopros: (n: number) => `забора из ${n} ${slovo(n, ['секции', 'секций', 'секций'])}`,
    a: [2000, 4000, 500],
    b: [1200, 2500, 100],
    nn: [6, 30],
  },
  {
    firma: '«Фотомир»',
    chto: 'печати фотоальбома',
    n: 'число страниц альбома',
    vopros: (n: number) => `альбома из ${n} ${slovo(n, ['страницы', 'страниц', 'страниц'])}`,
    a: [300, 600, 50],
    b: [15, 40, 1],
    nn: [10, 60],
  },
] as const;

const shagom = (rng: Rng, [ot, doo, shag]: readonly [number, number, number]): number =>
  ot + shag * rng.int(0, (doo - ot) / shag);

const P01 = prototip('P01', 'A', 'Стоимость заказа', 30, [
  {
    gen(rng) {
      const s = rng.int(0, ZAKAZ.length - 1);
      const z = ZAKAZ[s] as (typeof ZAKAZ)[number];
      return { s, a: shagom(rng, z.a), b: shagom(rng, z.b), n: rng.int(z.nn[0], z.nn[1]) };
    },
    text(p) {
      const z = ZAKAZ[num(p, 's')] as (typeof ZAKAZ)[number];
      return `В фирме ${z.firma} стоимость (в рублях) ${z.chto} рассчитывается по формуле $C = ${num(p, 'a')} + ${num(p, 'b')} \\cdot n$, где $n$ — ${z.n}. Пользуясь этой формулой, рассчитайте стоимость ${z.vopros(num(p, 'n'))}.`;
    },
    shagi(p) {
      const [a, b, n] = [num(p, 'a'), num(p, 'b'), num(p, 'n')];
      return [
        etap('Подставляем', `$n = ${n}$: $C = ${a} + ${b} \\cdot ${n}$.`),
        etap(
          'Считаем',
          `Сначала умножение: $${b} \\cdot ${n} = ${b * n}$.`,
          `Потом сложение: $C = ${a} + ${b * n} = ${a + b * n}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'a') + num(p, 'b') * num(p, 'n')),
    hints(p, s) {
      const [a, b, n] = [num(p, 'a'), num(p, 'b'), num(p, 'n')];
      return [
        vopros(
          'Что делаем сначала?',
          `Умножаем $${b} \\cdot ${n}$`,
          [`Складываем $${a} + ${b}$`, `Умножаем $${a} \\cdot ${n}$`],
          s,
          'Умножение выполняется раньше сложения.',
        ),
        vopros(
          'Чему равно $C$?',
          String(a + b * n),
          [String((a + b) * n), String(a * n + b)],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      let c = num(p, 'a');
      for (let i = 0; i < num(p, 'n'); i += 1) c += num(p, 'b');
      return c;
    },
  },
]);

const MINUTY = ['минуту', 'минуты', 'минут'] as const;

const P02 = prototip('P02', 'A', 'Такси: оплата после первых минут', 30, [
  {
    gen(rng) {
      const t0 = rng.pick([3, 5, 10]);
      return {
        t0,
        a: rng.pick([100, 120, 150, 180, 200]),
        k: rng.int(8, 19),
        t: t0 + rng.int(2, 25),
      };
    },
    text(p) {
      const [a, k, t0, t] = [num(p, 'a'), num(p, 'k'), num(p, 't0'), num(p, 't')];
      return `В фирме такси «Мигом» стоимость поездки длительностью меньше ${t0} минут составляет ${a} рублей. Если поездка длится ${t0} ${slovo(t0, MINUTY)} или более, то её стоимость (в рублях) рассчитывается по формуле $C = ${a} + ${k}(t - ${t0})$, где $t$ — длительность поездки в минутах ($t \\ge ${t0}$). Пользуясь этой формулой, рассчитайте стоимость ${t}-минутной поездки.`;
    },
    shagi(p) {
      const [a, k, t0, t] = [num(p, 'a'), num(p, 'k'), num(p, 't0'), num(p, 't')];
      return [
        etap('Подставляем', `$t = ${t}$: $C = ${a} + ${k}(${t} - ${t0})$.`),
        etap(
          'Считаем',
          `Скобка: $${t} - ${t0} = ${t - t0}$.`,
          `Умножение: $${k} \\cdot ${t - t0} = ${k * (t - t0)}$.`,
          `Сложение: $C = ${a} + ${k * (t - t0)} = ${a + k * (t - t0)}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'a') + num(p, 'k') * (num(p, 't') - num(p, 't0'))),
    hints(p, s) {
      const [a, k, t0, t] = [num(p, 'a'), num(p, 'k'), num(p, 't0'), num(p, 't')];
      return [
        vopros(
          `Чему равна скобка $(t - ${t0})$?`,
          String(t - t0),
          [String(t), String(t + t0)],
          s,
          `Вместо $t$ подставляем ${t}.`,
        ),
        vopros(
          'Сколько стоит поездка?',
          String(a + k * (t - t0)),
          [String(a + k * t), String((a + k) * (t - t0))],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      /* Минута за минутой: первые t0 минут входят в посадку. */
      let c = num(p, 'a');
      for (let m = num(p, 't0') + 1; m <= num(p, 't'); m += 1) c += num(p, 'k');
      return c;
    },
  },
]);

/* ══ Группа B. Геометрия ═════════════════════════════════════════ */

const P03 = prototip('P03', 'B', 'Площадь поверхности параллелепипеда', 30, [
  {
    gen(rng) {
      return podobrat(
        () => ({ a: rng.int(2, 12), b: rng.int(2, 12), c: rng.int(2, 25) }),
        ({ a, b, c }) => a < b && b !== c && a !== c,
      );
    },
    text(p) {
      return `Площадь поверхности прямоугольного параллелепипеда с рёбрами $a$, $b$ и $c$ вычисляется по формуле $S = 2(ab + ac + bc)$. Найдите площадь поверхности прямоугольного параллелепипеда с рёбрами ${num(p, 'a')}, ${num(p, 'b')} и ${num(p, 'c')}.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const s = a * b + a * c + b * c;
      return [
        etap('Подставляем', `$S = 2(${a} \\cdot ${b} + ${a} \\cdot ${c} + ${b} \\cdot ${c})$.`),
        etap(
          'Считаем',
          `В скобке: $${a * b} + ${a * c} + ${b * c} = ${s}$.`,
          `$S = 2 \\cdot ${s} = ${2 * s}$.`,
        ),
      ];
    },
    otvet: (p) =>
      q(2 * (num(p, 'a') * num(p, 'b') + num(p, 'a') * num(p, 'c') + num(p, 'b') * num(p, 'c'))),
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const v = a * b + a * c + b * c;
      return [
        vopros('Чему равна сумма в скобках?', String(v), [String(a + b + c), String(a * b * c)], s),
        vopros(
          'Чему равна площадь поверхности?',
          String(2 * v),
          [String(v), String(2 * a * b * c)],
          s + 1,
          'Не забудь множитель 2 перед скобкой.',
        ),
      ];
    },
    proverka(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return (a + b + c) ** 2 - (a * a + b * b + c * c);
    },
  },
]);

const P04 = prototip('P04', 'B', 'Площадь трапеции', 30, [
  {
    gen(rng) {
      return podobrat(
        () => ({ a: rng.int(2, 15), b: rng.int(2, 15), h: rng.int(2, 12) }),
        ({ a, b }) => a !== b,
      );
    },
    text(p) {
      return `Площадь трапеции вычисляется по формуле $S = \\dfrac{a + b}{2} \\cdot h$, где $a$ и $b$ — основания трапеции, $h$ — её высота. Пользуясь этой формулой, найдите $S$, если $a = ${num(p, 'a')}$, $b = ${num(p, 'b')}$ и $h = ${num(p, 'h')}$.`;
    },
    shagi(p) {
      const [a, b, h] = [num(p, 'a'), num(p, 'b'), num(p, 'h')];
      return [
        etap('Подставляем', `$S = \\dfrac{${a} + ${b}}{2} \\cdot ${h}$.`),
        etap(
          'Считаем',
          `Сумма оснований: $${a} + ${b} = ${a + b}$.`,
          `$S = \\dfrac{${a + b}}{2} \\cdot ${h} = ${tq(q(a + b, 2))} \\cdot ${h} = ${tq(q((a + b) * h, 2))}$.`,
        ),
      ];
    },
    otvet: (p) => q((num(p, 'a') + num(p, 'b')) * num(p, 'h'), 2),
    hints(p, s) {
      const [a, b, h] = [num(p, 'a'), num(p, 'b'), num(p, 'h')];
      return [
        vopros(
          'Что считаем первым?',
          'Сумму оснований',
          ['Произведение $b \\cdot h$', 'Половину высоты'],
          s,
        ),
        vopros(
          'Чему равна площадь?',
          `$${tq(q((a + b) * h, 2))}$`,
          [`$${(a + b) * h}$`, `$${tq(qs(q(a), q(b * h, 2)))}$`],
          s + 1,
          'Сначала сумма оснований, потом делим на 2 и умножаем на высоту.',
        ),
      ];
    },
    proverka(p) {
      return (num(p, 'a') * num(p, 'h')) / 2 + (num(p, 'b') * num(p, 'h')) / 2;
    },
  },
]);

const KOSINUS = troykiC(15, (a, b, c) => korotkaya(q(a * a + b * b - c * c, 2 * a * b), 2));

const P05 = prototip('P05', 'B', 'Косинус по теореме косинусов', 30, [
  {
    gen(rng) {
      const [a, b, c] = podobrat(
        () => vzyatC(rng, KOSINUS) as [number, number, number],
        ([a, b, c]) => a * a + b * b !== c * c,
      );
      return { a, b, c };
    },
    text(p) {
      return `Теорему косинусов можно записать в виде $\\cos\\gamma = \\dfrac{a^2 + b^2 - c^2}{2ab}$, где $a$, $b$ и $c$ — стороны треугольника, а $\\gamma$ — угол между сторонами $a$ и $b$. Пользуясь этой формулой, найдите величину $\\cos\\gamma$, если $a = ${num(p, 'a')}$, $b = ${num(p, 'b')}$ и $c = ${num(p, 'c')}$.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const ch = a * a + b * b - c * c;
      return [
        etap('Числитель', `$a^2 + b^2 - c^2 = ${a * a} + ${b * b} - ${c * c} = ${ch}$.`),
        etap('Знаменатель', `$2ab = 2 \\cdot ${a} \\cdot ${b} = ${2 * a * b}$.`),
        etap('Делим', `$\\cos\\gamma = \\dfrac{${ch}}{${2 * a * b}} = ${tq(q(ch, 2 * a * b))}$.`),
      ];
    },
    otvet: (p) => {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return q(a * a + b * b - c * c, 2 * a * b);
    },
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const ch = a * a + b * b - c * c;
      return [
        vopros(
          'Чему равен числитель?',
          String(ch),
          [String(a * a + b * b + c * c), String(a + b - c)],
          s,
        ),
        vopros(
          'Чему равен знаменатель?',
          String(2 * a * b),
          [String(a * b), String(2 * a + b)],
          s + 1,
          'В знаменателе $2ab$ — удвоенное произведение.',
        ),
      ];
    },
    proverka(p) {
      /* Треугольник на координатах: A(0; 0), B(a; 0), C — на расстоянии b от A и c от B. */
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const x = (a * a + b * b - c * c) / (2 * a);
      return x / b;
    },
  },
]);

const PROSTYE = [2, 3, 5, 7, 11, 13, 17, 19, 23] as const;

const P06 = prototip('P06', 'B', 'Сумма делителей числа', 30, [
  {
    gen(rng) {
      const [x, y, z] = rng.sample(PROSTYE, 3).sort((m, n) => m - n) as [number, number, number];
      return { x, y, z };
    },
    text(p) {
      const [x, y, z] = [num(p, 'x'), num(p, 'y'), num(p, 'z')];
      return `Если $p_1$, $p_2$ и $p_3$ — различные простые числа, то сумма всех делителей числа $p_1 \\cdot p_2 \\cdot p_3$ равна $(p_1 + 1)(p_2 + 1)(p_3 + 1)$. Найдите сумму всех делителей числа $${x * y * z} = ${x} \\cdot ${y} \\cdot ${z}$.`;
    },
    shagi(p) {
      const [x, y, z] = [num(p, 'x'), num(p, 'y'), num(p, 'z')];
      return [
        etap(
          'Подставляем',
          `$p_1 = ${x}$, $p_2 = ${y}$, $p_3 = ${z}$: $(${x} + 1)(${y} + 1)(${z} + 1)$.`,
        ),
        etap(
          'Считаем',
          `$${x + 1} \\cdot ${y + 1} \\cdot ${z + 1} = ${(x + 1) * (y + 1) * (z + 1)}$.`,
        ),
      ];
    },
    otvet: (p) => q((num(p, 'x') + 1) * (num(p, 'y') + 1) * (num(p, 'z') + 1)),
    hints(p, s) {
      const [x, y, z] = [num(p, 'x'), num(p, 'y'), num(p, 'z')];
      return [
        vopros(
          'Какие числа подставляем?',
          `$${x}$, $${y}$ и $${z}$`,
          [`$${x * y * z}$`, `$${x + 1}$, $${y + 1}$ и $${z + 1}$`],
          s,
        ),
        vopros(
          'Чему равна сумма делителей?',
          String((x + 1) * (y + 1) * (z + 1)),
          [String(x * y * z + 1), String(x + y + z + 3)],
          s + 1,
          'К каждому простому прибавляем 1 и перемножаем.',
        ),
      ];
    },
    proverka(p) {
      /* Перебор всех делителей. */
      const n = num(p, 'x') * num(p, 'y') * num(p, 'z');
      let s = 0;
      for (let k = 1; k <= n; k += 1) if (n % k === 0) s += k;
      return s;
    },
  },
]);

const P07 = prototip('P07', 'B', 'Формула Герона', 30, [
  {
    gen(rng) {
      const [a, b, c] = vzyat(rng, GERON) as [number, number, number];
      return { a, b, c };
    },
    text(p) {
      return `Площадь треугольника со сторонами $a$, $b$, $c$ можно найти по формуле Герона $S = \\sqrt{p(p - a)(p - b)(p - c)}$, где $p = \\dfrac{a + b + c}{2}$. Найдите площадь треугольника, если длины его сторон равны ${num(p, 'a')}, ${num(p, 'b')} и ${num(p, 'c')}.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const pp = (a + b + c) / 2;
      const pr = pp * (pp - a) * (pp - b) * (pp - c);
      return [
        etap(
          'Полупериметр',
          `$p = \\dfrac{${a} + ${b} + ${c}}{2} = \\dfrac{${a + b + c}}{2} = ${pp}$.`,
        ),
        etap('Скобки', `$p - a = ${pp - a}$, $p - b = ${pp - b}$, $p - c = ${pp - c}$.`),
        etap(
          'Корень',
          `$S = \\sqrt{${pp} \\cdot ${pp - a} \\cdot ${pp - b} \\cdot ${pp - c}} = \\sqrt{${pr}} = ${Math.round(Math.sqrt(pr))}$.`,
        ),
      ];
    },
    otvet: (p) => q(ploshchadGerona(num(p, 'a'), num(p, 'b'), num(p, 'c'))),
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const pp = (a + b + c) / 2;
      return [
        vopros(
          'Чему равен $p$?',
          String(pp),
          [String(a + b + c), String(pp + 1)],
          s,
          '$p$ — половина периметра.',
        ),
        vopros(
          'Чему равна площадь?',
          String(ploshchadGerona(a, b, c)),
          [String(pp * (pp - a)), String(ploshchadGerona(a, b, c) * 2)],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return ploshchadKoord(num(p, 'a'), num(p, 'b'), num(p, 'c'));
    },
  },
]);

/* Средние: тройки для кубического и квадратичного, суммы для гармонического. */
const KUB: number[][] = [];
const KVADR: number[][] = [];
for (let a = 1; a <= 40; a += 1)
  for (let b = a + 1; b <= 40; b += 1)
    for (let c = b + 1; c <= 40; c += 1) {
      const pr = a * b * c;
      if (Math.round(Math.cbrt(pr)) ** 3 === pr) KUB.push([a, b, c]);
      const s = a * a + b * b + c * c;
      if (s % 3 === 0 && kvadrat(s / 3)) KVADR.push([a, b, c]);
    }
const GARM: number[][] = [];
for (let x = 2; x <= 20; x += 1)
  for (let y = x + 1; y <= 20; y += 1)
    for (let z = y + 1; z <= 20; z += 1) if (korotkaya(q(3, x + y + z), 3)) GARM.push([x, y, z]);

const P08 = prototip('P08', 'B', 'Средние величины', 30, [
  {
    gen(rng) {
      const [a, b, c] = vzyat(rng, KUB) as [number, number, number];
      return { a, b, c };
    },
    text(p) {
      return `Среднее геометрическое трёх чисел $a$, $b$ и $c$ вычисляется по формуле $g = \\sqrt[3]{abc}$. Вычислите среднее геометрическое чисел ${num(p, 'a')}, ${num(p, 'b')} и ${num(p, 'c')}.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return [
        etap('Произведение', `$${a} \\cdot ${b} \\cdot ${c} = ${a * b * c}$.`),
        etap(
          'Кубический корень',
          `$g = \\sqrt[3]{${a * b * c}} = ${Math.round(Math.cbrt(a * b * c))}$, потому что $${Math.round(Math.cbrt(a * b * c))}^3 = ${a * b * c}$.`,
        ),
      ];
    },
    otvet: (p) => q(Math.round(Math.cbrt(num(p, 'a') * num(p, 'b') * num(p, 'c')))),
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const g = Math.round(Math.cbrt(a * b * c));
      return [
        vopros('Что под корнем?', String(a * b * c), [String(a + b + c), String(a * b + c)], s),
        vopros(
          'Чему равно среднее геометрическое?',
          String(g),
          [String(g * g), String(Math.round((a + b + c) / 3) + 1)],
          s + 1,
          'Корень третьей степени: число, куб которого равен подкоренному.',
        ),
      ];
    },
    proverka(p) {
      return Math.exp((Math.log(num(p, 'a')) + Math.log(num(p, 'b')) + Math.log(num(p, 'c'))) / 3);
    },
  },
  {
    gen(rng) {
      const [a, b, c] = vzyat(rng, KVADR) as [number, number, number];
      return { a, b, c };
    },
    text(p) {
      return `Среднее квадратичное трёх чисел $a$, $b$ и $c$ вычисляется по формуле $q = \\sqrt{\\dfrac{a^2 + b^2 + c^2}{3}}$. Найдите среднее квадратичное чисел ${num(p, 'a')}, ${num(p, 'b')} и ${num(p, 'c')}.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const s = a * a + b * b + c * c;
      return [
        etap('Квадраты', `$${a * a} + ${b * b} + ${c * c} = ${s}$.`),
        etap(
          'Делим и извлекаем корень',
          `$q = \\sqrt{\\dfrac{${s}}{3}} = \\sqrt{${s / 3}} = ${Math.sqrt(s / 3)}$.`,
        ),
      ];
    },
    otvet: (p) => {
      const s = num(p, 'a') ** 2 + num(p, 'b') ** 2 + num(p, 'c') ** 2;
      return koren(q(s, 3));
    },
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const sum = a * a + b * b + c * c;
      return [
        vopros(
          'Чему равна сумма квадратов?',
          String(sum),
          [String((a + b + c) ** 2), String(2 * (a + b + c))],
          s,
          'Каждое число возводим в квадрат отдельно.',
        ),
        vopros(
          'Чему равно среднее квадратичное?',
          String(Math.sqrt(sum / 3)),
          [String(sum / 3), String(Math.sqrt(sum / 3) + 1)],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      const xs = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return Math.hypot(...xs) / Math.sqrt(3);
    },
  },
  {
    gen(rng) {
      const [x, y, z] = rng.pick(GARM) as [number, number, number];
      return { x, y, z };
    },
    text(p) {
      const [x, y, z] = [num(p, 'x'), num(p, 'y'), num(p, 'z')];
      return `Среднее гармоническое трёх чисел $a$, $b$ и $c$ вычисляется по формуле $h = \\left(\\dfrac{\\frac{1}{a} + \\frac{1}{b} + \\frac{1}{c}}{3}\\right)^{-1}$. Найдите среднее гармоническое чисел $${fr(1, x)}$, $${fr(1, y)}$ и $${fr(1, z)}$.`;
    },
    shagi(p) {
      const [x, y, z] = [num(p, 'x'), num(p, 'y'), num(p, 'z')];
      const s = x + y + z;
      return [
        etap(
          'Обратные числа',
          `Число, обратное к $${fr(1, x)}$, равно $${x}$; так же получаем $${y}$ и $${z}$.`,
        ),
        etap('Сумма и деление на 3', `$\\dfrac{${x} + ${y} + ${z}}{3} = \\dfrac{${s}}{3}$.`),
        etap('Переворачиваем', `$h = \\dfrac{3}{${s}} = ${tq(q(3, s))}$.`),
      ];
    },
    otvet: (p) => q(3, num(p, 'x') + num(p, 'y') + num(p, 'z')),
    hints(p, s) {
      const x = num(p, 'x');
      return [
        vopros(
          `Чему равно $\\dfrac{1}{a}$, если $a = ${fr(1, x)}$?`,
          `$${x}$`,
          [`$${fr(1, x)}$`, `$${x * x}$`],
          s,
        ),
        vopros(
          'Что значит степень $-1$?',
          'Взять обратное число',
          ['Сменить знак', 'Вычесть единицу'],
          s + 1,
          '$x^{-1} = \\dfrac{1}{x}$.',
        ),
      ];
    },
    proverka(p) {
      const xs = [1 / num(p, 'x'), 1 / num(p, 'y'), 1 / num(p, 'z')];
      return 3 / xs.reduce((s, v) => s + 1 / v, 0);
    },
  },
]);

const MEDIANY = troykiC(30, (a, b, c) => kvadrat(2 * a * a + 2 * b * b - c * c));

const P09 = prototip('P09', 'B', 'Длина медианы', 30, [
  {
    gen(rng) {
      const [a, b, c] = vzyatC(rng, MEDIANY) as [number, number, number];
      return { a, b, c };
    },
    text(p) {
      return `Длина медианы $m_c$, проведённой к стороне $c$ треугольника со сторонами $a$, $b$ и $c$, вычисляется по формуле $m_c = \\dfrac{\\sqrt{2a^2 + 2b^2 - c^2}}{2}$. Найдите медиану $m_c$, если $a = ${num(p, 'a')}$, $b = ${num(p, 'b')}$ и $c = ${num(p, 'c')}$.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const x = 2 * a * a + 2 * b * b - c * c;
      return [
        etap(
          'Подкоренное выражение',
          `$2 \\cdot ${a * a} + 2 \\cdot ${b * b} - ${c * c} = ${2 * a * a} + ${2 * b * b} - ${c * c} = ${x}$.`,
        ),
        etap(
          'Корень и деление',
          `$m_c = \\dfrac{\\sqrt{${x}}}{2} = \\dfrac{${Math.sqrt(x)}}{2} = ${tq(q(Math.sqrt(x), 2))}$.`,
        ),
      ];
    },
    otvet: (p) => {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return q(Math.round(Math.sqrt(2 * a * a + 2 * b * b - c * c)), 2);
    },
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const x = 2 * a * a + 2 * b * b - c * c;
      return [
        vopros(
          'Что стоит под корнем?',
          String(x),
          [String(2 * a + 2 * b - c), String(4 * a * a + 4 * b * b - c * c)],
          s,
          'Сначала квадраты, потом умножение на 2.',
        ),
        vopros(
          'Чему равна медиана?',
          `$${tq(q(Math.sqrt(x), 2))}$`,
          [`$${Math.sqrt(x)}$`, `$${tq(q(x, 2))}$`],
          s + 1,
          'Корень ещё нужно разделить на 2.',
        ),
      ];
    },
    proverka(p) {
      /* Координаты: A(0; 0), B(c; 0), C по сторонам; медиана — от C до середины AB. */
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const x = (b * b + c * c - a * a) / (2 * c);
      const y = Math.sqrt(b * b - x * x);
      return Math.hypot(x - c / 2, y);
    },
  },
]);

const BISSEKTRISY = troykiC(40, (a, b, c) => {
  const x = a * b * ((a + b) ** 2 - c * c);
  return kvadrat(x) && korotkaya(q(Math.round(Math.sqrt(x)), a + b), 2);
});

const P10 = prototip('P10', 'B', 'Длина биссектрисы', 30, [
  {
    gen(rng) {
      const [a, b, c] = vzyatC(rng, BISSEKTRISY) as [number, number, number];
      return { a, b, c };
    },
    text(p) {
      return `Длина биссектрисы $l_c$, проведённой к стороне $c$ треугольника со сторонами $a$, $b$ и $c$, вычисляется по формуле $l_c = \\dfrac{1}{a + b}\\sqrt{ab\\left((a + b)^2 - c^2\\right)}$. Найдите длину биссектрисы $l_c$, если $a = ${num(p, 'a')}$, $b = ${num(p, 'b')}$ и $c = ${num(p, 'c')}$.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const sk2 = (a + b) ** 2 - c * c;
      const x = a * b * sk2;
      return [
        etap('Скобка', `$(${a} + ${b})^2 - ${c}^2 = ${(a + b) ** 2} - ${c * c} = ${sk2}$.`),
        etap(
          'Под корнем',
          `$${a} \\cdot ${b} \\cdot ${sk2} = ${x}$, $\\sqrt{${x}} = ${Math.sqrt(x)}$.`,
        ),
        etap(
          'Делим',
          `$l_c = \\dfrac{${Math.sqrt(x)}}{${a + b}} = ${tq(q(Math.sqrt(x), a + b))}$.`,
        ),
      ];
    },
    otvet: (p) => {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return q(Math.round(Math.sqrt(a * b * ((a + b) ** 2 - c * c))), a + b);
    },
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const sk2 = (a + b) ** 2 - c * c;
      return [
        vopros(
          'Чему равна скобка $(a + b)^2 - c^2$?',
          String(sk2),
          [String(a * a + b * b - c * c), String((a + b - c) ** 2)],
          s,
          'Сначала сумма, потом квадрат.',
        ),
        vopros('На что делим корень?', `На $${a + b}$`, [`На $${a * b}$`, `На $2$`], s + 1),
      ];
    },
    proverka(p) {
      /* Биссектриса делит c в отношении a : b; длина — по координатам. */
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const x = (b * b + c * c - a * a) / (2 * c);
      const y = Math.sqrt(b * b - x * x);
      const t = (c * b) / (a + b);
      return Math.hypot(x - t, y);
    },
  },
]);

const sinTex = (m: number, n: number): string => fr(m, n);

const P11 = prototip('P11', 'B', 'Площадь через диагонали и синус', 30, [
  {
    gen(rng) {
      return podobrat(
        () => {
          const [m, n] = rng.pick(SINUSY);
          return { d1: rng.int(3, 20), d2: rng.int(3, 20), m, n };
        },
        ({ d1, d2, m, n }) => d1 !== d2 && konech(q(d1 * d2 * m, 2 * n)) && (d1 * d2 * m) % n === 0,
      );
    },
    text(p) {
      const [d1, d2, m, n] = [num(p, 'd1'), num(p, 'd2'), num(p, 'm'), num(p, 'n')];
      return `Площадь четырёхугольника можно вычислить по формуле $S = \\dfrac{d_1 d_2 \\sin\\alpha}{2}$, где $d_1$ и $d_2$ — длины диагоналей четырёхугольника, $\\alpha$ — угол между диагоналями. Пользуясь этой формулой, найдите площадь $S$, если $d_1 = ${d1}$, $d_2 = ${d2}$, а $\\sin\\alpha = ${sinTex(m, n)}$.`;
    },
    shagi(p) {
      const [d1, d2, m, n] = [num(p, 'd1'), num(p, 'd2'), num(p, 'm'), num(p, 'n')];
      return [
        etap('Подставляем', `$S = \\dfrac{${d1} \\cdot ${d2} \\cdot ${sinTex(m, n)}}{2}$.`),
        etap(
          'Считаем',
          `$${d1} \\cdot ${d2} = ${d1 * d2}$, $${d1 * d2} \\cdot ${sinTex(m, n)} = ${tq(q(d1 * d2 * m, n))}$.`,
          `$S = ${tq(q(d1 * d2 * m, n))} : 2 = ${tq(q(d1 * d2 * m, 2 * n))}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'd1') * num(p, 'd2') * num(p, 'm'), 2 * num(p, 'n')),
    hints(p, s) {
      const [d1, d2, m, n] = [num(p, 'd1'), num(p, 'd2'), num(p, 'm'), num(p, 'n')];
      return [
        vopros(
          'Чему равно $d_1 d_2 \\sin\\alpha$?',
          `$${tq(q(d1 * d2 * m, n))}$`,
          [`$${d1 * d2}$`, `$${tq(q(d1 * d2 * n, m))}$`],
          s,
        ),
        vopros(
          'Чему равна площадь?',
          `$${tq(q(d1 * d2 * m, 2 * n))}$`,
          [`$${tq(q(d1 * d2 * m, n))}$`, `$${tq(q(d1 * d2, 2))}$`],
          s + 1,
          'Не забудь разделить на 2.',
        ),
      ];
    },
    proverka(p) {
      return (0.5 * num(p, 'd1') * num(p, 'd2') * num(p, 'm')) / num(p, 'n');
    },
  },
  {
    gen(rng) {
      return podobrat(
        () => {
          const [m, n] = rng.pick(SINUSY);
          return { d1: rng.int(4, 20), d2: 0, m, n };
        },
        ({ d1, m, n }) => (d1 * d1 * m) % n === 0 && konech(q(d1 * d1 * m, 2 * n)),
      );
    },
    text(p) {
      const [d, m, n] = [num(p, 'd1'), num(p, 'm'), num(p, 'n')];
      return `Площадь прямоугольника можно вычислить по формуле $S = \\dfrac{d^2 \\sin\\alpha}{2}$, где $d$ — длина диагонали, $\\alpha$ — угол между диагоналями. Пользуясь этой формулой, найдите площадь $S$, если $d = ${d}$ и $\\sin\\alpha = ${sinTex(m, n)}$.`;
    },
    shagi(p) {
      const [d, m, n] = [num(p, 'd1'), num(p, 'm'), num(p, 'n')];
      return [
        etap('Подставляем', `$S = \\dfrac{${d}^2 \\cdot ${sinTex(m, n)}}{2}$.`),
        etap(
          'Считаем',
          `$${d}^2 = ${d * d}$, $${d * d} \\cdot ${sinTex(m, n)} = ${tq(q(d * d * m, n))}$.`,
          `$S = ${tq(q(d * d * m, n))} : 2 = ${tq(q(d * d * m, 2 * n))}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'd1') ** 2 * num(p, 'm'), 2 * num(p, 'n')),
    hints(p, s) {
      const [d, m, n] = [num(p, 'd1'), num(p, 'm'), num(p, 'n')];
      return [
        vopros(
          'Чему равно $d^2$?',
          String(d * d),
          [String(2 * d), String(d)],
          s,
          'Квадрат — число умножить само на себя.',
        ),
        vopros(
          'Чему равна площадь?',
          `$${tq(q(d * d * m, 2 * n))}$`,
          [`$${tq(q(2 * d * m, 2 * n))}$`, `$${tq(q(d * d * m, n))}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      const d = num(p, 'd1');
      return ((d * num(p, 'm')) / num(p, 'n')) * (d / 2);
    },
  },
]);

const P12 = prototip('P12', 'B', 'Радиус описанной окружности', 30, [
  {
    gen(rng) {
      return podobrat(
        () => {
          const [m, n] = rng.pick(SINUSY);
          return { a: rng.int(2, 30), m, n };
        },
        ({ a, m, n }) => konech(q(a * n, 2 * m)) && q(a * n, 2 * m)[1] <= 4,
      );
    },
    text(p) {
      const [a, m, n] = [num(p, 'a'), num(p, 'm'), num(p, 'n')];
      return `Радиус окружности, описанной около треугольника, можно вычислить по формуле $R = \\dfrac{a}{2\\sin\\alpha}$, где $a$ — сторона, а $\\alpha$ — противолежащий ей угол треугольника. Пользуясь этой формулой, найдите $R$, если $a = ${a}$ и $\\sin\\alpha = ${sinTex(m, n)}$.`;
    },
    shagi(p) {
      const [a, m, n] = [num(p, 'a'), num(p, 'm'), num(p, 'n')];
      return [
        etap('Знаменатель', `$2\\sin\\alpha = 2 \\cdot ${sinTex(m, n)} = ${tq(q(2 * m, n))}$.`),
        etap(
          'Делим',
          `$R = ${a} : ${tq(q(2 * m, n))} = ${a} \\cdot ${fr(...(q(n, 2 * m) as [number, number]))} = ${tq(q(a * n, 2 * m))}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'a') * num(p, 'n'), 2 * num(p, 'm')),
    hints(p, s) {
      const [a, m, n] = [num(p, 'a'), num(p, 'm'), num(p, 'n')];
      return [
        vopros(
          'Чему равен знаменатель $2\\sin\\alpha$?',
          `$${tq(q(2 * m, n))}$`,
          [`$${tq(q(m, 2 * n))}$`, `$${tq(q(2 * n, m))}$`],
          s,
        ),
        vopros(
          'Чему равен $R$?',
          `$${tq(q(a * n, 2 * m))}$`,
          [`$${tq(q(a * 2 * m, n))}$`, `$${tq(q(a * n, m))}$`],
          s + 1,
          'Делить на дробь — значит умножать на перевёрнутую.',
        ),
      ];
    },
    proverka(p) {
      return num(p, 'a') / (2 * (num(p, 'm') / num(p, 'n')));
    },
  },
]);

const P13 = prototip('P13', 'B', 'Площадь через радиус описанной окружности', 30, [
  {
    gen(rng) {
      const [a, b, c] = vzyat(rng, GERON) as [number, number, number];
      return { a, b, c };
    },
    text(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const R = q(a * b * c, 4 * ploshchadGerona(a, b, c));
      return `Площадь треугольника можно вычислить по формуле $S = \\dfrac{abc}{4R}$, где $a$, $b$ и $c$ — стороны треугольника, а $R$ — радиус окружности, описанной около этого треугольника. Пользуясь этой формулой, найдите площадь $S$, если $a = ${a}$, $b = ${b}$, $c = ${c}$ и $R = ${R[1] === 1 ? R[0] : konech(R) ? tq(R) : fr(R[0], R[1])}$.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const S = ploshchadGerona(a, b, c);
      const R = q(a * b * c, 4 * S);
      return [
        etap('Числитель', `$abc = ${a} \\cdot ${b} \\cdot ${c} = ${a * b * c}$.`),
        etap('Знаменатель', `$4R = 4 \\cdot ${tq(R)} = ${tq(umn(q(4), R))}$.`),
        etap('Делим', `$S = ${a * b * c} : ${tq(umn(q(4), R))} = ${S}$.`),
      ];
    },
    otvet: (p) => q(ploshchadGerona(num(p, 'a'), num(p, 'b'), num(p, 'c'))),
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const S = ploshchadGerona(a, b, c);
      const R = q(a * b * c, 4 * S);
      return [
        vopros(
          'Чему равно $4R$?',
          `$${tq(umn(q(4), R))}$`,
          [`$${tq(R)}$`, `$${tq(plus(q(4), R))}$`],
          s,
        ),
        vopros('Чему равна площадь?', String(S), [String(4 * S), String(a * b * c)], s + 1),
      ];
    },
    proverka(p) {
      return ploshchadKoord(num(p, 'a'), num(p, 'b'), num(p, 'c'));
    },
  },
]);

const P14 = prototip('P14', 'B', 'Площадь треугольника через синус', 30, [
  {
    gen(rng) {
      return podobrat(
        () => {
          const [m, n] = rng.pick(SINUSY);
          return { b: rng.int(3, 24), c: rng.int(3, 24), m, n };
        },
        ({ b, c, m, n }) => b !== c && (b * c * m) % n === 0 && konech(q(b * c * m, 2 * n)),
      );
    },
    text(p) {
      const [b, c, m, n] = [num(p, 'b'), num(p, 'c'), num(p, 'm'), num(p, 'n')];
      return `Площадь треугольника вычисляется по формуле $S = \\dfrac{1}{2}bc\\sin\\alpha$, где $b$ и $c$ — две стороны треугольника, а $\\alpha$ — угол между ними. Пользуясь этой формулой, найдите площадь $S$, если $b = ${b}$, $c = ${c}$ и $\\sin\\alpha = ${sinTex(m, n)}$.`;
    },
    shagi(p) {
      const [b, c, m, n] = [num(p, 'b'), num(p, 'c'), num(p, 'm'), num(p, 'n')];
      return [
        etap('Подставляем', `$S = \\dfrac{1}{2} \\cdot ${b} \\cdot ${c} \\cdot ${sinTex(m, n)}$.`),
        etap(
          'Считаем',
          `$\\dfrac{1}{2} \\cdot ${b} \\cdot ${c} = ${tq(q(b * c, 2))}$.`,
          `$S = ${tq(q(b * c, 2))} \\cdot ${sinTex(m, n)} = ${tq(q(b * c * m, 2 * n))}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'b') * num(p, 'c') * num(p, 'm'), 2 * num(p, 'n')),
    hints(p, s) {
      const [b, c, m, n] = [num(p, 'b'), num(p, 'c'), num(p, 'm'), num(p, 'n')];
      return [
        vopros(
          'Чему равно $\\dfrac{1}{2}bc$?',
          `$${tq(q(b * c, 2))}$`,
          [`$${b * c}$`, `$${tq(q(b + c, 2))}$`],
          s,
        ),
        vopros(
          'Чему равна площадь?',
          `$${tq(q(b * c * m, 2 * n))}$`,
          [`$${tq(q(b * c * m, n))}$`, `$${tq(q(b * c * n, 2 * m))}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return ((num(p, 'b') * num(p, 'm')) / num(p, 'n')) * (num(p, 'c') / 2);
    },
  },
]);

const PIFAGOR: number[][] = [];
for (const [x, y, z] of [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
  [12, 35, 37],
  [9, 40, 41],
] as const)
  for (let k = 1; k * z <= 100; k += 1) PIFAGOR.push([k * x, k * y, k * z]);

const P15 = prototip('P15', 'B', 'Радиус вписанной окружности', 30, [
  {
    gen(rng) {
      const t = rng.pick(PIFAGOR) as [number, number, number];
      const [a, b] = rng.int(0, 1) === 0 ? [t[0], t[1]] : [t[1], t[0]];
      return { a, b, c: t[2] };
    },
    text(p) {
      return `Радиус вписанной в прямоугольный треугольник окружности вычисляется по формуле $r = \\dfrac{a + b - c}{2}$, где $a$ и $b$ — катеты, а $c$ — гипотенуза. Пользуясь этой формулой, найдите $r$, если $a = ${num(p, 'a')}$, $b = ${num(p, 'b')}$ и $c = ${num(p, 'c')}$.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return [
        etap('Числитель', `$${a} + ${b} - ${c} = ${a + b - c}$.`),
        etap('Делим', `$r = \\dfrac{${a + b - c}}{2} = ${tq(q(a + b - c, 2))}$.`),
      ];
    },
    otvet: (p) => q(num(p, 'a') + num(p, 'b') - num(p, 'c'), 2),
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return [
        vopros(
          'Чему равен числитель?',
          String(a + b - c),
          [String(a + b + c), String(c - a - b + 2 * c)],
          s,
        ),
        vopros(
          'Чему равен $r$?',
          `$${tq(q(a + b - c, 2))}$`,
          [`$${a + b - c}$`, `$${tq(q(a + b + c, 2))}$`],
          s + 1,
          'Не забудь разделить на 2.',
        ),
      ];
    },
    proverka(p) {
      /* r = S / p — площадь, делённая на полупериметр. */
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return (a * b) / 2 / ((a + b + c) / 2);
    },
  },
]);

const GERON_R = GERON.filter(([a, b, c]) =>
  konech(
    q(
      2 * ploshchadGerona(a as number, b as number, c as number),
      (a as number) + (b as number) + (c as number),
    ),
  ),
);

const P16 = prototip('P16', 'B', 'Площадь через радиус вписанной окружности', 30, [
  {
    gen(rng) {
      const [a, b, c] = vzyat(rng, GERON_R) as [number, number, number];
      return { a, b, c };
    },
    text(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const r = q(2 * ploshchadGerona(a, b, c), a + b + c);
      return `Площадь треугольника можно вычислить по формуле $S = \\dfrac{(a + b + c)r}{2}$, где $a$, $b$ и $c$ — стороны треугольника, а $r$ — радиус окружности, вписанной в этот треугольник. Пользуясь этой формулой, найдите площадь $S$, если $a = ${a}$, $b = ${b}$, $c = ${c}$ и $r = ${tq(r)}$.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const r = q(2 * ploshchadGerona(a, b, c), a + b + c);
      return [
        etap('Периметр', `$${a} + ${b} + ${c} = ${a + b + c}$.`),
        etap(
          'Считаем',
          `$S = \\dfrac{${a + b + c} \\cdot ${tq(r)}}{2} = \\dfrac{${tq(umn(q(a + b + c), r))}}{2} = ${ploshchadGerona(a, b, c)}$.`,
        ),
      ];
    },
    otvet: (p) => q(ploshchadGerona(num(p, 'a'), num(p, 'b'), num(p, 'c'))),
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const S = ploshchadGerona(a, b, c);
      return [
        vopros(
          'Чему равен периметр?',
          String(a + b + c),
          [String((a + b + c) / 2), String(a * b * c)],
          s,
        ),
        vopros(
          'Чему равна площадь?',
          String(S),
          [String(2 * S), String(a + b + c)],
          s + 1,
          'Периметр умножаем на радиус и делим на 2.',
        ),
      ];
    },
    proverka(p) {
      return ploshchadKoord(num(p, 'a'), num(p, 'b'), num(p, 'c'));
    },
  },
]);

/* ══ Группа C. Физика ═══════════════════════════════════════════ */

const P17 = prototip('P17', 'C', 'Шаги и километры', 30, [
  {
    gen(rng) {
      return podobrat(
        () => ({ l: rng.int(10, 18) * 5, n: rng.int(8, 40) * 100 }),
        ({ l, n }) => konech(q(l * n, 100000)),
      );
    },
    text(p) {
      return `Зная длину своего шага, человек может приближённо подсчитать пройденное им расстояние $s$ по формуле $s = nl$, где $n$ — число шагов, $l$ — длина шага. Какое расстояние прошёл человек, если $l = ${num(p, 'l')}$ см, $n = ${num(p, 'n')}$? Ответ выразите в километрах.`;
    },
    shagi(p) {
      const [l, n] = [num(p, 'l'), num(p, 'n')];
      return [
        etap('Считаем в сантиметрах', `$s = ${n} \\cdot ${l} = ${n * l}$ см.`),
        etap(
          'Переводим в километры',
          `$1$ км $= 100\\,000$ см: $s = ${n * l} : 100\\,000 = ${tq(q(n * l, 100000))}$ км.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'l') * num(p, 'n'), 100000),
    hints(p, s) {
      const [l, n] = [num(p, 'l'), num(p, 'n')];
      return [
        vopros(
          'Сколько сантиметров в километре?',
          '$100\\,000$',
          ['$1000$', '$10\\,000$'],
          s,
          '$1$ км $= 1000$ м, $1$ м $= 100$ см.',
        ),
        vopros(
          'Сколько километров прошёл человек?',
          `$${tq(q(l * n, 100000))}$`,
          [`$${tq(q(l * n, 1000))}$`, `$${tq(q(l * n, 10000))}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return ((num(p, 'l') / 100) * num(p, 'n')) / 1000;
    },
  },
]);

const P18 = prototip('P18', 'C', 'Цельсий и Фаренгейт', 30, [
  {
    gen(rng) {
      return { t: rng.int(-50, 45) };
    },
    text(p) {
      return `Чтобы перевести температуру из шкалы Цельсия в шкалу Фаренгейта, пользуются формулой $t_F = 1{,}8t_C + 32$, где $t_C$ — температура в градусах Цельсия, $t_F$ — температура в градусах Фаренгейта. Скольким градусам по шкале Фаренгейта соответствует $${num(p, 't')}$ ${slovo(num(p, 't'), ['градус', 'градуса', 'градусов'])} по шкале Цельсия?`;
    },
    shagi(p) {
      const t = num(p, 't');
      const u = umn(q(9, 5), q(t));
      return [
        etap('Умножаем', `$1{,}8 \\cdot ${sk(t)} = ${tq(u)}$.`),
        etap('Прибавляем 32', `$t_F = ${tq(u)} + 32 = ${tq(plus(u, q(32)))}$.`),
      ];
    },
    otvet: (p) => plus(umn(q(9, 5), q(num(p, 't'))), q(32)),
    hints(p, s) {
      const t = num(p, 't');
      const u = umn(q(9, 5), q(t));
      return [
        vopros(
          `Чему равно $1{,}8 \\cdot ${sk(t)}$?`,
          `$${tq(u)}$`,
          [`$${tq(umn(q(9, 5), q(-t)))}$`, `$${tq(plus(q(t), q(9, 5)))}$`],
          s,
          'Следи за знаком.',
        ),
        vopros(
          'Чему равна температура по Фаренгейту?',
          `$${tq(plus(u, q(32)))}$`,
          [`$${tq(umn(q(9, 5), q(t + 32)))}$`, `$${tq(minus(u, q(32)))}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return (num(p, 't') * 9) / 5 + 32;
    },
  },
  {
    gen(rng) {
      return { t: 32 + 9 * rng.int(-8, 12) };
    },
    text(p) {
      return `Перевести температуру из шкалы Фаренгейта в шкалу Цельсия позволяет формула $t_C = \\dfrac{5}{9}(t_F - 32)$, где $t_C$ — температура в градусах по шкале Цельсия, $t_F$ — температура в градусах по шкале Фаренгейта. Скольким градусам по шкале Цельсия соответствует $${num(p, 't')}$ ${slovo(num(p, 't'), ['градус', 'градуса', 'градусов'])} по шкале Фаренгейта?`;
    },
    shagi(p) {
      const t = num(p, 't');
      return [
        etap('Скобка', `$${sk(t)} - 32 = ${t - 32}$.`),
        etap(
          'Умножаем на дробь',
          `$t_C = \\dfrac{5}{9} \\cdot ${sk(t - 32)} = ${(5 * (t - 32)) / 9}$.`,
        ),
      ];
    },
    otvet: (p) => q(5 * (num(p, 't') - 32), 9),
    hints(p, s) {
      const t = num(p, 't');
      return [
        vopros('Чему равна скобка?', String(t - 32), [String(t + 32), String(32 - t)], s),
        vopros(
          'Чему равна температура по Цельсию?',
          `$${tq(q(5 * (t - 32), 9))}$`,
          [`$${tq(q(5 * t - 288, 9))}$`, `$${tq(q(9 * (t - 32), 5))}$`],
          s + 1,
          'Сначала скобка, потом умножение на $\\dfrac{5}{9}$.',
        ),
      ];
    },
    proverka(p) {
      return (num(p, 't') - 32) / 1.8;
    },
  },
]);

const P19 = prototip('P19', 'C', 'Количество теплоты', 30, [
  {
    gen(rng) {
      const t1 = rng.int(280, 600);
      return { c: rng.int(4, 18) * 50, m: rng.int(2, 12), t1, t2: t1 + rng.int(2, 12) };
    },
    text(p) {
      const [c, m, t1, t2] = [num(p, 'c'), num(p, 'm'), num(p, 't1'), num(p, 't2')];
      return `Количество теплоты (в джоулях), полученное однородным телом при нагревании, вычисляется по формуле $Q = cm(t_2 - t_1)$, где $c$ — удельная теплоёмкость (в $\\dfrac{\\text{Дж}}{\\text{кг} \\cdot \\text{К}}$), $m$ — масса тела (в килограммах), $t_1$ — начальная температура тела (в кельвинах), а $t_2$ — конечная температура тела (в кельвинах). Пользуясь этой формулой, найдите $Q$ (в джоулях), если $t_2 = ${t2}$ К, $c = ${c}$ $\\dfrac{\\text{Дж}}{\\text{кг} \\cdot \\text{К}}$, $m = ${m}$ кг и $t_1 = ${t1}$ К.`;
    },
    shagi(p) {
      const [c, m, t1, t2] = [num(p, 'c'), num(p, 'm'), num(p, 't1'), num(p, 't2')];
      return [
        etap('Разность температур', `$t_2 - t_1 = ${t2} - ${t1} = ${t2 - t1}$.`),
        etap('Перемножаем', `$Q = ${c} \\cdot ${m} \\cdot ${t2 - t1} = ${c * m * (t2 - t1)}$.`),
      ];
    },
    otvet: (p) => q(num(p, 'c') * num(p, 'm') * (num(p, 't2') - num(p, 't1'))),
    hints(p, s) {
      const [c, m, t1, t2] = [num(p, 'c'), num(p, 'm'), num(p, 't1'), num(p, 't2')];
      return [
        vopros(
          'Чему равна разность температур?',
          String(t2 - t1),
          [String(t2), String(t1 - t2)],
          s,
          'Из конечной вычитаем начальную.',
        ),
        vopros(
          'Чему равно $Q$?',
          String(c * m * (t2 - t1)),
          [String(c * m * t2), String(c * m + t2 - t1)],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return num(p, 'c') * num(p, 'm') * num(p, 't2') - num(p, 'c') * num(p, 'm') * num(p, 't1');
    },
  },
]);

const P20 = prototip('P20', 'C', 'Ускорение при движении по окружности', 30, [
  {
    gen(rng) {
      return { w: rng.int(2, 14), R: rng.int(1, 12) / 2 };
    },
    text(p) {
      return `Ускорение тела (в м/с$^2$) при равномерном движении по окружности можно вычислить по формуле $a = \\omega^2 R$, где $\\omega$ — угловая скорость вращения (в с$^{-1}$), а $R$ — радиус окружности (в метрах). Пользуясь этой формулой, найдите $a$ (в м/с$^2$), если $R = ${d(num(p, 'R'))}$ м и $\\omega = ${num(p, 'w')}$ с$^{-1}$.`;
    },
    shagi(p) {
      const [w, R] = [num(p, 'w'), num(p, 'R')];
      return [
        etap('Квадрат', `$\\omega^2 = ${w}^2 = ${w * w}$.`),
        etap('Умножаем', `$a = ${w * w} \\cdot ${d(R)} = ${tq(umn(q(w * w), qd(R)))}$.`),
      ];
    },
    otvet: (p) => umn(q(num(p, 'w') ** 2), qd(num(p, 'R'))),
    hints(p, s) {
      const [w, R] = [num(p, 'w'), num(p, 'R')];
      return [
        vopros(
          'Чему равно $\\omega^2$?',
          String(w * w),
          [String(2 * w), String(w)],
          s,
          'Возводим в квадрат, а не удваиваем.',
        ),
        vopros(
          'Чему равно $a$?',
          `$${tq(umn(q(w * w), qd(R)))}$`,
          [`$${tq(umn(q(2 * w), qd(R)))}$`, `$${tq(umn(q(w), qd(R)))}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return num(p, 'w') * (num(p, 'w') * num(p, 'R'));
    },
  },
]);

const P21 = prototip('P21', 'C', 'Работа и мощность тока', 40, [
  {
    gen(rng) {
      return { I: rng.int(2, 9), R: rng.int(2, 15), t: rng.int(2, 12) };
    },
    text(p) {
      return `Работа постоянного тока (в джоулях) вычисляется по формуле $A = I^2Rt$, где $I$ — сила тока (в амперах), $R$ — сопротивление (в омах), $t$ — время (в секундах). Пользуясь этой формулой, найдите $A$ (в джоулях), если $t = ${num(p, 't')}$ с, $I = ${num(p, 'I')}$ А и $R = ${num(p, 'R')}$ Ом.`;
    },
    shagi(p) {
      const [I, R, t] = [num(p, 'I'), num(p, 'R'), num(p, 't')];
      return [
        etap('Квадрат силы тока', `$I^2 = ${I}^2 = ${I * I}$.`),
        etap('Перемножаем', `$A = ${I * I} \\cdot ${R} \\cdot ${t} = ${I * I * R * t}$.`),
      ];
    },
    otvet: (p) => q(num(p, 'I') ** 2 * num(p, 'R') * num(p, 't')),
    hints(p, s) {
      const [I, R, t] = [num(p, 'I'), num(p, 'R'), num(p, 't')];
      return [
        vopros('Чему равно $I^2$?', String(I * I), [String(2 * I), String(I)], s),
        vopros(
          'Чему равно $A$?',
          String(I * I * R * t),
          [String(I * R * t), String(2 * I * R * t)],
          s + 1,
          'Силу тока сначала возводим в квадрат.',
        ),
      ];
    },
    proverka(p) {
      return num(p, 'I') * num(p, 'R') * num(p, 'I') * num(p, 't');
    },
  },
  {
    gen(rng) {
      return podobrat(
        () => ({ U: rng.int(4, 40), R: rng.int(2, 25) }),
        ({ U, R }) => konech(q(U * U, R)),
      );
    },
    text(p) {
      return `Мощность постоянного тока (в ваттах) вычисляется по формуле $P = \\dfrac{U^2}{R}$, где $U$ — напряжение (в вольтах), $R$ — сопротивление (в омах). Пользуясь этой формулой, найдите $P$ (в ваттах), если $R = ${num(p, 'R')}$ Ом и $U = ${num(p, 'U')}$ В.`;
    },
    shagi(p) {
      const [U, R] = [num(p, 'U'), num(p, 'R')];
      return [
        etap('Квадрат напряжения', `$U^2 = ${U}^2 = ${U * U}$.`),
        etap('Делим', `$P = \\dfrac{${U * U}}{${R}} = ${tq(q(U * U, R))}$.`),
      ];
    },
    otvet: (p) => q(num(p, 'U') ** 2, num(p, 'R')),
    hints(p, s) {
      const [U, R] = [num(p, 'U'), num(p, 'R')];
      return [
        vopros('Чему равно $U^2$?', String(U * U), [String(2 * U), String(U)], s),
        vopros(
          'Чему равно $P$?',
          `$${tq(q(U * U, R))}$`,
          [`$${tq(q(U, R))}$`, `$${tq(q(R * R, U))}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return (num(p, 'U') / num(p, 'R')) * num(p, 'U');
    },
  },
  {
    gen(rng) {
      return podobrat(
        () => ({ U: rng.int(3, 30), R: rng.int(2, 20), t: rng.int(2, 12) }),
        ({ U, R, t }) => konech(q(U * U * t, R)),
      );
    },
    text(p) {
      return `Работа постоянного тока (в джоулях) вычисляется по формуле $A = \\dfrac{U^2t}{R}$, где $U$ — напряжение (в вольтах), $R$ — сопротивление (в омах), $t$ — время (в секундах). Пользуясь этой формулой, найдите $A$ (в джоулях), если $t = ${num(p, 't')}$ с, $U = ${num(p, 'U')}$ В и $R = ${num(p, 'R')}$ Ом.`;
    },
    shagi(p) {
      const [U, R, t] = [num(p, 'U'), num(p, 'R'), num(p, 't')];
      return [
        etap('Числитель', `$U^2t = ${U * U} \\cdot ${t} = ${U * U * t}$.`),
        etap('Делим', `$A = \\dfrac{${U * U * t}}{${R}} = ${tq(q(U * U * t, R))}$.`),
      ];
    },
    otvet: (p) => q(num(p, 'U') ** 2 * num(p, 't'), num(p, 'R')),
    hints(p, s) {
      const [U, R, t] = [num(p, 'U'), num(p, 'R'), num(p, 't')];
      return [
        vopros(
          'Чему равен числитель $U^2t$?',
          String(U * U * t),
          [String(U * t), String(2 * U * t)],
          s,
        ),
        vopros(
          'Чему равно $A$?',
          `$${tq(q(U * U * t, R))}$`,
          [`$${tq(q(U * U * R, t))}$`, `$${tq(q(U * t, R))}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return (num(p, 'U') * num(p, 'U')) / (num(p, 'R') / num(p, 't'));
    },
  },
  {
    gen(rng) {
      return { I: rng.int(3, 19) / 2, R: rng.int(2, 20) };
    },
    text(p) {
      return `Мощность постоянного тока (в ваттах) вычисляется по формуле $P = I^2R$, где $I$ — сила тока (в амперах), $R$ — сопротивление (в омах). Пользуясь этой формулой, найдите $P$ (в ваттах), если $R = ${num(p, 'R')}$ Ом и $I = ${d(num(p, 'I'))}$ А.`;
    },
    shagi(p) {
      const [I, R] = [num(p, 'I'), num(p, 'R')];
      const I2 = umn(qd(I), qd(I));
      return [
        etap('Квадрат силы тока', `$I^2 = ${d(I)}^2 = ${tq(I2)}$.`),
        etap('Умножаем', `$P = ${tq(I2)} \\cdot ${R} = ${tq(umn(I2, q(R)))}$.`),
      ];
    },
    otvet: (p) => umn(umn(qd(num(p, 'I')), qd(num(p, 'I'))), q(num(p, 'R'))),
    hints(p, s) {
      const [I, R] = [num(p, 'I'), num(p, 'R')];
      const I2 = umn(qd(I), qd(I));
      return [
        vopros(
          'Чему равно $I^2$?',
          `$${tq(I2)}$`,
          [`$${tq(umn(q(2), qd(I)))}$`, `$${tq(qd(I))}$`],
          s,
        ),
        vopros(
          'Чему равно $P$?',
          `$${tq(umn(I2, q(R)))}$`,
          [`$${tq(umn(qd(I), q(R)))}$`, `$${tq(umn(umn(q(2), qd(I)), q(R)))}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return num(p, 'I') * num(p, 'I') * num(p, 'R');
    },
  },
]);

/** Степень десяти в TeX: 5·10⁻⁴ → «5 \cdot 10^{-4}». */
const st10 = (m: number, k: number): string => (m === 1 ? `10^{${k}}` : `${m} \\cdot 10^{${k}}`);

const P22 = prototip('P22', 'C', 'Энергия тела и конденсатора', 40, [
  {
    gen(rng) {
      return { m: rng.int(2, 20), v: rng.int(2, 15) };
    },
    text(p) {
      return `Кинетическая энергия тела (в джоулях) вычисляется по формуле $E = \\dfrac{mv^2}{2}$, где $m$ — масса тела (в килограммах), а $v$ — его скорость (в м/с). Пользуясь этой формулой, найдите $E$ (в джоулях), если $v = ${num(p, 'v')}$ м/с и $m = ${num(p, 'm')}$ кг.`;
    },
    shagi(p) {
      const [m, v] = [num(p, 'm'), num(p, 'v')];
      return [
        etap('Квадрат скорости', `$v^2 = ${v}^2 = ${v * v}$.`),
        etap(
          'Считаем',
          `$E = \\dfrac{${m} \\cdot ${v * v}}{2} = \\dfrac{${m * v * v}}{2} = ${tq(q(m * v * v, 2))}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'm') * num(p, 'v') ** 2, 2),
    hints(p, s) {
      const [m, v] = [num(p, 'm'), num(p, 'v')];
      return [
        vopros('Чему равно $v^2$?', String(v * v), [String(2 * v), String(v)], s),
        vopros(
          'Чему равно $E$?',
          `$${tq(q(m * v * v, 2))}$`,
          [`$${m * v * v}$`, `$${tq(q(m * v, 2))}$`],
          s + 1,
          'Не забудь разделить на 2.',
        ),
      ];
    },
    proverka(p) {
      return (num(p, 'm') / 2) * num(p, 'v') * num(p, 'v');
    },
  },
  {
    gen(rng) {
      return {
        c: rng.pick([1, 2, 4, 5]),
        k: rng.pick([-4, -5, -6]),
        U: rng.int(5, 40) * rng.pick([1, 10]),
      };
    },
    text(p) {
      const [c, k, U] = [num(p, 'c'), num(p, 'k'), num(p, 'U')];
      return `Энергия заряженного конденсатора $W$ (в Дж) вычисляется по формуле $W = \\dfrac{CU^2}{2}$, где $C$ — ёмкость конденсатора (в Ф), а $U$ — разность потенциалов на обкладках конденсатора (в В). Найдите $W$ (в Дж), если $C = ${st10(c, k)}$ Ф и $U = ${U}$ В.`;
    },
    shagi(p) {
      const [c, k, U] = [num(p, 'c'), num(p, 'k'), num(p, 'U')];
      const C = q(c, 10 ** -k);
      return [
        etap('Ёмкость десятичной дробью', `$C = ${st10(c, k)} = ${tq(C)}$.`),
        etap('Квадрат напряжения', `$U^2 = ${U}^2 = ${U * U}$.`),
        etap('Считаем', `$W = \\dfrac{${tq(C)} \\cdot ${U * U}}{2} = ${tq(umn(C, q(U * U, 2)))}$.`),
      ];
    },
    otvet: (p) => umn(q(num(p, 'c'), 10 ** -num(p, 'k')), q(num(p, 'U') ** 2, 2)),
    hints(p, s) {
      const [c, k, U] = [num(p, 'c'), num(p, 'k'), num(p, 'U')];
      const C = q(c, 10 ** -k);
      return [
        vopros(
          `Чему равно $${st10(c, k)}$?`,
          `$${tq(C)}$`,
          [`$${tq(q(c, 10 ** (-k - 1)))}$`, `$${tq(q(c * 10, 10 ** -k))}$`],
          s,
          `$10^{${k}}$ — это ${-k} ${slovo(-k, ['знак', 'знака', 'знаков'])} после запятой.`,
        ),
        vopros(
          'Чему равно $W$?',
          `$${tq(umn(C, q(U * U, 2)))}$`,
          [`$${tq(umn(C, q(U * U)))}$`, `$${tq(umn(C, q(U, 2)))}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return (num(p, 'c') * 10 ** num(p, 'k') * num(p, 'U') * num(p, 'U')) / 2;
    },
  },
  {
    gen(rng) {
      return podobrat(
        () => ({ qq: rng.int(1, 12), c: rng.pick([1, 2, 4, 5]), k: rng.pick([-4, -5]) }),
        ({ qq, c, k }) => konech(q(qq * qq * 10 ** -k, 2 * c * 10000)),
      );
    },
    text(p) {
      const [qq, c, k] = [num(p, 'qq'), num(p, 'c'), num(p, 'k')];
      return `Энергия заряженного конденсатора $W$ (в Дж) вычисляется по формуле $W = \\dfrac{q^2}{2C}$, где $C$ — ёмкость конденсатора (в Ф), а $q$ — заряд на одной обкладке конденсатора (в Кл). Найдите $W$ (в Дж), если $C = ${st10(c, k)}$ Ф и $q = ${tq(q(qq, 100))}$ Кл.`;
    },
    shagi(p) {
      const [qq, c, k] = [num(p, 'qq'), num(p, 'c'), num(p, 'k')];
      const Q2 = q(qq * qq, 10000);
      const C2 = q(2 * c, 10 ** -k);
      return [
        etap('Квадрат заряда', `$q^2 = ${tq(q(qq, 100))}^2 = ${tq(Q2)}$.`),
        etap('Знаменатель', `$2C = 2 \\cdot ${st10(c, k)} = ${tq(C2)}$.`),
        etap('Делим', `$W = \\dfrac{${tq(Q2)}}{${tq(C2)}} = ${tq(del(Q2, C2))}$.`),
      ];
    },
    otvet: (p) => del(q(num(p, 'qq') ** 2, 10000), q(2 * num(p, 'c'), 10 ** -num(p, 'k'))),
    hints(p, s) {
      const [qq, c, k] = [num(p, 'qq'), num(p, 'c'), num(p, 'k')];
      const Q2 = q(qq * qq, 10000);
      const C2 = q(2 * c, 10 ** -k);
      return [
        vopros(
          `Чему равно $${tq(q(qq, 100))}^2$?`,
          `$${tq(Q2)}$`,
          [`$${tq(q(qq * qq, 100))}$`, `$${tq(q(2 * qq, 100))}$`],
          s,
          'При возведении в квадрат знаков после запятой становится вдвое больше.',
        ),
        vopros(
          'Чему равно $W$?',
          `$${tq(del(Q2, C2))}$`,
          [`$${tq(del(Q2, q(c, 10 ** -k)))}$`, `$${tq(del(q(qq, 100), C2))}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      const qz = num(p, 'qq') / 100;
      return (qz * qz) / 2 / (num(p, 'c') * 10 ** num(p, 'k'));
    },
  },
]);

const P23 = prototip('P23', 'C', 'Скорость падающего камня', 24, [
  {
    gen(rng) {
      /* g = 9,8: при h = 2,5k² скорость v = 7k; g = 10: h = v²/20. */
      if (rng.int(0, 1) === 0) {
        const k = rng.int(1, 8);
        return { g: 98, h: (5 * k * k) / 2 };
      }
      const v = 2 * rng.int(2, 20);
      return { g: 100, h: (v * v) / 20 };
    },
    text(p) {
      return `Скорость камня (в м/с), падающего с высоты $h$ (в м), в момент удара о землю можно найти по формуле $v = \\sqrt{2gh}$. Найдите скорость (в м/с), с которой ударится о землю камень, падающий с высоты $${d(num(p, 'h'))}$ м. Считайте, что ускорение свободного падения $g$ равно $${d(num(p, 'g') / 10)}$ м/с$^2$.`;
    },
    shagi(p) {
      const [g, h] = [num(p, 'g') / 10, num(p, 'h')];
      const x = umn(umn(q(2), qd(g)), qd(h));
      return [
        etap('Под корнем', `$2gh = 2 \\cdot ${d(g)} \\cdot ${d(h)} = ${tq(x)}$.`),
        etap('Извлекаем корень', `$v = \\sqrt{${tq(x)}} = ${tq(koren(x))}$.`),
      ];
    },
    otvet: (p) => koren(umn(umn(q(2), qd(num(p, 'g') / 10)), qd(num(p, 'h')))),
    hints(p, s) {
      const [g, h] = [num(p, 'g') / 10, num(p, 'h')];
      const x = umn(umn(q(2), qd(g)), qd(h));
      return [
        vopros(
          'Чему равно $2gh$?',
          `$${tq(x)}$`,
          [`$${tq(umn(qd(g), qd(h)))}$`, `$${tq(plus(q(2), umn(qd(g), qd(h))))}$`],
          s,
        ),
        vopros(
          'Чему равна скорость?',
          `$${tq(koren(x))}$`,
          [`$${tq(x)}$`, `$${tq(del(x, q(2)))}$`],
          s + 1,
          'Осталось извлечь корень.',
        ),
      ];
    },
    proverka(p) {
      /* Перебор: ищем скорость, квадрат которой равен 2gh. */
      const x = 2 * (num(p, 'g') / 10) * num(p, 'h');
      for (let v = 1; v <= 200; v += 1) if (Math.abs(v * v - x) < 1e-6) return v;
      return Math.sqrt(x) + 0.123456;
    },
  },
]);

/* ══ Группа D. Выразить неизвестную ══════════════════════════════ */

const P24 = prototip('P24', 'D', 'Выразить из формулы площади или объёма', 50, [
  {
    /* R = a / (2 sin α) → a = 2R sin α. */
    gen(rng) {
      return podobrat(
        () => {
          const [m, n] = rng.pick(SINUSY);
          return { R: rng.int(2, 30), m, n };
        },
        ({ R, m, n }) => (2 * R * m) % n === 0,
      );
    },
    text(p) {
      const [R, m, n] = [num(p, 'R'), num(p, 'm'), num(p, 'n')];
      return `Радиус окружности, описанной около треугольника, можно вычислить по формуле $R = \\dfrac{a}{2\\sin\\alpha}$, где $a$ — сторона, а $\\alpha$ — противолежащий ей угол треугольника. Пользуясь этой формулой, найдите $a$, если $R = ${R}$ и $\\sin\\alpha = ${sinTex(m, n)}$.`;
    },
    shagi(p) {
      const [R, m, n] = [num(p, 'R'), num(p, 'm'), num(p, 'n')];
      return [
        etap('Выражаем $a$', 'Умножаем обе части на $2\\sin\\alpha$: $a = 2R\\sin\\alpha$.'),
        etap('Подставляем', `$a = 2 \\cdot ${R} \\cdot ${sinTex(m, n)} = ${tq(q(2 * R * m, n))}$.`),
      ];
    },
    otvet: (p) => q(2 * num(p, 'R') * num(p, 'm'), num(p, 'n')),
    hints(p, s) {
      const [R, m, n] = [num(p, 'R'), num(p, 'm'), num(p, 'n')];
      return [
        vopros(
          'Как выразить $a$?',
          '$a = 2R\\sin\\alpha$',
          ['$a = \\dfrac{R}{2\\sin\\alpha}$', '$a = \\dfrac{2\\sin\\alpha}{R}$'],
          s,
        ),
        vopros(
          'Чему равно $a$?',
          `$${tq(q(2 * R * m, n))}$`,
          [`$${tq(q(R * m, n))}$`, `$${tq(q(R * n, 2 * m))}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      /* Подбор: a, при котором формула даёт R. */
      const sin = num(p, 'm') / num(p, 'n');
      const R = num(p, 'R');
      for (let a10 = 1; a10 <= 20000; a10 += 1)
        if (Math.abs(a10 / 10 / (2 * sin) - R) < 1e-9) return a10 / 10;
      return R * 2 * sin;
    },
  },
  {
    /* V = abc → a = V / (bc). */
    gen(rng) {
      return podobrat(
        () => ({ a: rng.int(2, 15), b: rng.int(2, 9), c: rng.int(5, 19) / 2 }),
        ({ a, b, c }) => Number.isInteger(a * b * c) && b !== c,
      );
    },
    text(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return `Объём прямоугольного параллелепипеда вычисляется по формуле $V = abc$, где $a$, $b$ и $c$ — длины трёх его рёбер, выходящих из одной вершины. Пользуясь этой формулой, найдите $a$, если $V = ${a * b * c}$, $b = ${b}$ и $c = ${d(c)}$.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return [
        etap('Выражаем $a$', 'Делим обе части на $bc$: $a = \\dfrac{V}{bc}$.'),
        etap(
          'Подставляем',
          `$bc = ${b} \\cdot ${d(c)} = ${d(b * c)}$, $a = \\dfrac{${a * b * c}}{${d(b * c)}} = ${a}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'a')),
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return [
        vopros('Как выразить $a$?', '$a = \\dfrac{V}{bc}$', ['$a = Vbc$', '$a = V - bc$'], s),
        vopros('Чему равно $bc$?', `$${d(b * c)}$`, [`$${d(b + c)}$`, `$${d(a * b * c)}$`], s + 1),
      ];
    },
    proverka(p) {
      const V = num(p, 'a') * num(p, 'b') * num(p, 'c');
      return V / num(p, 'c') / num(p, 'b');
    },
  },
  {
    /* S = abc / (4R) → b = 4RS / (ac). */
    gen(rng) {
      const [a, b, c] = vzyat(rng, GERON) as [number, number, number];
      return { a, b, c };
    },
    text(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const S = ploshchadGerona(a, b, c);
      const R = q(a * b * c, 4 * S);
      return `Площадь треугольника можно вычислить по формуле $S = \\dfrac{abc}{4R}$, где $a$, $b$ и $c$ — стороны треугольника, а $R$ — радиус окружности, описанной около этого треугольника. Пользуясь этой формулой, найдите $b$, если $a = ${a}$, $c = ${c}$, $S = ${S}$ и $R = ${konech(R) ? tq(R) : fr(R[0], R[1])}$.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const S = ploshchadGerona(a, b, c);
      const R = q(a * b * c, 4 * S);
      const R4 = umn(q(4), R);
      return [
        etap('Выражаем $b$', 'Умножаем обе части на $4R$ и делим на $ac$: $b = \\dfrac{4RS}{ac}$.'),
        etap(
          'Подставляем',
          `$4RS = ${tq(R4)} \\cdot ${S} = ${tq(umn(R4, q(S)))}$, $ac = ${a} \\cdot ${c} = ${a * c}$.`,
          `$b = \\dfrac{${tq(umn(R4, q(S)))}}{${a * c}} = ${b}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'b')),
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return [
        vopros(
          'Как выразить $b$?',
          '$b = \\dfrac{4RS}{ac}$',
          ['$b = \\dfrac{ac}{4RS}$', '$b = 4RSac$'],
          s,
        ),
        vopros('Чему равно $ac$?', String(a * c), [String(a + c), String(a * b * c)], s + 1),
      ];
    },
    proverka(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const S = ploshchadKoord(a, b, c);
      const R = (a * b * c) / (4 * S);
      return (4 * R * S) / (a * c);
    },
  },
  {
    /* S = ½ d₁ d₂ sin α → d₂ = 2S / (d₁ sin α). */
    gen(rng) {
      return podobrat(
        () => {
          const [m, n] = rng.pick(SINUSY);
          return { d1: rng.int(3, 20), d2: rng.int(3, 20), m, n };
        },
        ({ d1, d2, m, n }) => d1 !== d2 && konech(q(d1 * d2 * m, 2 * n)),
      );
    },
    text(p) {
      const [d1, d2, m, n] = [num(p, 'd1'), num(p, 'd2'), num(p, 'm'), num(p, 'n')];
      return `Площадь четырёхугольника можно вычислить по формуле $S = \\dfrac{d_1 d_2 \\sin\\alpha}{2}$, где $d_1$ и $d_2$ — длины диагоналей четырёхугольника, $\\alpha$ — угол между диагоналями. Пользуясь этой формулой, найдите длину диагонали $d_2$, если $d_1 = ${d1}$, $\\sin\\alpha = ${sinTex(m, n)}$, а $S = ${tq(q(d1 * d2 * m, 2 * n))}$.`;
    },
    shagi(p) {
      const [d1, d2, m, n] = [num(p, 'd1'), num(p, 'd2'), num(p, 'm'), num(p, 'n')];
      const S = q(d1 * d2 * m, 2 * n);
      return [
        etap('Выражаем $d_2$', '$d_2 = \\dfrac{2S}{d_1 \\sin\\alpha}$.'),
        etap(
          'Подставляем',
          `$2S = ${tq(umn(q(2), S))}$, $d_1\\sin\\alpha = ${d1} \\cdot ${sinTex(m, n)} = ${tq(q(d1 * m, n))}$.`,
          `$d_2 = ${tq(umn(q(2), S))} : ${tq(q(d1 * m, n))} = ${d2}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'd2')),
    hints(p, s) {
      const [d1, d2, m, n] = [num(p, 'd1'), num(p, 'd2'), num(p, 'm'), num(p, 'n')];
      const S = q(d1 * d2 * m, 2 * n);
      return [
        vopros(
          'Как выразить $d_2$?',
          '$d_2 = \\dfrac{2S}{d_1 \\sin\\alpha}$',
          ['$d_2 = \\dfrac{S}{2d_1 \\sin\\alpha}$', '$d_2 = 2Sd_1\\sin\\alpha$'],
          s,
        ),
        vopros(
          'Чему равно $2S$?',
          `$${tq(umn(q(2), S))}$`,
          [`$${tq(del(S, q(2)))}$`, `$${tq(plus(S, q(2)))}$`],
          s + 1,
          'Из-за деления на 2 в формуле площадь удваиваем.',
        ),
      ];
    },
    proverka(p) {
      const [d1, d2, m, n] = [num(p, 'd1'), num(p, 'd2'), num(p, 'm'), num(p, 'n')];
      const S = (d1 * d2 * m) / n / 2;
      return S / ((d1 * m) / n / 2);
    },
  },
  {
    /* S = ½ bc sin α → sin α = 2S / (bc). */
    gen(rng) {
      return podobrat(
        () => {
          const [m, n] = rng.pick(SINUSY);
          return { b: rng.int(3, 20), c: rng.int(3, 20), m, n };
        },
        ({ b, c, m, n }) => b !== c && konech(q(m, n)) && konech(q(b * c * m, 2 * n)),
      );
    },
    text(p) {
      const [b, c, m, n] = [num(p, 'b'), num(p, 'c'), num(p, 'm'), num(p, 'n')];
      return `Площадь треугольника вычисляется по формуле $S = \\dfrac{1}{2}bc\\sin\\alpha$, где $b$ и $c$ — две стороны треугольника, а $\\alpha$ — угол между ними. Пользуясь этой формулой, найдите величину $\\sin\\alpha$, если $b = ${b}$, $c = ${c}$ и $S = ${tq(q(b * c * m, 2 * n))}$.`;
    },
    shagi(p) {
      const [b, c, m, n] = [num(p, 'b'), num(p, 'c'), num(p, 'm'), num(p, 'n')];
      const S = q(b * c * m, 2 * n);
      return [
        etap('Выражаем синус', '$\\sin\\alpha = \\dfrac{2S}{bc}$.'),
        etap(
          'Подставляем',
          `$\\sin\\alpha = \\dfrac{2 \\cdot ${tq(S)}}{${b} \\cdot ${c}} = \\dfrac{${tq(umn(q(2), S))}}{${b * c}} = ${tq(q(m, n))}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'm'), num(p, 'n')),
    hints(p, s) {
      const [b, c, m, n] = [num(p, 'b'), num(p, 'c'), num(p, 'm'), num(p, 'n')];
      const S = q(b * c * m, 2 * n);
      return [
        vopros(
          'Как выразить $\\sin\\alpha$?',
          '$\\sin\\alpha = \\dfrac{2S}{bc}$',
          ['$\\sin\\alpha = \\dfrac{S}{2bc}$', '$\\sin\\alpha = \\dfrac{bc}{2S}$'],
          s,
        ),
        vopros(
          'Чему равен $\\sin\\alpha$?',
          `$${tq(q(m, n))}$`,
          [`$${tq(del(S, q(b * c)))}$`, `$${tq(q(2 * m, n))}$`],
          s + 1,
          'Синус не может быть больше 1.',
        ),
      ];
    },
    proverka(p) {
      const [b, c, m, n] = [num(p, 'b'), num(p, 'c'), num(p, 'm'), num(p, 'n')];
      return ((b * c * m) / n / 2 / b / c) * 2;
    },
  },
]);

const P25 = prototip('P25', 'D', 'Выразить сторону, угол или число углов', 50, [
  {
    /* r = (a + b − c)/2 → c = a + b − 2r. */
    gen(rng) {
      const t = rng.pick(PIFAGOR) as [number, number, number];
      return { a: t[0], b: t[1], c: t[2] };
    },
    text(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return `Радиус вписанной в прямоугольный треугольник окружности вычисляется по формуле $r = \\dfrac{a + b - c}{2}$, где $a$ и $b$ — катеты, а $c$ — гипотенуза. Пользуясь этой формулой, найдите $c$, если $a = ${a}$, $b = ${b}$ и $r = ${tq(q(a + b - c, 2))}$.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const r = q(a + b - c, 2);
      return [
        etap('Выражаем $c$', '$2r = a + b - c$, значит, $c = a + b - 2r$.'),
        etap(
          'Подставляем',
          `$c = ${a} + ${b} - 2 \\cdot ${tq(r)} = ${a + b} - ${a + b - c} = ${c}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'c')),
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return [
        vopros(
          'Как выразить $c$?',
          '$c = a + b - 2r$',
          ['$c = a + b - r$', '$c = 2r - a - b$'],
          s,
          'Сначала умножаем обе части на 2.',
        ),
        vopros(
          'Чему равно $c$?',
          String(c),
          [String(a + b - (a + b - c) / 2), String(a + b + c)].map((x) => x.replace('.', ',')),
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return Math.hypot(num(p, 'a'), num(p, 'b'));
    },
  },
  {
    /* S = (a + b + c) r / 2 → b = 2S/r − a − c. */
    gen(rng) {
      const [a, b, c] = vzyat(rng, GERON_R) as [number, number, number];
      return { a, b, c };
    },
    text(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const S = ploshchadGerona(a, b, c);
      return `Площадь треугольника можно вычислить по формуле $S = \\dfrac{(a + b + c)r}{2}$, где $a$, $b$ и $c$ — стороны треугольника, а $r$ — радиус окружности, вписанной в этот треугольник. Пользуясь этой формулой, найдите $b$, если $a = ${a}$, $c = ${c}$, $S = ${S}$ и $r = ${tq(q(2 * S, a + b + c))}$.`;
    },
    shagi(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const S = ploshchadGerona(a, b, c);
      const r = q(2 * S, a + b + c);
      return [
        etap(
          'Периметр',
          `$a + b + c = \\dfrac{2S}{r} = \\dfrac{${2 * S}}{${tq(r)}} = ${a + b + c}$.`,
        ),
        etap('Выражаем $b$', `$b = ${a + b + c} - ${a} - ${c} = ${b}$.`),
      ];
    },
    otvet: (p) => q(num(p, 'b')),
    hints(p, s) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      return [
        vopros(
          'Чему равен периметр?',
          String(a + b + c),
          [String((a + b + c) / 2).replace('.', ','), String(2 * (a + b + c))],
          s,
          'Периметр $= \\dfrac{2S}{r}$.',
        ),
        vopros(
          'Чему равно $b$?',
          String(b),
          [String(a + b + c - a), String(a + b + c + a + c)],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
      const S = ploshchadKoord(a, b, c);
      const r = (2 * S) / (a + b + c);
      return (2 * S) / r - a - c;
    },
  },
  {
    /* Σ = (n − 2)π → n = Σ/π + 2. */
    gen(rng) {
      return { n: rng.int(5, 40) };
    },
    text(p) {
      return `Сумма углов выпуклого многоугольника вычисляется по формуле $\\Sigma = (n - 2)\\pi$, где $n$ — количество его углов. Пользуясь этой формулой, найдите $n$, если $\\Sigma = ${num(p, 'n') - 2}\\pi$.`;
    },
    shagi(p) {
      const n = num(p, 'n');
      return [
        etap('Сравниваем', `$(n - 2)\\pi = ${n - 2}\\pi$, значит, $n - 2 = ${n - 2}$.`),
        etap('Находим $n$', `$n = ${n - 2} + 2 = ${n}$.`),
      ];
    },
    otvet: (p) => q(num(p, 'n')),
    hints(p, s) {
      const n = num(p, 'n');
      return [
        vopros('Чему равно $n - 2$?', String(n - 2), [String(n), String(n - 4)], s),
        vopros(
          'Чему равно $n$?',
          String(n),
          [String(n - 4), String(n - 2)],
          s + 1,
          'К найденному числу прибавляем 2.',
        ),
      ];
    },
    proverka(p) {
      /* Перебор: сумма углов n-угольника в градусах. */
      for (let n = 3; n < 100; n += 1) if ((n - 2) * 180 === (num(p, 'n') - 2) * 180) return n;
      return -1;
    },
  },
  {
    /* Теорема синусов: a / sin α = b / sin β → sin β = b sin α / a. */
    gen(rng) {
      return podobrat(
        () => {
          const [m, n] = rng.pick(SINUSY);
          return { a: rng.int(5, 60), b: rng.int(5, 60), m, n };
        },
        ({ a, b, m, n }) => a !== b && korotkaya(q(b * m, a * n), 3) && b * m < a * n,
      );
    },
    text(p) {
      const [a, b, m, n] = [num(p, 'a'), num(p, 'b'), num(p, 'm'), num(p, 'n')];
      return `Теорему синусов можно записать в виде $\\dfrac{a}{\\sin\\alpha} = \\dfrac{b}{\\sin\\beta}$, где $a$ и $b$ — две стороны треугольника, а $\\alpha$ и $\\beta$ — углы треугольника, лежащие против них соответственно. Пользуясь этой формулой, найдите величину $\\sin\\beta$, если $a = ${a}$, $b = ${b}$ и $\\sin\\alpha = ${sinTex(m, n)}$.`;
    },
    shagi(p) {
      const [a, b, m, n] = [num(p, 'a'), num(p, 'b'), num(p, 'm'), num(p, 'n')];
      return [
        etap(
          'Выражаем $\\sin\\beta$',
          'По свойству пропорции: $\\sin\\beta = \\dfrac{b\\sin\\alpha}{a}$.',
        ),
        etap(
          'Подставляем',
          `$\\sin\\beta = \\dfrac{${b} \\cdot ${sinTex(m, n)}}{${a}} = \\dfrac{${tq(q(b * m, n))}}{${a}} = ${tq(q(b * m, a * n))}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'b') * num(p, 'm'), num(p, 'a') * num(p, 'n')),
    hints(p, s) {
      const [a, b, m, n] = [num(p, 'a'), num(p, 'b'), num(p, 'm'), num(p, 'n')];
      return [
        vopros(
          'Как выразить $\\sin\\beta$?',
          '$\\sin\\beta = \\dfrac{b\\sin\\alpha}{a}$',
          [
            '$\\sin\\beta = \\dfrac{a\\sin\\alpha}{b}$',
            '$\\sin\\beta = \\dfrac{ab}{\\sin\\alpha}$',
          ],
          s,
        ),
        vopros(
          'Чему равен $\\sin\\beta$?',
          `$${tq(q(b * m, a * n))}$`,
          [`$${tq(q(a * m, b * n))}$`, `$${tq(q(b * n, a * m))}$`],
          s + 1,
          'Синус не больше 1 — это проверка ответа.',
        ),
      ];
    },
    proverka(p) {
      const [a, b, m, n] = [num(p, 'a'), num(p, 'b'), num(p, 'm'), num(p, 'n')];
      /* Отношение сторона/синус одно и то же: b / sin β = a / sin α. */
      const k = a / (m / n);
      return b / k;
    },
  },
  {
    /* Теорема синусов: a = b sin α / sin β. */
    gen(rng) {
      return podobrat(
        () => {
          const [m1, n1] = rng.pick(SINUSY);
          const [m2, n2] = rng.pick(SINUSY);
          return { b: rng.int(3, 40), m1, n1, m2, n2 };
        },
        ({ b, m1, n1, m2, n2 }) =>
          (m1 !== m2 || n1 !== n2) && korotkaya(q(b * m1 * n2, n1 * m2), 2),
      );
    },
    text(p) {
      const [b, m1, n1, m2, n2] = [
        num(p, 'b'),
        num(p, 'm1'),
        num(p, 'n1'),
        num(p, 'm2'),
        num(p, 'n2'),
      ];
      return `Теорему синусов можно записать в виде $\\dfrac{a}{\\sin\\alpha} = \\dfrac{b}{\\sin\\beta}$, где $a$ и $b$ — две стороны треугольника, а $\\alpha$ и $\\beta$ — углы треугольника, лежащие против них соответственно. Пользуясь этой формулой, найдите $a$, если $b = ${b}$, $\\sin\\alpha = ${sinTex(m1, n1)}$ и $\\sin\\beta = ${sinTex(m2, n2)}$.`;
    },
    shagi(p) {
      const [b, m1, n1, m2, n2] = [
        num(p, 'b'),
        num(p, 'm1'),
        num(p, 'n1'),
        num(p, 'm2'),
        num(p, 'n2'),
      ];
      return [
        etap('Выражаем $a$', '$a = \\dfrac{b\\sin\\alpha}{\\sin\\beta}$.'),
        etap(
          'Подставляем',
          `$b\\sin\\alpha = ${b} \\cdot ${sinTex(m1, n1)} = ${tq(q(b * m1, n1))}$.`,
          `$a = ${tq(q(b * m1, n1))} : ${sinTex(m2, n2)} = ${tq(q(b * m1, n1))} \\cdot ${fr(n2, m2)} = ${tq(q(b * m1 * n2, n1 * m2))}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'b') * num(p, 'm1') * num(p, 'n2'), num(p, 'n1') * num(p, 'm2')),
    hints(p, s) {
      const [b, m1, n1, m2, n2] = [
        num(p, 'b'),
        num(p, 'm1'),
        num(p, 'n1'),
        num(p, 'm2'),
        num(p, 'n2'),
      ];
      return [
        vopros(
          'Как выразить $a$?',
          '$a = \\dfrac{b\\sin\\alpha}{\\sin\\beta}$',
          ['$a = \\dfrac{b\\sin\\beta}{\\sin\\alpha}$', '$a = b\\sin\\alpha\\sin\\beta$'],
          s,
        ),
        vopros(
          'Чему равно $a$?',
          `$${tq(q(b * m1 * n2, n1 * m2))}$`,
          [`$${tq(q(b * m2 * n1, n2 * m1))}$`, `$${tq(q(b * m1 * m2, n1 * n2))}$`],
          s + 1,
          'Делить на дробь — умножать на перевёрнутую.',
        ),
      ];
    },
    proverka(p) {
      const [b, m1, n1, m2, n2] = [
        num(p, 'b'),
        num(p, 'm1'),
        num(p, 'n1'),
        num(p, 'm2'),
        num(p, 'n2'),
      ];
      return (b / (m2 / n2)) * (m1 / n1);
    },
  },
]);

const P26 = prototip('P26', 'D', 'Выразить из физической формулы', 50, [
  {
    /* F = kx → x = F / k. */
    gen(rng) {
      return podobrat(
        () => ({ k: rng.int(2, 40), x: rng.int(1, 40) / rng.pick([1, 2, 4, 5, 10]) }),
        ({ k, x }) => Number.isInteger(k * x) && x > 0,
      );
    },
    text(p) {
      const [k, x] = [num(p, 'k'), num(p, 'x')];
      return `Закон Гука можно записать в виде $F = kx$, где $F$ — сила (в ньютонах), с которой растягивают пружину, $x$ — абсолютное удлинение пружины (в метрах), а $k$ — коэффициент упругости. Пользуясь этой формулой, найдите $x$ (в метрах), если $F = ${k * x}$ Н и $k = ${k}$ Н/м.`;
    },
    shagi(p) {
      const [k, x] = [num(p, 'k'), num(p, 'x')];
      return [
        etap('Выражаем $x$', 'Делим обе части на $k$: $x = \\dfrac{F}{k}$.'),
        etap('Подставляем', `$x = \\dfrac{${k * x}}{${k}} = ${tq(q(k * x * 1000, k * 1000))}$.`),
      ];
    },
    otvet: (p) => del(qd(num(p, 'k') * num(p, 'x')), q(num(p, 'k'))),
    hints(p, s) {
      const [k, x] = [num(p, 'k'), num(p, 'x')];
      return [
        vopros('Как выразить $x$?', '$x = \\dfrac{F}{k}$', ['$x = Fk$', '$x = \\dfrac{k}{F}$'], s),
        vopros(
          'Чему равно $x$?',
          `$${tq(qd(x))}$`,
          [`$${tq(del(q(k), qd(k * x)))}$`, `$${k * k * x}$`],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      return (num(p, 'k') * num(p, 'x')) / num(p, 'k');
    },
  },
  {
    /* F = ma → m = F / a. */
    gen(rng) {
      return { m: rng.int(2, 30), a: rng.int(2, 30) };
    },
    text(p) {
      const [m, a] = [num(p, 'm'), num(p, 'a')];
      return `Второй закон Ньютона можно записать в виде $F = ma$, где $F$ — сила (в ньютонах), действующая на тело, $m$ — его масса (в килограммах), $a$ — ускорение (в м/с$^2$), с которым движется тело. Найдите $m$ (в килограммах), если $F = ${m * a}$ Н и $a = ${a}$ м/с$^2$.`;
    },
    shagi(p) {
      const [m, a] = [num(p, 'm'), num(p, 'a')];
      return [
        etap('Выражаем $m$', '$m = \\dfrac{F}{a}$.'),
        etap('Подставляем', `$m = \\dfrac{${m * a}}{${a}} = ${m}$.`),
      ];
    },
    otvet: (p) => q(num(p, 'm')),
    hints(p, s) {
      const [m, a] = [num(p, 'm'), num(p, 'a')];
      return [
        vopros('Как выразить $m$?', '$m = \\dfrac{F}{a}$', ['$m = Fa$', '$m = F - a$'], s),
        vopros('Чему равно $m$?', String(m), [String(m * a * a), String(m * a - a)], s + 1),
      ];
    },
    proverka(p) {
      let m = 0;
      while (m * num(p, 'a') < num(p, 'm') * num(p, 'a')) m += 1;
      return m;
    },
  },
  {
    /* P = I²R → R = P / I². */
    gen(rng) {
      return { I: rng.int(3, 19) / 2, R: rng.int(2, 25) };
    },
    text(p) {
      const [I, R] = [num(p, 'I'), num(p, 'R')];
      const P = umn(umn(qd(I), qd(I)), q(R));
      return `Мощность постоянного тока (в ваттах) вычисляется по формуле $P = I^2R$, где $I$ — сила тока (в амперах), $R$ — сопротивление (в омах). Пользуясь этой формулой, найдите $R$ (в омах), если $P = ${tq(P)}$ Вт и $I = ${d(I)}$ А.`;
    },
    shagi(p) {
      const [I, R] = [num(p, 'I'), num(p, 'R')];
      const I2 = umn(qd(I), qd(I));
      const P = umn(I2, q(R));
      return [
        etap('Выражаем $R$', '$R = \\dfrac{P}{I^2}$.'),
        etap(
          'Подставляем',
          `$I^2 = ${d(I)}^2 = ${tq(I2)}$, $R = \\dfrac{${tq(P)}}{${tq(I2)}} = ${R}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'R')),
    hints(p, s) {
      const [I, R] = [num(p, 'I'), num(p, 'R')];
      const I2 = umn(qd(I), qd(I));
      const P = umn(I2, q(R));
      return [
        vopros(
          'Как выразить $R$?',
          '$R = \\dfrac{P}{I^2}$',
          ['$R = \\dfrac{P}{I}$', '$R = PI^2$'],
          s,
          'Делим на квадрат силы тока, а не на саму силу тока.',
        ),
        vopros(
          'Чему равно $R$?',
          String(R),
          [`${tq(del(P, qd(I)))}`.replace('{,}', ','), String(2 * R)],
          s + 1,
        ),
      ];
    },
    proverka(p) {
      const I = num(p, 'I');
      const P = I * I * num(p, 'R');
      return P / I / I;
    },
  },
  {
    /* E = mgh → m = E / (gh). */
    gen(rng) {
      return { m: rng.int(2, 40), h: rng.int(2, 20) };
    },
    text(p) {
      const [m, h] = [num(p, 'm'), num(p, 'h')];
      const E = umn(q(49, 5), q(m * h));
      return `Потенциальная энергия тела (в джоулях) в поле тяготения Земли вблизи её поверхности вычисляется по формуле $E = mgh$, где $m$ — масса тела (в килограммах), $g$ — ускорение свободного падения (в м/с$^2$), а $h$ — высота (в метрах), на которой находится это тело относительно поверхности. Пользуясь этой формулой, найдите $m$ (в килограммах), если $g = 9{,}8$ м/с$^2$, $h = ${h}$ м, а $E = ${tq(E)}$ Дж.`;
    },
    shagi(p) {
      const [m, h] = [num(p, 'm'), num(p, 'h')];
      const gh = umn(q(49, 5), q(h));
      const E = umn(gh, q(m));
      return [
        etap('Выражаем $m$', '$m = \\dfrac{E}{gh}$.'),
        etap(
          'Подставляем',
          `$gh = 9{,}8 \\cdot ${h} = ${tq(gh)}$, $m = \\dfrac{${tq(E)}}{${tq(gh)}} = ${m}$.`,
        ),
      ];
    },
    otvet: (p) => q(num(p, 'm')),
    hints(p, s) {
      const [m, h] = [num(p, 'm'), num(p, 'h')];
      const gh = umn(q(49, 5), q(h));
      return [
        vopros(
          'Чему равно $gh$?',
          `$${tq(gh)}$`,
          [`$${tq(plus(q(49, 5), q(h)))}$`, `$${h * 10}$`],
          s,
        ),
        vopros('Чему равно $m$?', String(m), [String(m * h), String(m + h)], s + 1),
      ];
    },
    proverka(p) {
      const E = num(p, 'm') * 9.8 * num(p, 'h');
      return E / 9.8 / num(p, 'h');
    },
  },
]);

export const PROTOTIPY_04: Prototip[] = [
  P01,
  P02,
  P03,
  P04,
  P05,
  P06,
  P07,
  P08,
  P09,
  P10,
  P11,
  P12,
  P13,
  P14,
  P15,
  P16,
  P17,
  P18,
  P19,
  P20,
  P21,
  P22,
  P23,
  P24,
  P25,
  P26,
];
