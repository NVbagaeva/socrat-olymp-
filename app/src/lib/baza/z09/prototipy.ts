/**
 * База, задание №9 «Фигуры на клетчатой бумаге, площади»: прототипы
 * тренажёра.
 *
 * Четыре группы: треугольники, четырёхугольники, составные фигуры и
 * план участка, круги (кольцо и сектор). Вершины стоят в узлах сетки,
 * центры кругов — тоже; рисунок строит движок lib/baza/z09/kletka.ts.
 * Фигура ставится в одно из восьми положений (повороты и отражения),
 * поэтому одна и та же задача не выглядит всегда одинаково.
 *
 * Решение считает площадь формулами фигур (или достраиванием до
 * прямоугольника), proverka — независимо: многоугольники формулой Пика
 * подсчётом узлов сетки, круги — через π в плавающей точке.
 */

import { konechna, slovo, tex, zapis } from '../chisla';
import { etap, num, otvetStroka, podobrat, spisok, vopros, type Rng } from '../kirpichi';
import type { Etap, GruppaBazy, HintStep, Params, Prototip, Resheno } from '../types';
import {
  dvePloshchadiPoPiku,
  izSpiska,
  kletka,
  razmestit,
  vSpisok,
  type Figura,
  type Tochka,
} from './kletka';

export const GRUPPY_09: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Треугольники', znak: 'S = \\tfrac12 ah', ton: 'blue' },
  { id: 'B', nazvanie: 'Четырёхугольники', znak: 'S = ah', ton: 'green' },
  { id: 'C', nazvanie: 'Составные фигуры и план', znak: 'S = S_1 - S_2', ton: 'orange' },
  { id: 'D', nazvanie: 'Круги', znak: 'S = \\pi r^2', ton: 'navy' },
];

/* ── Общее ─────────────────────────────────────────────────────── */

/** Площадь по удвоенной: 21 → «10,5». */
const pl = (dve: number): string => zapis(dve, 2);
/** То же в TeX. */
const plTex = (dve: number): string => tex(pl(dve));
/** Половина произведения катетов в TeX: «\dfrac12 \cdot 3 \cdot 5 = 7{,}5». */
const polovina = (a: number, b: number): string =>
  `\\dfrac{1}{2} \\cdot ${a} \\cdot ${b} = ${plTex(a * b)}`;
/** Сумма числовых параметров — место верного варианта в подсказке. */
const sdvig = (p: Params): number =>
  Object.values(p).reduce<number>(
    (s, v) => s + (typeof v === 'number' ? Math.round(Math.abs(v) * 7) : 0),
    0,
  );
/** Пересчёт в плавающей точке → запись бланка (до сотых). */
function prov(x: number): string {
  const r = Math.round(x * 100);
  if (!Number.isFinite(x) || Math.abs(x * 100 - r) > 1e-6) {
    throw new Error(`проверка №9: ${x} — не конечная дробь`);
  }
  return zapis(r, 100);
}
/** Ответ записывается не больше чем одним знаком после запятой. */
const korotkiy = (m: number, n: number): boolean => konechna(m, n) && !/,\d\d/.test(zapis(m, n));

/** Условие №9 в формулировке экзамена: план местности, клетка 1 м × 1 м. */
const PLAN_1 =
  'План местности разбит на клетки. Каждая клетка обозначает квадрат $1\\,\\text{м} \\times 1\\,\\text{м}$. Найдите площадь участка, изображённого на плане. Ответ дайте в квадратных метрах.';

interface Imya {
  /** «треугольник». */
  kto: string;
  /** «изображён» / «изображена». */
  izobrazhen: string;
  /** «его» / «её». */
  ego: string;
}
const IMENA: Record<string, Imya> = {
  treug: { kto: 'треугольник', izobrazhen: 'изображён', ego: 'его' },
  paral: { kto: 'параллелограмм', izobrazhen: 'изображён', ego: 'его' },
  trap: { kto: 'трапеция', izobrazhen: 'изображена', ego: 'её' },
  chetyreh: { kto: 'четырёхугольник', izobrazhen: 'изображён', ego: 'его' },
  romb: { kto: 'ромб', izobrazhen: 'изображён', ego: 'его' },
  figura: { kto: 'фигура', izobrazhen: 'изображена', ego: 'её' },
};
/** Условие одно на все многоугольники: какой это участок, видно по плану. */
const uslovieMnogougolnika = (): string => PLAN_1;

/** Рисунок многоугольника из параметров t, w, h. */
function risMnogougolnika(p: Params, kto: string): string {
  return kletka({
    w: num(p, 'w'),
    h: num(p, 'h'),
    figury: [{ vid: 'mnogougolnik', tochki: izSpiska(spisok(p, 't')) }],
    opisanie: `${kto[0]?.toUpperCase() ?? ''}${kto.slice(1)} на клетчатой бумаге`,
  });
}

/** Параметры многоугольника: точки в одном из восьми положений. */
function polozhit(rng: Rng, tochki: readonly Tochka[], drugie: Params): Params {
  const r = razmestit(tochki, rng.int(0, 7));
  return { ...drugie, t: vSpisok(r.tochki), w: r.w, h: r.h };
}

/** Прототип-многоугольник: проверка — формула Пика по нарисованным вершинам. */
function mnogougolnik(o: {
  id: string;
  gruppa: string;
  title: string;
  imya: Imya;
  zadach: number;
  generate(rng: Rng): Params;
  /** Удвоенная площадь по формулам фигуры. */
  dve(p: Params): number;
  etapy(p: Params): Etap[];
  hints(p: Params, s: number): HintStep[];
  /** Своё условие (составная фигура на плане); по умолчанию — общее. */
  text?(p: Params): string;
  risunok?(p: Params): string;
  proverka?(p: Params): string;
}): Prototip {
  return {
    id: o.id,
    gruppa: o.gruppa,
    title: o.title,
    tip: 'chislo',
    zadach: o.zadach,
    generate: o.generate,
    text: o.text ?? uslovieMnogougolnika,
    risunok: o.risunok ?? ((p) => risMnogougolnika(p, o.imya.kto)),
    solve(p): Resheno {
      const dve = o.dve(p);
      const etapy = o.etapy(p);
      const posl = etapy[etapy.length - 1];
      if (posl !== undefined) posl.lines.push(otvetStroka(pl(dve)));
      return { otvet: pl(dve), etapy, hints: o.hints(p, sdvig(p)) };
    },
    proverka: o.proverka ?? ((p) => pl(dvePloshchadiPoPiku(izSpiska(spisok(p, 't'))))),
  };
}

const kl = (n: number): string => slovo(n, ['клетку', 'клетки', 'клеток']);

