/**
 * База, №9: опорные задачи — один шаг площади по клеткам: треугольник и
 * трапеция по сторонам на сетке, прямоугольник минус углы, круг по
 * отношению радиусов, сектор, площадь клетки на плане. Ответ — запись
 * бланка, пересчёт — независимой формулой; их сверяет pnpm test:baza.
 */

import { slovo, tex, zapis } from '@/lib/baza/chisla';
import type { BlokOpornyh, MikroZadacha, NavykOpornyh } from '@/lib/baza/types';

const zadachi = (slug: string, spisok: Omit<MikroZadacha, 'id'>[]): MikroZadacha[] =>
  spisok.map((z, i) => ({ ...z, id: `b9-${slug}-${String(i + 1).padStart(2, '0')}` }));

/** Число → запись бланка (до сотых). */
const bl = (x: number): string => zapis(Math.round(x * 100), 100);
/** Число → TeX. */
const t = (x: number): string => tex(bl(x));

const KL = 'клетка $1 \\times 1$';
const kl = (n: number): string => `${n} ${slovo(n, ['клетку', 'клетки', 'клеток'])}`;
const kletok = (n: number): string => `${n} ${slovo(n, ['клетка', 'клетки', 'клеток'])}`;

/* ── Блок 1. Треугольник: S = ah/2 ── */
const TREUG: [number, number][] = [
  [6, 4],
  [5, 3],
  [7, 2],
  [3, 5],
  [8, 5],
  [4, 7],
];

const blokTreugolnik: BlokOpornyh = {
  slug: 'treugolnik',
  nazvanie: 'Треугольник',
  opisanie: 'Сторона и высота по линиям сетки',
  zapomni: '$S = \\dfrac{1}{2}ah$: сторона и высота — по клеткам.',
  znak: '\\tfrac12 ah',
  zadachi: zadachi(
    'treugolnik',
    TREUG.map(([a, h]) => ({
      uslovie: `Сторона треугольника идёт по линии сетки и занимает ${kl(a)}, высота к ней — ${kletok(h)} (${KL}). Найдите площадь треугольника.`,
      otvet: bl((a * h) / 2),
      podskazka: 'Половина произведения стороны на высоту.',
      razbor: [
        `$a = ${a}$, $h = ${h}$.`,
        `$S = \\dfrac{1}{2} \\cdot ${a} \\cdot ${h} = ${t((a * h) / 2)}$.`,
      ],
      proverka: () => bl(a * h * 0.5),
    })),
  ),
};

/* ── Блок 2. Трапеция: S = (a + b)h/2 ── */
const TRAP: [number, number, number][] = [
  [7, 3, 3],
  [6, 2, 4],
  [5, 2, 3],
  [8, 4, 5],
  [9, 1, 2],
  [6, 3, 5],
];

const blokTrapeciya: BlokOpornyh = {
  slug: 'trapeciya',
  nazvanie: 'Трапеция',
  opisanie: 'Полусумма оснований на высоту',
  zapomni: '$S = \\dfrac{a + b}{2} \\cdot h$.',
  znak: '\\tfrac{a+b}{2}h',
  zadachi: zadachi(
    'trapeciya',
    TRAP.map(([a, b, h]) => ({
      uslovie: `Основания трапеции идут по линиям сетки: ${a} и ${kletok(b)}, расстояние между ними — ${kletok(h)} (${KL}). Найдите площадь трапеции.`,
      otvet: bl(((a + b) * h) / 2),
      podskazka: 'Сложите основания, разделите пополам и умножьте на высоту.',
      razbor: [
        `Полусумма оснований: $\\dfrac{${a} + ${b}}{2} = ${t((a + b) / 2)}$.`,
        `$S = ${t((a + b) / 2)} \\cdot ${h} = ${t(((a + b) * h) / 2)}$.`,
      ],
      proverka: () => bl(a * h * 0.5 + b * h * 0.5),
    })),
  ),
};

