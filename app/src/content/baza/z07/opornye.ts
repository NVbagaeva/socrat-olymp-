/**
 * База, №7: опорные задачи — один шаг из тех, из которых складывается
 * соответствие: прочитать период по значениям, найти угловой
 * коэффициент по двум точкам, значение и вершину функции, производную по
 * касательной. Ответ — число; независимый пересчёт сверяет pnpm test:baza.
 */

import { slovo, tex, zapis } from '@/lib/baza/chisla';
import type { BlokOpornyh, MikroZadacha, NavykOpornyh } from '@/lib/baza/types';

const zadachi = (slug: string, spisok: Omit<MikroZadacha, 'id'>[]): MikroZadacha[] =>
  spisok.map((z, i) => ({ ...z, id: `b7-${slug}-${String(i + 1).padStart(2, '0')}` }));

/** Пересчёт в плавающей точке → запись бланка (до миллионных). */
const bl = (x: number): string => zapis(Math.round(x * 1e6), 1e6);
/** Дробь p/q (конечная) → запись бланка и TeX. */
const drob = (p: number, q: number): string => (p === 0 ? '0' : zapis(q < 0 ? -p : p, Math.abs(q)));
/** Число в скобках, если отрицательное. */
const sk = (x: number): string => (x < 0 ? `(${x})` : String(x));

/* ── Процессы: значения по порядку ── */

const RYADY: { chto: string; ed: string; v: number[] }[] = [
  { chto: 'Температура воздуха по часам', ed: '°C', v: [12, 14, 17, 19, 18, 15] },
  { chto: 'Курс акции по дням', ed: 'руб.', v: [140, 150, 165, 160, 145, 155] },
  { chto: 'Давление пациента по часам', ed: 'мм рт. ст.', v: [130, 135, 128, 122, 126, 140] },
  { chto: 'Скорость автобуса по минутам', ed: 'км/ч', v: [0, 30, 50, 50, 20, 0] },
  { chto: 'Пульс бегуна по минутам', ed: 'уд./мин', v: [80, 110, 135, 150, 150, 120] },
  { chto: 'Продажи холодильников по месяцам', ed: 'шт.', v: [20, 26, 31, 27, 24, 35] },
];

const spisokZnacheniy = (v: readonly number[]): string =>
  v.map((x, i) => `${i + 1}-й — ${x}`).join(', ');

const blokRazmah: BlokOpornyh = {
  slug: 'razmah',
  nazvanie: 'Наибольшее и наименьшее за период',
  opisanie: 'Сравниваю все точки периода, включая концы',
  zapomni: 'Концы периода входят в период.',
  znak: '\\max - \\min',
  zadachi: zadachi(
    'razmah',
    RYADY.map(({ chto, ed, v }) => {
      const per = v.slice(1, 5);
      const otvet = Math.max(...per) - Math.min(...per);
      return {
        uslovie: `${chto} (${ed}): ${spisokZnacheniy(v)}. На сколько наибольшее значение со 2-го по 5-й отсчёт больше наименьшего за тот же период?`,
        otvet: String(otvet),
        podskazka: 'Берите только 2-й, 3-й, 4-й и 5-й отсчёты.',
        razbor: [
          `Значения периода: ${per.map((x) => `$${x}$`).join(', ')}.`,
          `Наибольшее $${Math.max(...per)}$, наименьшее $${Math.min(...per)}$: разница $${tex(String(otvet))}$.`,
        ],
        proverka: () =>
          bl(per.reduce((a, b) => Math.max(a, b)) - per.reduce((a, b) => Math.min(a, b))),
      };
    }),
  ),
};

const blokRost: BlokOpornyh = {
  slug: 'rost',
  nazvanie: 'Рост и падение',
  opisanie: 'Сколько раз величина выросла по сравнению с предыдущим отсчётом',
  zapomni: 'Рост — каждое следующее значение больше предыдущего.',
  znak: 'y_{i+1} > y_i',
  zadachi: zadachi(
    'rost',
    RYADY.map(({ chto, ed, v }) => {
      const raz = v.slice(1).filter((x, i) => x > (v[i] ?? 0)).length;
      return {
        uslovie: `${chto} (${ed}): ${spisokZnacheniy(v)}. Сколько раз значение было больше предыдущего?`,
        otvet: String(raz),
        podskazka: 'Сравните каждый отсчёт с соседом слева.',
        razbor: [
          `Сравниваю соседей: ${v
            .slice(1)
            .map((x, i) => `$${v[i]} ${x > (v[i] ?? 0) ? '<' : x < (v[i] ?? 0) ? '>' : '='} ${x}$`)
            .join(', ')}.`,
          `Знак «$<$» встретился $${raz}$ ${slovo(raz, ['раз', 'раза', 'раз'])}.`,
        ],
        proverka: () => String(v.filter((x, i) => i > 0 && x - (v[i - 1] ?? 0) > 0).length),
      };
    }),
  ),
};