/* ── A. Треугольники ───────────────────────────────────────────── */

const P01 = mnogougolnik({
  id: 'P01',
  gruppa: 'A',
  title: 'Треугольник: сторона по линии сетки',
  imya: IMENA.treug as Imya,
  zadach: 30,
  generate(rng) {
    const a = rng.int(2, 8);
    const h = rng.int(2, 6);
    const c = rng.int(-2, a + 2);
    return polozhit(
      rng,
      [
        [0, 0],
        [a, 0],
        [c, h],
      ],
      { a, vy: h, c },
    );
  },
  dve: (p) => num(p, 'a') * num(p, 'vy'),
  etapy(p) {
    const [a, h, c] = [num(p, 'a'), num(p, 'vy'), num(p, 'c')];
    const tupoy = c < 0 || c > a;
    return [
      etap(
        'Сторона по линии сетки',
        `Одна сторона треугольника идёт по линии сетки — беру её за основание: $a = ${a}$.`,
      ),
      etap(
        'Высота',
        `Высота к основанию — перпендикуляр из противоположной вершины, он тоже идёт по линии сетки: $h = ${h}$.`,
        ...(tupoy
          ? ['Треугольник тупоугольный: высота падает на продолжение основания, вне треугольника.']
          : []),
      ),
      etap('Площадь', `$S = \\dfrac{1}{2}ah = ${polovina(a, h)}$.`),
    ];
  },
  hints(p, s) {
    const [a, h] = [num(p, 'a'), num(p, 'vy')];
    return [
      vopros(
        'Какую сторону удобно взять за основание?',
        'Ту, что идёт по линии сетки',
        ['Самую длинную', 'Любую наклонную'],
        s,
        'Длину стороны по линии сетки видно по клеткам сразу.',
      ),
      vopros('Чему равна высота к этой стороне?', String(h), [String(h + 1), String(a)], s + 1),
      vopros(
        'Чему равна площадь?',
        pl(a * h),
        [String(a * h), pl(a * h + 2 * a)],
        s + 2,
        'Не забудь множитель $\\dfrac{1}{2}$.',
      ),
    ];
  },
});

const P02 = mnogougolnik({
  id: 'P02',
  gruppa: 'A',
  title: 'Треугольник общего положения: достроить до прямоугольника',
  imya: IMENA.treug as Imya,
  zadach: 30,
  generate(rng) {
    const W = rng.int(3, 8);
    const H = rng.int(3, 6);
    const b = rng.int(1, H - 1);
    const c = rng.int(1, W - 1);
    return polozhit(
      rng,
      [
        [0, 0],
        [W, b],
        [c, H],
      ],
      { W, H, b, c },
    );
  },
  dve(p) {
    const [W, H, b, c] = [num(p, 'W'), num(p, 'H'), num(p, 'b'), num(p, 'c')];
    return 2 * W * H - W * b - (W - c) * (H - b) - c * H;
  },
  etapy(p) {
    const [W, H, b, c] = [num(p, 'W'), num(p, 'H'), num(p, 'b'), num(p, 'c')];
    const [w, h] = [num(p, 'w') - 2, num(p, 'h') - 2];
    const dve = 2 * W * H - W * b - (W - c) * (H - b) - c * H;
    return [
      etap(
        'Достраиваю до прямоугольника',
        `Ни одна сторона не идёт по линии сетки. Обвожу треугольник прямоугольником по линиям сетки: $${w} \\times ${h}$, его площадь $${W * H}$.`,
      ),
      etap(
        'Отрезаю лишнее',
        'Вокруг треугольника — три прямоугольных треугольника с катетами по линиям сетки:',
        `$${polovina(W, b)}$, $${polovina(W - c, H - b)}$, $${polovina(c, H)}$.`,
      ),
      etap(
        'Площадь',
        `$S = ${W * H} - ${plTex(W * b)} - ${plTex((W - c) * (H - b))} - ${plTex(c * H)} = ${plTex(dve)}$.`,
      ),
    ];
  },
  hints(p, s) {
    const [W, H, b, c] = [num(p, 'W'), num(p, 'H'), num(p, 'b'), num(p, 'c')];
    const dve = 2 * W * H - W * b - (W - c) * (H - b) - c * H;
    const lishnee = W * b + (W - c) * (H - b) + c * H;
    return [
      vopros(
        'Как удобнее найти площадь?',
        'Достроить до прямоугольника и вычесть лишнее',
        ['Найти высоту по клеткам', 'Сложить длины сторон'],
        s,
        'Высота здесь не идёт по линии сетки — её не посчитать по клеткам.',
      ),
      vopros(
        'Чему равна площадь прямоугольника?',
        String(W * H),
        [String(2 * (W + H)), String(W * H - 1)],
        s + 1,
      ),
      vopros(
        'Чему равна площадь лишних треугольников вместе?',
        pl(lishnee),
        [String(lishnee), pl(lishnee + 2)],
        s + 2,
      ),
      vopros(
        'Чему равна площадь треугольника?',
        pl(dve),
        [pl(dve + 2), pl(2 * W * H - dve)],
        s + 3,
      ),
    ];
  },
});

/* ── B. Четырёхугольники ───────────────────────────────────────── */

const P03 = mnogougolnik({
  id: 'P03',
  gruppa: 'B',
  title: 'Параллелограмм',
  imya: IMENA.paral as Imya,
  zadach: 30,
  generate(rng) {
    const a = rng.int(2, 7);
    const h = rng.int(2, 5);
    const sd = rng.int(1, 4) * rng.pick([1, -1]);
    return polozhit(
      rng,
      [
        [0, 0],
        [a, 0],
        [a + sd, h],
        [sd, h],
      ],
      { a, vy: h, sd },
    );
  },
  dve: (p) => 2 * num(p, 'a') * num(p, 'vy'),
  etapy(p) {
    const [a, h] = [num(p, 'a'), num(p, 'vy')];
    return [
      etap('Основание', `Две стороны параллелограмма идут по линиям сетки: $a = ${a}$.`),
      etap(
        'Высота',
        `Расстояние между этими сторонами по клеткам: $h = ${h}$. Наклонную сторону не беру — она не высота.`,
      ),
      etap('Площадь', `$S = ah = ${a} \\cdot ${h} = ${a * h}$.`),
    ];
  },
  hints(p, s) {
    const [a, h] = [num(p, 'a'), num(p, 'vy')];
    return [
      vopros(
        'Чему равно основание (сторона по линии сетки)?',
        String(a),
        [String(a + 1), String(h)],
        s,
      ),
      vopros('Чему равна высота?', String(h), [String(h + 1), String(a)], s + 1),
      vopros(
        'Чему равна площадь?',
        String(a * h),
        [pl(a * h), String(2 * (a + h))],
        s + 2,
        'У параллелограмма $S = ah$, без $\\dfrac{1}{2}$.',
      ),
    ];
  },
});