/* ── Блок 3. Прямоугольник минус углы ── */
/** Прямоугольник w×h и катеты угловых треугольников. */
const DOSTR: [number, number, [number, number][]][] = [
  [
    5,
    5,
    [
      [5, 2],
      [4, 3],
      [1, 5],
    ],
  ],
  [
    4,
    3,
    [
      [4, 2],
      [1, 1],
      [3, 3],
    ],
  ],
  [
    6,
    4,
    [
      [6, 1],
      [3, 4],
      [3, 3],
    ],
  ],
  [
    5,
    4,
    [
      [5, 3],
      [2, 1],
      [3, 4],
    ],
  ],
  [
    4,
    4,
    [
      [3, 1],
      [3, 1],
      [3, 1],
      [3, 1],
    ],
  ],
  [
    5,
    5,
    [
      [4, 1],
      [4, 1],
      [4, 1],
      [4, 1],
    ],
  ],
];

const blokDostroit: BlokOpornyh = {
  slug: 'dostroit',
  nazvanie: 'Прямоугольник минус углы',
  opisanie: 'Обвести фигуру и вычесть лишние треугольники',
  zapomni:
    '$S = S_{\\text{прям}} - S_1 - S_2 - \\ldots$ — каждый угол $\\dfrac{1}{2}$ катет $\\cdot$ катет.',
  znak: 'S_1 - S_2',
  zadachi: zadachi(
    'dostroit',
    DOSTR.map(([w, h, ugly]) => {
      const lishnee = ugly.reduce((s, [x, y]) => s + (x * y) / 2, 0);
      const S = w * h - lishnee;
      const spisok = ugly.map(([x, y]) => `${x}$ и $${y}`).join('$; $');
      return {
        uslovie: `Фигуру обвели прямоугольником $${w} \\times ${h}$ по линиям сетки. Лишние куски — прямоугольные треугольники с катетами $${spisok}$ клеток. Найдите площадь фигуры (${KL}).`,
        otvet: bl(S),
        podskazka: 'Каждый угловой треугольник — половина произведения катетов.',
        razbor: [
          `Прямоугольник: $${w} \\cdot ${h} = ${w * h}$.`,
          `Углы: ${ugly.map(([x, y]) => `$\\dfrac{1}{2} \\cdot ${x} \\cdot ${y} = ${t((x * y) / 2)}$`).join(', ')}, вместе $${t(lishnee)}$.`,
          `$S = ${w * h} - ${t(lishnee)} = ${t(S)}$.`,
        ],
        proverka: () => bl((2 * w * h - ugly.reduce((s, [x, y]) => s + x * y, 0)) / 2),
      };
    }),
  ),
};

/* ── Блок 4. Круги: площадь как квадрат радиуса ── */
/** Площадь малого круга, радиусы r < R; kolco — найти кольцо. */
const KRUGI: [number, number, number, boolean][] = [
  [5, 1, 3, true],
  [7, 1, 2, false],
  [12, 2, 4, true],
  [3, 1, 4, false],
  [8, 1, 3, false],
  [20, 2, 3, true],
];

const blokKrug: BlokOpornyh = {
  slug: 'krug',
  nazvanie: 'Круги',
  opisanie: 'Площадь растёт как квадрат радиуса',
  zapomni: '$\\dfrac{S_2}{S_1} = \\dfrac{R^2}{r^2}$.',
  znak: '\\pi r^2',
  zadachi: zadachi(
    'krug',
    KRUGI.map(([s, r, R, kolco]) => {
      const bolshoy = (s * R * R) / (r * r);
      const otvet = kolco ? bolshoy - s : bolshoy;
      return {
        uslovie: `Радиусы двух кругов с общим центром — ${r} и ${kletok(R)}, площадь меньшего круга равна ${s}. Найдите площадь ${kolco ? 'кольца между ними' : 'большего круга'}.`,
        otvet: bl(otvet),
        podskazka: 'Отношение площадей — квадрат отношения радиусов.',
        razbor: [
          `Больший круг: $${s} \\cdot \\dfrac{${R}^2}{${r}^2} = ${t(bolshoy)}$.`,
          kolco ? `Кольцо: $${t(bolshoy)} - ${s} = ${t(otvet)}$.` : `Ответ: $${t(otvet)}$.`,
        ],
        proverka: () => bl(kolco ? (s * (R * R - r * r)) / (r * r) : s * (R / r) ** 2),
      };
    }),
  ),
};