/* ── Функции: угловой коэффициент, значение, вершина ── */

const TOCHKI: [number, number, number, number][] = [
  [-1, 2, 3, 4],
  [0, 3, 2, -1],
  [1, -2, 4, 4],
  [-2, 1, 1, -5],
  [-3, -1, 1, 1],
  [0, 0, 4, 3],
];

const blokKoef: BlokOpornyh = {
  slug: 'koefficient',
  nazvanie: 'Угловой коэффициент по двум точкам',
  opisanie: 'Треугольник под прямой: вертикальный катет к горизонтальному',
  zapomni:
    'Две точки → треугольник под прямой → вертикальный катет делю на горизонтальный. Прямая убывает — ставлю минус.',
  znak: 'k = \\operatorname{tg}\\alpha',
  zadachi: zadachi(
    'koefficient',
    TOCHKI.map(([x1, y1, x2, y2]) => {
      const otvet = drob(y2 - y1, x2 - x1);
      const gor = Math.abs(x2 - x1);
      const vert = Math.abs(y2 - y1);
      const rastet = (y2 - y1) * (x2 - x1) > 0;
      return {
        uslovie: `Прямая проходит через точки $(${x1}; ${y1})$ и $(${x2}; ${y2})$. Найдите её угловой коэффициент.`,
        otvet,
        podskazka:
          'Постройте под прямой прямоугольный треугольник и разделите вертикальный катет на горизонтальный.',
        razbor: [
          `Треугольник под прямой: горизонтальный катет от $x = ${x1}$ до $x = ${x2}$ — длина $${gor}$, вертикальный от $y = ${y1}$ до $y = ${y2}$ — длина $${vert}$.`,
          `Прямая ${rastet ? 'возрастает' : 'убывает — ставлю минус'}: $k = ${rastet ? '' : '-'}\\dfrac{${vert}}{${gor}} = ${tex(otvet)}$.`,
        ],
        proverka: () => bl((y2 - y1) / (x2 - x1)),
      };
    }),
  ),
};

/** [a, b, c, x]: значение ax² + bx + c в точке x. */
const ZNACHENIYA: [number, number, number, number][] = [
  [0, -7, 15, 3],
  [0, 4, -9, 1],
  [1, -8, 17, 2],
  [-1, 6, -5, 5],
  [2, -12, 20, 4],
  [-2, 4, 1, -1],
];

const mnogochlen = (a: number, b: number, c: number): string => {
  const chleny: string[] = [];
  const dob = (k: number, x: string) => {
    if (k === 0) return;
    const abs = Math.abs(k);
    const t = x === '' ? String(abs) : `${abs === 1 ? '' : abs}${x}`;
    chleny.push(chleny.length === 0 ? (k < 0 ? `-${t}` : t) : `${k < 0 ? '-' : '+'} ${t}`);
  };
  dob(a, 'x^2');
  dob(b, 'x');
  dob(c, '');
  return chleny.join(' ');
};

const blokZnachenie: BlokOpornyh = {
  slug: 'znachenie',
  nazvanie: 'Значение функции на конце отрезка',
  opisanie: 'Знак значения на концах — меняет ли функция знак',
  zapomni: 'Отрицательное $x$ подставляю в скобках.',
  znak: 'y(a),\\ y(b)',
  zadachi: zadachi(
    'znachenie',
    ZNACHENIYA.map(([a, b, c, x]) => {
      const y = a * x * x + b * x + c;
      return {
        uslovie: `Найдите значение функции $y = ${mnogochlen(a, b, c)}$ при $x = ${x}$.`,
        otvet: zapis(y, 1),
        podskazka: 'Подставьте $x$ и посчитайте по порядку действий.',
        razbor: [
          `$y(${x}) = ${a === 0 ? `${b}` : `${a} \\cdot ${sk(x)}^2 + ${sk(b)}`} \\cdot ${sk(x)} + ${sk(c)}$.`,
          `$y(${x}) = ${tex(zapis(y, 1))}$.`,
        ],
        proverka: () => bl(c + x * (b + a * x)),
      };
    }),
  ),
};

const VERSHINY: [number, number, number][] = [
  [1, -8, 17],
  [2, -12, 20],
  [-1, 6, -5],
  [1, 4, 7],
  [-2, -8, -3],
  [3, -6, 1],
];