const P04 = mnogougolnik({
  id: 'P04',
  gruppa: 'B',
  title: 'Трапеция',
  imya: IMENA.trap as Imya,
  zadach: 30,
  generate(rng) {
    const a = rng.int(3, 9);
    const b = rng.int(1, a - 1);
    const h = rng.int(2, 6);
    const t = rng.int(0, a - b);
    return polozhit(
      rng,
      [
        [0, 0],
        [a, 0],
        [t + b, h],
        [t, h],
      ],
      { a, b, vy: h, t },
    );
  },
  dve: (p) => (num(p, 'a') + num(p, 'b')) * num(p, 'vy'),
  etapy(p) {
    const [a, b, h] = [num(p, 'a'), num(p, 'b'), num(p, 'vy')];
    return [
      etap('Основания', `Основания трапеции идут по линиям сетки: $a = ${a}$, $b = ${b}$.`),
      etap('Высота', `Расстояние между основаниями по клеткам: $h = ${h}$.`),
      etap(
        'Площадь',
        `$S = \\dfrac{a + b}{2} \\cdot h = \\dfrac{${a} + ${b}}{2} \\cdot ${h} = ${plTex((a + b) * h)}$.`,
      ),
    ];
  },
  hints(p, s) {
    const [a, b, h] = [num(p, 'a'), num(p, 'b'), num(p, 'vy')];
    return [
      vopros('Чему равна сумма оснований?', String(a + b), [String(a + b + 1), String(a - b)], s),
      vopros('Чему равна высота?', String(h), [String(h + 1), String(a)], s + 1),
      vopros(
        'Чему равна площадь?',
        pl((a + b) * h),
        [String((a + b) * h), pl((a + b) * h + 2)],
        s + 2,
        'Полусумма оснований умножается на высоту.',
      ),
    ];
  },
});

const P05 = mnogougolnik({
  id: 'P05',
  gruppa: 'B',
  title: 'Четырёхугольник общего положения',
  imya: IMENA.chetyreh as Imya,
  zadach: 30,
  generate(rng) {
    const W = rng.int(3, 8);
    const H = rng.int(3, 6);
    return polozhit(
      rng,
      [
        [rng.int(1, W - 1), 0],
        [W, rng.int(1, H - 1)],
        [rng.int(1, W - 1), H],
        [0, rng.int(1, H - 1)],
      ],
      { W, H },
    );
  },
  dve(p) {
    return 2 * num(p, 'W') * num(p, 'H') - otrezki(p).reduce((s, [x, y]) => s + x * y, 0);
  },
  etapy(p) {
    const [W, H] = [num(p, 'W'), num(p, 'H')];
    const [w, h] = [num(p, 'w') - 2, num(p, 'h') - 2];
    const tr = otrezki(p);
    const dve = 2 * W * H - tr.reduce((s, [x, y]) => s + x * y, 0);
    return [
      etap(
        'Достраиваю до прямоугольника',
        `Каждая вершина лежит на стороне прямоугольника $${w} \\times ${h}$ по линиям сетки. Его площадь $${W * H}$.`,
      ),
      etap(
        'Отрезаю четыре угла',
        `По углам — прямоугольные треугольники: ${tr.map(([x, y]) => `$${polovina(x, y)}$`).join(', ')}.`,
      ),
      etap(
        'Площадь',
        `$S = ${W * H} - ${tr.map(([x, y]) => plTex(x * y)).join(' - ')} = ${plTex(dve)}$.`,
      ),
    ];
  },
  hints(p, s) {
    const [W, H] = [num(p, 'W'), num(p, 'H')];
    const tr = otrezki(p);
    const lishnee = tr.reduce((sum, [x, y]) => sum + x * y, 0);
    const dve = 2 * W * H - lishnee;
    return [
      vopros(
        'Как найти площадь?',
        'Достроить до прямоугольника и вычесть углы',
        ['Перемножить две соседние стороны', 'Взять половину произведения сторон'],
        s,
      ),
      vopros(
        'Чему равна площадь прямоугольника?',
        String(W * H),
        [String(2 * (W + H)), String((W - 1) * (H - 1))],
        s + 1,
      ),
      vopros(
        'Чему равна площадь четырёх угловых треугольников?',
        pl(lishnee),
        [String(lishnee), pl(lishnee + 2)],
        s + 2,
      ),
      vopros(
        'Чему равна площадь четырёхугольника?',
        pl(dve),
        [pl(dve + 2), pl(2 * W * H - dve)],
        s + 3,
      ),
    ];
  },
});

/** Катеты угловых треугольников P05 по нарисованным вершинам. */
function otrezki(p: Params): [number, number][] {
  const t = izSpiska(spisok(p, 't'));
  const out: [number, number][] = [];
  for (let i = 0; i < t.length; i += 1) {
    const [x1, y1] = t[i] ?? [0, 0];
    const [x2, y2] = t[(i + 1) % t.length] ?? [0, 0];
    out.push([Math.abs(x2 - x1), Math.abs(y2 - y1)]);
  }
  return out;
}

const P06 = mnogougolnik({
  id: 'P06',
  gruppa: 'B',
  title: 'Ромб: диагонали по линиям сетки',
  imya: IMENA.romb as Imya,
  zadach: 16,
  generate(rng) {
    const m = rng.int(1, 5);
    const k = rng.int(1, 4);
    return polozhit(
      rng,
      [
        [0, k],
        [m, 0],
        [2 * m, k],
        [m, 2 * k],
      ],
      { m, k },
    );
  },
  dve: (p) => 4 * num(p, 'm') * num(p, 'k'),
  etapy(p) {
    const [d1, d2] = [2 * num(p, 'm'), 2 * num(p, 'k')];
    return [
      etap('Диагонали', `Диагонали ромба идут по линиям сетки: $d_1 = ${d1}$, $d_2 = ${d2}$.`),
      etap('Площадь', `$S = \\dfrac{1}{2}d_1 d_2 = ${polovina(d1, d2)}$.`),
    ];
  },
  hints(p, s) {
    const [d1, d2] = [2 * num(p, 'm'), 2 * num(p, 'k')];
    return [
      vopros(
        'Через что удобно найти площадь ромба?',
        'Через диагонали',
        ['Через сторону и высоту', 'Через периметр'],
        s,
        'Диагонали идут по линиям сетки — их длины видны сразу.',
      ),
      vopros(
        'Чему равна площадь?',
        pl(d1 * d2),
        [String(d1 * d2), pl(d1 * d2 + 2)],
        s + 1,
        'Половина произведения диагоналей.',
      ),
    ];
  },
});