/* ── Блок 5. Сектор: доля круга ── */
/** Площадь круга и число шагов по 45°. */
const SEKTOR: [number, number][] = [
  [48, 3],
  [40, 2],
  [24, 5],
  [32, 6],
  [56, 7],
  [16, 1],
];

const blokSektor: BlokOpornyh = {
  slug: 'sektor',
  nazvanie: 'Сектор',
  opisanie: 'Доля круга по углу',
  zapomni:
    '$S_{\\text{сект}} = S \\cdot \\dfrac{\\alpha}{360^\\circ}$; на сетке угол кратен $45^\\circ$.',
  znak: '\\tfrac{\\alpha}{360^\\circ}',
  zadachi: zadachi(
    'sektor',
    SEKTOR.map(([s, k]) => ({
      uslovie: `Площадь круга равна ${s}. Найдите площадь сектора этого круга с центральным углом $${45 * k}^\\circ$.`,
      otvet: bl((s * k) / 8),
      podskazka: 'Какую часть от $360^\\circ$ составляет угол сектора?',
      razbor: [
        `Доля круга: $\\dfrac{${45 * k}^\\circ}{360^\\circ} = \\dfrac{${k}}{8}$.`,
        `$S = ${s} \\cdot \\dfrac{${k}}{8} = ${t((s * k) / 8)}$.`,
      ],
      proverka: () => bl((s * 45 * k) / 360),
    })),
  ),
};

/* ── Блок 6. План: площадь клетки ── */
/** Число клеток и сторона клетки, м. */
const PLAN: [number, number][] = [
  [12, 2],
  [9, 3],
  [15, 2],
  [6, 5],
  [20, 1.5],
  [8, 4],
];

const blokPlan: BlokOpornyh = {
  slug: 'plan',
  nazvanie: 'Клетка на плане',
  opisanie: 'Сторона клетки в метрах — площадь клетки в квадрате',
  zapomni: 'Сторона клетки $c$ м — площадь клетки $c^2$ м$^2$.',
  znak: 'n \\cdot c^2',
  zadachi: zadachi(
    'plan',
    PLAN.map(([n, c]) => ({
      uslovie: `Постройка на плане занимает ${kl(n)}, сторона клетки соответствует $${t(c)}$ м. Найдите площадь постройки в квадратных метрах.`,
      otvet: bl(n * c * c),
      podskazka: 'Сначала площадь одной клетки.',
      razbor: [
        `Площадь клетки: $${t(c)} \\cdot ${t(c)} = ${t(c * c)}$ м$^2$.`,
        `$S = ${n} \\cdot ${t(c * c)} = ${t(n * c * c)}$ м$^2$.`,
      ],
      proverka: () => bl(n * c ** 2),
    })),
  ),
};

export const OPORNYE_09: NavykOpornyh[] = [
  {
    id: 'mnogougolniki',
    nazvanie: 'Многоугольники по клеткам',
    lead: 'Формулы площади и достраивание до прямоугольника',
    ton: 'blue',
    bloki: [blokTreugolnik, blokTrapeciya, blokDostroit],
  },
  {
    id: 'krugi-plan',
    nazvanie: 'Круги и план',
    lead: 'Площадь круга, сектора и клетки на плане',
    ton: 'orange',
    bloki: [blokKrug, blokSektor, blokPlan],
  },
];