const blokVershina: BlokOpornyh = {
  slug: 'vershina',
  nazvanie: 'Вершина параболы',
  opisanie: 'Где квадратичная функция меняет направление',
  zapomni: '$x_{\\text{в}} = -\\dfrac{b}{2a}$.',
  znak: '-\\dfrac{b}{2a}',
  zadachi: zadachi(
    'vershina',
    VERSHINY.map(([a, b, c]) => {
      const otvet = drob(-b, 2 * a);
      return {
        uslovie: `Найдите абсциссу вершины параболы $y = ${mnogochlen(a, b, c)}$.`,
        otvet,
        podskazka: '$x = -\\dfrac{b}{2a}$.',
        razbor: [`$x = -\\dfrac{${b}}{2 \\cdot ${sk(a)}} = ${tex(otvet)}$.`],
        proverka: () => {
          /* Независимо: середина между корнями уравнения y = c. */
          const x2 = -b / a;
          return bl((0 + x2) / 2);
        },
      };
    }),
  ),
};

/* ── Производная ── */

/** Касательная в точке (x0; y0) проходит ещё через (x1; y1). */
const KASATELNYE: [number, number, number, number][] = [
  [2, 0, 4, 2],
  [-1, 3, 1, -1],
  [0, 1, 4, 2],
  [1, -2, 3, 1],
  [-2, -1, 2, -3],
  [3, 2, 1, 2],
];

const blokKasatelnaya: BlokOpornyh = {
  slug: 'kasatelnaya',
  nazvanie: 'Производная по касательной',
  opisanie: 'Значение производной — угловой коэффициент касательной',
  zapomni: "$f'(x_0) = \\dfrac{y_1 - y_0}{x_1 - x_0}$ по двум точкам касательной.",
  znak: "f'(x_0) = k",
  zadachi: zadachi(
    'kasatelnaya',
    KASATELNYE.map(([x0, y0, x1, y1]) => {
      const otvet = drob(y1 - y0, x1 - x0);
      return {
        uslovie: `Касательная к графику функции $y = f(x)$ в точке $x_0 = ${x0}$ проходит через точки $(${x0}; ${y0})$ и $(${x1}; ${y1})$. Найдите $f'(${x0})$.`,
        otvet,
        podskazka: 'Найдите угловой коэффициент касательной.',
        razbor: [
          `$k = \\dfrac{${y1} - ${sk(y0)}}{${x1} - ${sk(x0)}} = \\dfrac{${y1 - y0}}{${x1 - x0}}$.`,
          `$f'(${x0}) = ${tex(otvet)}$.`,
        ],
        proverka: () => bl((y0 - y1) / (x0 - x1)),
      };
    }),
  ),
};

/** [a, h, c, x]: производная a(x − h)² + c в точке x. */
const PARABOLY: [number, number, number, number][] = [
  [1, 1, 2, 3],
  [-1, 2, 0, -1],
  [2, -1, 3, 0],
  [-2, 0, 4, 2],
  [1, -2, -1, 1],
  [-1, -1, 5, -3],
];

const blokParabola: BlokOpornyh = {
  slug: 'proizvodnaya-paraboly',
  nazvanie: 'Производная параболы',
  opisanie: 'Знак и значение производной слева и справа от вершины',
  zapomni: "$\\big(a(x - h)^2 + c\\big)' = 2a(x - h)$.",
  znak: '2a(x - h)',
  zadachi: zadachi(
    'proizvodnaya-paraboly',
    PARABOLY.map(([a, h, c, x]) => {
      const otvet = 2 * a * (x - h);
      const vnutri = h === 0 ? 'x' : `x ${h > 0 ? '-' : '+'} ${Math.abs(h)}`;
      const koef = a === 1 ? '' : a === -1 ? '-' : String(a);
      return {
        uslovie: `Найдите значение производной функции $y = ${koef}(${vnutri})^2 ${c < 0 ? '-' : '+'} ${Math.abs(c)}$ в точке $x = ${x}$.`,
        otvet: zapis(otvet, 1),
        podskazka: "$y' = 2a(x - h)$.",
        razbor: [
          `$y' = ${2 * a}(${vnutri})$.`,
          `$y'(${x}) = ${2 * a} \\cdot ${sk(x - h)} = ${tex(zapis(otvet, 1))}$.`,
        ],
        proverka: () => {
          const f = (t: number) => a * (t - h) ** 2 + c;
          return bl(Math.round(((f(x + 1e-4) - f(x - 1e-4)) / 2e-4) * 1e4) / 1e4);
        },
      };
    }),
  ),
};

export const OPORNYE_07: NavykOpornyh[] = [
  {
    id: 'processy',
    nazvanie: 'Читаем процесс',
    lead: 'Наибольшее, наименьшее, рост и падение по значениям',
    ton: 'green',
    bloki: [blokRazmah, blokRost],
  },
  {
    id: 'funkcii',
    nazvanie: 'Функции и прямые',
    lead: 'Угловой коэффициент, значение на конце отрезка, вершина',
    ton: 'blue',
    bloki: [blokKoef, blokZnachenie, blokVershina],
  },
  {
    id: 'proizvodnaya',
    nazvanie: 'Производная',
    lead: 'Значение производной по касательной и по формуле',
    ton: 'orange',
    bloki: [blokKasatelnaya, blokParabola],
  },
];