/* ── C. Составные фигуры и план ────────────────────────────────── */

function tochkiUgolka(p: Params): Tochka[] {
  const [W, H, a, b] = [num(p, 'W'), num(p, 'H'), num(p, 'a'), num(p, 'b')];
  if (num(p, 'v') === 2) {
    return [
      [0, 0],
      [W, 0],
      [W, H],
      [0, H],
    ];
  }
  if (num(p, 'v') === 0) {
    return [
      [0, 0],
      [W, 0],
      [W, H - b],
      [W - a, H - b],
      [W - a, H],
      [0, H],
    ];
  }
  const x0 = num(p, 'x0');
  return [
    [0, 0],
    [W, 0],
    [W, H],
    [x0 + a, H],
    [x0 + a, H - b],
    [x0, H - b],
    [x0, H],
    [0, H],
  ];
}

const P07 = mnogougolnik({
  id: 'P07',
  gruppa: 'C',
  title: 'Прямоугольник и прямоугольник с вырезом',
  imya: IMENA.figura as Imya,
  zadach: 30,
  generate(rng) {
    /* 0 — вырез в углу, 1 — вырез посередине стороны, 2 — без выреза. */
    const v = rng.pick([0, 0, 1, 2]);
    const W = rng.int(4, 9);
    const H = rng.int(3, 7);
    const a = v === 2 ? 0 : rng.int(1, v === 0 ? W - 1 : W - 2);
    const b = v === 2 ? 0 : rng.int(1, H - 1);
    const x0 = v === 1 ? rng.int(1, W - a - 1) : 0;
    const p: Params = { v, W, H, a, b, x0 };
    return polozhit(rng, tochkiUgolka(p), p);
  },
  dve: (p) => 2 * (num(p, 'W') * num(p, 'H') - num(p, 'a') * num(p, 'b')),
  etapy(p) {
    const [W, H, a, b] = [num(p, 'W'), num(p, 'H'), num(p, 'a'), num(p, 'b')];
    const [w, h] = [num(p, 'w') - 2, num(p, 'h') - 2];
    if (num(p, 'v') === 2) {
      return [
        etap('Стороны', `Участок — прямоугольник, стороны по клеткам: $${w}$ и $${h}$.`),
        etap('Площадь', `$S = ${w} \\cdot ${h} = ${W * H}$.`),
      ];
    }
    return [
      etap(
        'Достраиваю до прямоугольника',
        `Фигура — прямоугольник $${w} \\times ${h}$ с вырезом. Площадь прямоугольника: $${W * H}$.`,
      ),
      etap('Вырез', `Вырезан прямоугольник $${a} \\times ${b}$, его площадь $${a * b}$.`),
      etap('Площадь', `$S = ${W * H} - ${a * b} = ${W * H - a * b}$.`),
    ];
  },
  hints(p, s) {
    const [W, H, a, b] = [num(p, 'W'), num(p, 'H'), num(p, 'a'), num(p, 'b')];
    if (num(p, 'v') === 2) {
      return [
        vopros(
          'Как найти площадь прямоугольника?',
          'Перемножить его стороны',
          ['Сложить его стороны', 'Сложить все четыре стороны'],
          s,
        ),
        vopros(
          'Чему равна площадь?',
          String(W * H),
          [String(2 * (W + H)), String(W + H)],
          s + 1,
          'Площадь — произведение сторон, а не их сумма.',
        ),
      ];
    }
    return [
      vopros(
        'Чему равна площадь целого прямоугольника?',
        String(W * H),
        [String(2 * (W + H)), String(W * H - a)],
        s,
      ),
      vopros(
        'Чему равна площадь выреза?',
        String(a * b),
        [String(a + b), String(2 * (a + b))],
        s + 1,
      ),
      vopros(
        'Чему равна площадь фигуры?',
        String(W * H - a * b),
        [String(W * H + a * b), String(W * H)],
        s + 2,
      ),
    ];
  },
});

interface Postroyka {
  /** «дом». */
  kto: string;
  /** Подпись на плане: «Дом». */
  podpis: string;
}
const POSTROYKI: readonly Postroyka[] = [
  { kto: 'дом', podpis: 'Дом' },
  { kto: 'баня', podpis: 'Баня' },
  { kto: 'сарай', podpis: 'Сарай' },
  { kto: 'гараж', podpis: 'Гараж' },
  { kto: 'теплица', podpis: 'Теплица' },
];
const STORONY_M = [1, 2, 3, 4, 5, 10] as const;

/** Прямоугольники построек плана: [x, y, ширина, высота]. */
function pryamougolniki(p: Params): [number, number, number, number][] {
  const r = spisok(p, 'r');
  const out: [number, number, number, number][] = [];
  for (let i = 0; i + 3 < r.length; i += 4) {
    out.push([r[i] ?? 0, r[i + 1] ?? 0, r[i + 2] ?? 0, r[i + 3] ?? 0]);
  }
  return out;
}
const vershinyPryam = ([x, y, a, b]: readonly number[]): Tochka[] => [
  [x ?? 0, y ?? 0],
  [(x ?? 0) + (a ?? 0), y ?? 0],
  [(x ?? 0) + (a ?? 0), (y ?? 0) + (b ?? 0)],
  [x ?? 0, (y ?? 0) + (b ?? 0)],
];

function planPostroek(p: Params): { kto: Postroyka[]; kl: number[] } {
  const pr = pryamougolniki(p);
  const kto = spisok(p, 'kto').map((i) => POSTROYKI[i] as Postroyka);
  return { kto, kl: pr.map(([, , a, b]) => a * b) };
}

/** Что спрашивают: 0 — одну постройку, 1 — две вместе, 2 — свободную часть участка. */
function chtoNaiti(p: Params): string {
  const { kto } = planPostroek(p);
  const v = num(p, 'v');
  if (v === 0) return `площадь, которую занимает ${kto[0]?.kto ?? ''}`;
  if (v === 1)
    return `площадь, которую занимают ${kto[0]?.kto ?? ''} и ${kto[1]?.kto ?? ''} вместе`;
  return 'площадь части участка, не занятой постройками';
}

function kletokOtveta(p: Params): number {
  const { kl } = planPostroek(p);
  const v = num(p, 'v');
  if (v === 0) return kl[0] ?? 0;
  if (v === 1) return (kl[0] ?? 0) + (kl[1] ?? 0);
  return num(p, 'W') * num(p, 'H') - (kl[0] ?? 0) - (kl[1] ?? 0);
}

const P10 = mnogougolnik({
  id: 'P10',
  gruppa: 'C',
  title: 'План участка: площадь в квадратных метрах',
  imya: IMENA.figura as Imya,
  zadach: 30,
  generate(rng) {
    const W = rng.int(9, 12);
    const H = rng.int(7, 9);
    const [i1, i2] = rng.sample([0, 1, 2, 3, 4], 2);
    const st = rng.pick(STORONY_M);
    const v = rng.int(0, 2);
    const rect = podobrat(
      () => {
        const r: number[] = [];
        for (let i = 0; i < 2; i += 1) {
          const a = rng.int(3, 5);
          const b = rng.int(2, 4);
          r.push(rng.int(1, W - a - 1), rng.int(1, H - b - 1), a, b);
        }
        return r;
      },
      (r) => {
        const [x1 = 0, y1 = 0, a1 = 0, b1 = 0, x2 = 0, y2 = 0, a2 = 0, b2 = 0] = r;
        /* Постройки не касаются друг друга: между ними хотя бы клетка. */
        return x1 + a1 < x2 || x2 + a2 < x1 || y1 + b1 < y2 || y2 + b2 < y1;
      },
    );
    return { W, H, w: W, h: H, st, v, kto: [i1 ?? 0, i2 ?? 1], r: rect };
  },
  text(p) {
    const st = num(p, 'st');
    return `На плане изображён дачный участок с двумя постройками. Сторона каждой клетки на плане соответствует ${st} ${slovo(st, ['метру', 'метрам', 'метрам'])}. Найдите ${chtoNaiti(p)}. Ответ дайте в квадратных метрах.`;
  },
  risunok(p) {
    const { kto } = planPostroek(p);
    const [W, H] = [num(p, 'W'), num(p, 'H')];
    const figury: Figura[] = [
      {
        vid: 'mnogougolnik',
        tochki: [
          [0, 0],
          [W, 0],
          [W, H],
          [0, H],
        ],
        zalivka: 'net',
      },
      ...pryamougolniki(p).map((r, i): Figura => ({
        vid: 'mnogougolnik',
        tochki: vershinyPryam(r),
        zalivka: i === 0 || num(p, 'v') > 0 ? 'svet' : 'net',
        podpis: kto[i]?.podpis ?? '',
      })),
    ];
    return kletka({ w: W, h: H, figury, opisanie: 'План дачного участка с двумя постройками' });
  },
  dve: (p) => 2 * kletokOtveta(p) * num(p, 'st') ** 2,
  etapy(p) {
    const st = num(p, 'st');
    const v = num(p, 'v');
    const { kto, kl: kl0 } = planPostroek(p);
    const [W, H] = [num(p, 'W'), num(p, 'H')];
    const n = kletokOtveta(p);
    const schet =
      v === 0
        ? `${kto[0]?.podpis ?? ''} занимает $${n}$ ${kl(n)}.`
        : v === 1
          ? `Постройки занимают $${kl0[0]} + ${kl0[1]} = ${n}$ ${kl(n)}.`
          : `Весь участок — $${W} \\cdot ${H} = ${W * H}$ клеток, постройки — $${kl0[0]} + ${kl0[1]}$. Свободно: $${W * H} - ${(kl0[0] ?? 0) + (kl0[1] ?? 0)} = ${n}$ ${kl(n)}.`;
    return [
      etap('Считаю клетки', schet),
      etap(
        'Площадь одной клетки',
        `Клетка — квадрат со стороной $${st}$ м, её площадь $${st} \\cdot ${st} = ${st * st}$ м$^2$.`,
      ),
      etap('Площадь', `$${n} \\cdot ${st * st} = ${n * st * st}$ м$^2$.`),
    ];
  },
  hints(p, s) {
    const st = num(p, 'st');
    const n = kletokOtveta(p);
    return [
      vopros('Сколько клеток нужно посчитать?', String(n), [String(n + 2), String(n * 2)], s),
      vopros(
        'Чему равна площадь одной клетки?',
        `$${st * st}$ м$^2$`,
        [`$${st}$ м$^2$`, `$${4 * st}$ м$^2$`],
        s + 1,
        'Клетка — квадрат: её площадь — квадрат стороны.',
      ),
      vopros(
        'Чему равна искомая площадь?',
        String(n * st * st),
        [String(n * st), String(n * st * 4)],
        s + 2,
      ),
    ];
  },
  proverka(p) {
    /* Независимо: клетки построек — формулой Пика по вершинам. */
    const st = num(p, 'st');
    const pr = pryamougolniki(p).map((r) => dvePloshchadiPoPiku(vershinyPryam(r)) / 2);
    const W = num(p, 'W');
    const H = num(p, 'H');
    const v = num(p, 'v');
    const n =
      v === 0
        ? (pr[0] ?? 0)
        : v === 1
          ? pr.reduce((a, b) => a + b, 0)
          : dvePloshchadiPoPiku([
              [0, 0],
              [W, 0],
              [W, H],
              [0, H],
            ]) /
              2 -
            pr.reduce((a, b) => a + b, 0);
    return prov(n * st * st);
  },
});

/* ── D. Круги ──────────────────────────────────────────────────── */

const KOLCO_TEXT = [
  (S: string) =>
    `На клетчатой бумаге нарисованы два круга. Площадь внутреннего круга равна ${S}. Найдите площадь заштрихованной фигуры.`,
  (S: string) =>
    `На клетчатой бумаге нарисованы два круга. Площадь внешнего круга равна ${S}. Найдите площадь заштрихованной фигуры.`,
  (S: string) =>
    `На клетчатой бумаге нарисованы два круга с общим центром. Площадь заштрихованной фигуры равна ${S}. Найдите площадь внутреннего круга.`,
];

/** Ответ кольца в долях: [числитель, знаменатель]. */
function otvetKolca(p: Params): [number, number] {
  const [v, S, r1, r2] = [num(p, 'v'), num(p, 'S'), num(p, 'r1'), num(p, 'r2')];
  const [k1, k2] = [r1 * r1, r2 * r2];
  if (v === 0) return [S * (k2 - k1), k1];
  if (v === 1) return [S * (k2 - k1), k2];
  return [S * k1, k2 - k1];
}

const P08: Prototip = {
  id: 'P08',
  gruppa: 'D',
  title: 'Два круга: кольцо',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const r2 = rng.int(2, 5);
        const r1 = rng.int(1, r2 - 1);
        return { v: rng.int(0, 2), S: rng.int(3, 60), r1, r2 };
      },
      (p) => {
        const [m, n] = otvetKolca(p);
        return korotkiy(m, n);
      },
    );
  },
  text: (p) => (KOLCO_TEXT[num(p, 'v')] ?? KOLCO_TEXT[0])?.(String(num(p, 'S'))) ?? '',
  risunok(p) {
    const [r1, r2] = [num(p, 'r1'), num(p, 'r2')];
    const c: Tochka = [r2 + 1, r2 + 1];
    return kletka({
      w: 2 * r2 + 2,
      h: 2 * r2 + 2,
      figury: [{ vid: 'kolco', c, r1, r2, zalivka: 'shtrih' }],
      opisanie: 'Два круга с общим центром, кольцо между ними заштриховано',
    });
  },
  solve(p): Resheno {
    const [v, S, r1, r2] = [num(p, 'v'), num(p, 'S'), num(p, 'r1'), num(p, 'r2')];
    const [k1, k2] = [r1 * r1, r2 * r2];
    const [m, n] = otvetKolca(p);
    const otvet = zapis(m, n);
    const dolya = `\\dfrac{R^2}{r^2} = \\dfrac{${k2}}{${k1}}`;
    const raschet =
      v === 0
        ? `Внешний круг: $${S} \\cdot \\dfrac{${k2}}{${k1}}$. Кольцо: $${S} \\cdot \\dfrac{${k2}}{${k1}} - ${S} = ${S} \\cdot \\dfrac{${k2 - k1}}{${k1}} = ${tex(otvet)}$.`
        : v === 1
          ? `Внутренний круг — $\\dfrac{${k1}}{${k2}}$ внешнего, кольцо — остальные $\\dfrac{${k2 - k1}}{${k2}}$: $${S} \\cdot \\dfrac{${k2 - k1}}{${k2}} = ${tex(otvet)}$.`
          : `Кольцо — это $\\dfrac{${k2 - k1}}{${k1}}$ внутреннего круга. Внутренний круг: $${S} \\cdot \\dfrac{${k1}}{${k2 - k1}} = ${tex(otvet)}$.`;
    return {
      otvet,
      etapy: [
        etap('Радиусы по клеткам', `Внутренний круг: $r = ${r1}$, внешний: $R = ${r2}$.`),
        etap(
          'Отношение площадей',
          `Площадь круга $\\pi r^2$ пропорциональна квадрату радиуса: внешний круг больше внутреннего в $${dolya}$ раза.`,
        ),
        etap('Площадь', raschet, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Во сколько раз площадь внешнего круга больше площади внутреннего?',
          `$\\dfrac{${k2}}{${k1}}$`,
          [`$\\dfrac{${r2}}{${r1}}$`, `$${k2 - k1}$`],
          sdvig(p),
          'Площадь растёт как квадрат радиуса.',
        ),
        vopros(
          'Какая доля внешнего круга заштрихована?',
          `$\\dfrac{${k2 - k1}}{${k2}}$`,
          [`$\\dfrac{${k1}}{${k2}}$`, `$\\dfrac{${r2 - r1}}{${r2}}$`],
          sdvig(p) + 1,
        ),
        vopros(
          'Чему равен ответ?',
          otvet,
          [String(S), String(S * (r2 - r1)), String(S * k2)],
          sdvig(p) + 2,
        ),
      ],
    };
  },
  proverka(p) {
    const [v, S, r1, r2] = [num(p, 'v'), num(p, 'S'), num(p, 'r1'), num(p, 'r2')];
    const krug = (r: number): number => Math.PI * r * r;
    const kolco = (): number => krug(r2) - krug(r1);
    /* Единица масштаба: во сколько раз данная площадь больше «π r²» в клетках. */
    if (v === 0) return prov((S / krug(r1)) * kolco());
    if (v === 1) return prov((S / krug(r2)) * kolco());
    return prov((S / kolco()) * krug(r1));
  },
};

const UGLY = [1, 2, 3, 5, 6, 7] as const;

/** Ответ сектора: [числитель, знаменатель]. */
function otvetSektora(p: Params): [number, number] {
  const [v, S, k] = [num(p, 'v'), num(p, 'S'), num(p, 'k')];
  return v === 0 ? [S * k, 8] : [S * 8, k];
}

const P09: Prototip = {
  id: 'P09',
  gruppa: 'D',
  title: 'Круг и сектор',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({
        v: rng.int(0, 1),
        S: rng.int(4, 64),
        k: rng.pick(UGLY),
        ot: rng.int(0, 7),
        r: rng.int(2, 4),
      }),
      (p) => {
        const [m, n] = otvetSektora(p);
        return korotkiy(m, n) && m % n === 0;
      },
    );
  },
  text(p) {
    const S = num(p, 'S');
    return num(p, 'v') === 0
      ? `На клетчатой бумаге нарисован круг, площадь которого равна ${S}. Найдите площадь заштрихованного сектора.`
      : `На клетчатой бумаге нарисован круг. Площадь заштрихованного сектора равна ${S}. Найдите площадь круга.`;
  },
  risunok(p) {
    const [r, k, ot] = [num(p, 'r'), num(p, 'k'), num(p, 'ot')];
    return kletka({
      w: 2 * r + 2,
      h: 2 * r + 2,
      figury: [
        { vid: 'sektor', c: [r + 1, r + 1], r, ot: 45 * ot, do: 45 * (ot + k), zalivka: 'shtrih' },
      ],
      opisanie: 'Круг на клетчатой бумаге, один сектор заштрихован',
    });
  },
  solve(p): Resheno {
    const [v, S, k] = [num(p, 'v'), num(p, 'S'), num(p, 'k')];
    const [m, n] = otvetSektora(p);
    const otvet = zapis(m, n);
    const ugol = 45 * k;
    const dolya = `\\dfrac{${ugol}^\\circ}{360^\\circ} = \\dfrac{${k}}{8}`;
    return {
      otvet,
      etapy: [
        etap(
          'Угол сектора',
          `Стороны сектора идут по линиям сетки и диагоналям клеток — между соседними такими направлениями $45^\\circ$. Угол сектора: $${k} \\cdot 45^\\circ = ${ugol}^\\circ$.`,
        ),
        etap('Доля круга', `Сектор — это $${dolya}$ круга.`),
        etap(
          'Площадь',
          v === 0
            ? `$S = ${S} \\cdot \\dfrac{${k}}{8} = ${tex(otvet)}$.`
            : `Площадь круга: $${S} : \\dfrac{${k}}{8} = ${S} \\cdot \\dfrac{8}{${k}} = ${tex(otvet)}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Чему равен угол сектора?',
          `$${ugol}^\\circ$`,
          [`$${ugol === 90 ? 45 : 90}^\\circ$`, `$${360 - ugol}^\\circ$`],
          sdvig(p),
          'Отсчитывай по $45^\\circ$: линии сетки и диагонали клеток.',
        ),
        vopros(
          'Какую долю круга составляет сектор?',
          `$\\dfrac{${k}}{8}$`,
          [`$\\dfrac{${8 - k}}{8}$`, `$\\dfrac{1}{${k + 1}}$`],
          sdvig(p) + 1,
        ),
        vopros(
          'Чему равен ответ?',
          otvet,
          [v === 0 ? zapis(S * (8 - k), 8) : String(S * 8), String(S + 1)],
          sdvig(p) + 2,
        ),
      ],
    };
  },
  proverka(p) {
    const [v, S, k, r] = [num(p, 'v'), num(p, 'S'), num(p, 'k'), num(p, 'r')];
    /* По нарисованному: угол между лучами в радианах, площадь πr² в клетках. */
    const ugol = (k * Math.PI) / 4;
    const sektor = (ugol / 2) * r * r;
    const krug = Math.PI * r * r;
    return v === 0 ? prov((S / krug) * sektor) : prov((S / sektor) * krug);
  },
};

/* ── B. Повёрнутый квадрат ─────────────────────────────────────── */

const P11 = mnogougolnik({
  id: 'P11',
  gruppa: 'B',
  title: 'Квадрат, повёрнутый к сетке',
  imya: { kto: 'квадрат', izobrazhen: 'изображён', ego: 'его' },
  zadach: 20,
  generate(rng) {
    const [m, n] = podobrat(
      () => [rng.int(1, 5), rng.int(1, 4)] as const,
      ([x, y]) => x !== y && x + y <= 7,
    );
    return polozhit(
      rng,
      [
        [n, 0],
        [m + n, n],
        [m, m + n],
        [0, m],
      ],
      { m, n },
    );
  },
  dve: (p) => 2 * (num(p, 'm') ** 2 + num(p, 'n') ** 2),
  etapy(p) {
    const [m, n] = [num(p, 'm'), num(p, 'n')];
    const k = m + n;
    return [
      etap(
        'Достраиваю до квадрата по сетке',
        `Вершины лежат на сторонах квадрата $${k} \\times ${k}$ по линиям сетки, его площадь $${k * k}$.`,
      ),
      etap(
        'Отрезаю четыре угла',
        `По углам — четыре одинаковых прямоугольных треугольника с катетами $${m}$ и $${n}$: каждый $${polovina(m, n)}$, вместе $${2 * m * n}$.`,
      ),
      etap('Площадь', `$S = ${k * k} - ${2 * m * n} = ${m * m + n * n}$.`),
    ];
  },
  hints(p, s) {
    const [m, n] = [num(p, 'm'), num(p, 'n')];
    const k = m + n;
    return [
      vopros(
        'Чему равна площадь внешнего квадрата по сетке?',
        String(k * k),
        [String(4 * k), String(k * k - 1)],
        s,
      ),
      vopros(
        'Чему равна площадь четырёх угловых треугольников вместе?',
        String(2 * m * n),
        [String(m * n), String(4 * m * n)],
        s + 1,
      ),
      vopros(
        'Чему равна площадь участка?',
        String(m * m + n * n),
        [String(k * k - m * n), String(k * k)],
        s + 2,
        'Можно и короче: квадрат стороны по теореме Пифагора, $S = m^2 + n^2$.',
      ),
    ];
  },
});

/* ── C. Оценка площади по карте ────────────────────────────────── */

interface Obekt {
  im: string;
  rod: string;
  podpis: string;
}
const OBEKTY: readonly Obekt[] = [
  { im: 'озеро Светлое', rod: 'озера Светлое', podpis: 'оз. Светлое' },
  { im: 'пруд Запасный', rod: 'пруда Запасный', podpis: 'пр. Запасный' },
  { im: 'озеро Карьер', rod: 'озера Карьер', podpis: 'оз. Карьер' },
  { im: 'Большой остров', rod: 'Большого острова', podpis: 'Большой' },
  { im: 'Западный пруд', rod: 'Западного пруда', podpis: 'Западный' },
  { im: 'озеро Малое', rod: 'озера Малое', podpis: 'оз. Малое' },
];

/** Масштаб карты: как сказано в условии и сколько единиц ответа в одной клетке (в сотых). */
interface Masshtab {
  skazano: string;
  edinica: string;
  vKletke: number;
  poyasnenie: string;
}
const MASSHTABY: readonly Masshtab[] = [
  {
    skazano: 'площадь одной клетки равна одному гектару',
    edinica: 'в гектарах',
    vKletke: 100,
    poyasnenie: 'Одна клетка — $1$ га.',
  },
  {
    skazano: 'длина стороны квадратной клетки равна 1 км',
    edinica: 'в квадратных километрах',
    vKletke: 100,
    poyasnenie:
      'Клетка — квадрат $1\\,\\text{км} \\times 1\\,\\text{км}$, её площадь $1\\,\\text{км}^2$.',
  },
  {
    skazano: 'площадь одной клетки равна 0,25 га',
    edinica: 'в гектарах',
    vKletke: 25,
    poyasnenie: 'Одна клетка — $0{,}25$ га: четыре клетки дают $1$ га.',
  },
  {
    skazano: 'длина стороны квадратной клетки равна 100 м',
    edinica: 'в гектарах',
    vKletke: 100,
    poyasnenie:
      'Клетка — квадрат $100\\,\\text{м} \\times 100\\,\\text{м} = 10\\,000\\,\\text{м}^2$, это $1$ га.',
  },
  {
    skazano: 'длина стороны квадратной клетки равна 200 м',
    edinica: 'в гектарах',
    vKletke: 400,
    poyasnenie:
      'Клетка — квадрат $200\\,\\text{м} \\times 200\\,\\text{м} = 40\\,000\\,\\text{м}^2$, это $4$ га.',
  },
];

/** Удвоенная площадь многоугольника по формуле площади Гаусса (шнурования). */
function dvePoGaussu(t: readonly Tochka[]): number {
  let s = 0;
  for (let i = 0; i < t.length; i += 1) {
    const [x1, y1] = t[i] ?? [0, 0];
    const [x2, y2] = t[(i + 1) % t.length] ?? [0, 0];
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s);
}

/** Целые клетки внутри фигуры: все четыре угла клетки внутри или на границе. */
function celyeKletki(t: readonly Tochka[], w: number, h: number): number {
  const vnutri = (x: number, y: number): boolean => {
    let v = false;
    for (let i = 0, j = t.length - 1; i < t.length; j = i, i += 1) {
      const [xi, yi] = t[i] ?? [0, 0];
      const [xj, yj] = t[j] ?? [0, 0];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) v = !v;
    }
    return v;
  };
  let n = 0;
  /* Клетка целиком внутри, если внутри её центр и четыре точки у самых углов. */
  for (let x = 0; x < w; x += 1) {
    for (let y = 0; y < h; y += 1) {
      const e = 0.02;
      if (
        [
          [x + 0.5, y + 0.5],
          [x + e, y + e],
          [x + 1 - e, y + e],
          [x + e, y + 1 - e],
          [x + 1 - e, y + 1 - e],
        ].every(([a, b]) => vnutri(a ?? 0, b ?? 0))
      ) {
        n += 1;
      }
    }
  }
  return n;
}

/** Ответ карты в сотых долях единицы: удвоенная площадь в клетках × единиц в клетке. */
const sotyhKarty = (p: Params, dve: number): number =>
  (dve * (MASSHTABY[num(p, 'ms')] as Masshtab).vKletke) / 2;

const P12 = mnogougolnik({
  id: 'P12',
  gruppa: 'C',
  title: 'Оценка площади по карте',
  imya: IMENA.figura as Imya,
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const m = rng.int(7, 10);
        const [cx, cy] = [rng.int(5, 6), rng.int(4, 5)];
        const sdv = rng.next() * Math.PI * 2;
        const t: Tochka[] = [];
        for (let i = 0; i < m; i += 1) {
          const ug = sdv + (2 * Math.PI * (i + 0.3 * rng.next())) / m;
          const r = 2 + rng.next() * 2.4;
          t.push([Math.round(cx + r * Math.cos(ug)), Math.round(cy + r * Math.sin(ug))]);
        }
        return {
          t: vSpisok(t),
          w: 11,
          h: 9,
          cx,
          cy,
          ms: rng.int(0, MASSHTABY.length - 1),
          ob: rng.int(0, OBEKTY.length - 1),
        };
      },
      (p) => {
        const t = izSpiska(spisok(p, 't'));
        const [cx, cy] = [num(p, 'cx'), num(p, 'cy')];
        /* Звёздная фигура: углы вершин вокруг центра строго растут — контур без самопересечений. */
        const ugly = t.map(([x, y]) => Math.atan2(y - cy, x - cx));
        const start = ugly.indexOf(Math.min(...ugly));
        const po = [...ugly.slice(start), ...ugly.slice(0, start)];
        const rastut = po.every((u, i) => i === 0 || u > (po[i - 1] ?? 0) + 0.05);
        const vListe = t.every(([x, y]) => x >= 1 && x <= 10 && y >= 1 && y <= 8);
        const dve = dvePoGaussu(t);
        const sot = rastut ? sotyhKarty(p, dve) : 0;
        /* Ответ округляется однозначно: дробная часть не ровно половина. */
        return rastut && vListe && dve >= 24 && sot % 100 !== 50 && sot % 1 === 0;
      },
    );
  },
  text(p) {
    const ob = OBEKTY[num(p, 'ob')] as Obekt;
    const ms = MASSHTABY[num(p, 'ms')] as Masshtab;
    return `На фрагменте карты схематично изображены очертания ${ob.rod} (${ms.skazano}). Оцените приближённо площадь ${ob.rod}. Ответ дайте ${ms.edinica} с округлением до целого числа.`;
  },
  risunok(p) {
    const ob = OBEKTY[num(p, 'ob')] as Obekt;
    return kletka({
      w: num(p, 'w'),
      h: num(p, 'h'),
      figury: [
        {
          vid: 'mnogougolnik',
          tochki: izSpiska(spisok(p, 't')),
          zalivka: 'akcent',
          podpis: ob.podpis,
        },
      ],
      opisanie: `Фрагмент карты: очертания объекта «${ob.im}» на клетчатой сетке`,
    });
  },
  dve(p) {
    /* Ответ — целое число единиц: «удвоенная площадь» ответа = 2 · округлённое. */
    return 2 * Math.round(sotyhKarty(p, dvePoGaussu(izSpiska(spisok(p, 't')))) / 100);
  },
  etapy(p) {
    const t = izSpiska(spisok(p, 't'));
    const ms = MASSHTABY[num(p, 'ms')] as Masshtab;
    const dve = dvePoGaussu(t);
    const celye = celyeKletki(t, num(p, 'w'), num(p, 'h'));
    const sot = sotyhKarty(p, dve);
    const otvet = Math.round(sot / 100);
    return [
      etap(
        'Считаю клетки',
        `Целых клеток внутри контура — $${celye}$.`,
        `Неполные клетки по краю складываю по кусочкам: вместе они дают ещё примерно $${plTex(dve - 2 * celye)}$ ${kl(Math.round((dve - 2 * celye) / 2))}.`,
        `Всего примерно $${plTex(dve)}$ клеток.`,
      ),
      etap('Площадь клетки', ms.poyasnenie),
      etap(
        'Площадь и округление',
        `$${plTex(dve)} \\cdot ${tex(zapis(ms.vKletke, 100))} \\approx ${tex(zapis(Math.round(sot), 100))}$, округляю до целого: $${otvet}$.`,
      ),
    ];
  },
  hints(p, s) {
    const t = izSpiska(spisok(p, 't'));
    const ms = MASSHTABY[num(p, 'ms')] as Masshtab;
    const dve = dvePoGaussu(t);
    const celye = celyeKletki(t, num(p, 'w'), num(p, 'h'));
    const otvet = Math.round(sotyhKarty(p, dve) / 100);
    return [
      vopros(
        'Сколько целых клеток внутри контура?',
        String(celye),
        [String(celye + 3), String(Math.round(dve / 2) + 4)],
        s,
      ),
      vopros(
        'Чему равна площадь одной клетки?',
        tex(zapis(ms.vKletke, 100)).replace('{,}', ','),
        [ms.vKletke === 100 ? '0,25' : '1', ms.vKletke === 400 ? '2' : '4'],
        s + 1,
      ),
      vopros(
        'Чему примерно равна площадь?',
        String(otvet),
        [
          String(
            (celye * ms.vKletke) / 100 === otvet
              ? otvet + 3
              : Math.round((celye * ms.vKletke) / 100),
          ),
          String(otvet * 2),
        ],
        s + 2,
      ),
    ];
  },
  proverka(p) {
    /* Независимо: площадь по формуле Пика (подсчёт узлов), затем масштаб и округление. */
    const ms = MASSHTABY[num(p, 'ms')] as Masshtab;
    const pik = dvePloshchadiPoPiku(izSpiska(spisok(p, 't'))) / 2;
    return String(Math.round((pik * ms.vKletke) / 100));
  },
});

export const PROTOTIPY_09: Prototip[] = [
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
];
