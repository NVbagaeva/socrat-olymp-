/**
 * База, №4: опорные задачи — короткие вычисления на один шаг. Из них
 * складывается любая задача номера: порядок действий, деление на дробь,
 * корень в конце, степени десяти, перевод единиц, выразить неизвестную.
 * Ответ считается точно (дробью), независимый пересчёт — в плавающей
 * точке; их сверяет pnpm test:baza.
 */

import { tex, zapis } from '@/lib/baza/chisla';
import type { BlokOpornyh, MikroZadacha, NavykOpornyh } from '@/lib/baza/types';
import { q, zq, type Q } from '@/lib/baza/z12/chast2-obshchee';

const zadachi = (slug: string, spisok: Omit<MikroZadacha, 'id'>[]): MikroZadacha[] =>
  spisok.map((z, i) => ({ ...z, id: `b4-${slug}-${String(i + 1).padStart(2, '0')}` }));

/** Ответ в TeX. */
const t = (a: Q): string => tex(zq(a));
/** Десятичное число в TeX. */
const d = (x: number): string => String(x).replace('.', '{,}');
/** Пересчёт в плавающей точке → запись бланка (до миллионных). */
const bl = (x: number): string => zapis(Math.round(x * 1e6), 1e6);

/* ── Блок 1. Порядок действий: C = a + k(t − t0) ── */
const PORYADOK: [number, number, number, number][] = [
  [150, 10, 5, 17],
  [200, 12, 3, 23],
  [90, 7, 10, 26],
  [300, 15, 5, 9],
  [120, 9, 4, 30],
  [250, 11, 6, 20],
];

const blokPoryadok: BlokOpornyh = {
  slug: 'poryadok',
  nazvanie: 'Порядок действий',
  opisanie: 'Скобка, потом умножение, потом сложение',
  zapomni: 'Скобки $\\to$ степени $\\to$ умножение и деление $\\to$ сложение и вычитание.',
  znak: 'a + k(t - t_0)',
  zadachi: zadachi(
    'poryadok',
    PORYADOK.map(([a, k, t0, tt]) => {
      const otvet = q(a + k * (tt - t0));
      return {
        uslovie: `Вычислите $C = ${a} + ${k}(t - ${t0})$ при $t = ${tt}$.`,
        otvet: zq(otvet),
        podskazka: 'Сначала скобка, потом умножение, сложение — последним.',
        razbor: [
          `Скобка: $${tt} - ${t0} = ${tt - t0}$.`,
          `Умножение: $${k} \\cdot ${tt - t0} = ${k * (tt - t0)}$.`,
          `$C = ${a} + ${k * (tt - t0)} = ${t(otvet)}$.`,
        ],
        proverka: () => bl(a + k * tt - k * t0),
      };
    }),
  ),
};

/* ── Блок 2. Деление на дробь: R = a / (2 sin α) ── */
const DROBI: [number, number, number][] = [
  [12, 3, 5],
  [7, 1, 4],
  [9, 3, 4],
  [15, 5, 6],
  [8, 2, 5],
  [21, 7, 8],
  [5, 4, 5],
];

const blokDrobi: BlokOpornyh = {
  slug: 'drobi',
  nazvanie: 'Деление на дробь',
  opisanie: 'Разделить на дробь — умножить на перевёрнутую',
  zapomni: '$a : \\dfrac{m}{n} = a \\cdot \\dfrac{n}{m}$.',
  znak: '\\dfrac{a}{2\\sin\\alpha}',
  zadachi: zadachi(
    'drobi',
    DROBI.map(([a, m, n]) => {
      const zn = q(2 * m, n);
      const otvet = q(a * n, 2 * m);
      const znTex = zn[1] === 1 ? String(zn[0]) : `\\dfrac{${zn[0]}}{${zn[1]}}`;
      return {
        uslovie: `Вычислите $R = \\dfrac{a}{2\\sin\\alpha}$ при $a = ${a}$ и $\\sin\\alpha = \\dfrac{${m}}{${n}}$.`,
        otvet: zq(otvet),
        podskazka: 'Сначала найди знаменатель $2\\sin\\alpha$, потом раздели на него.',
        razbor: [
          `$2\\sin\\alpha = 2 \\cdot \\dfrac{${m}}{${n}} = ${znTex}$.`,
          `$R = ${a} : ${znTex} = ${t(otvet)}$.`,
        ],
        proverka: () => bl(a / (2 * Math.sin(Math.asin(m / n)))),
      };
    }),
  ),
};

/* ── Блок 3. Корень в конце: v = √(2gh), g = 10 ── */
const KORNI = [50, 200, 450, 18, 128, 32];

const blokKorni: BlokOpornyh = {
  slug: 'korni',
  nazvanie: 'Корень в конце',
  opisanie: 'Сначала всё под корнем, потом корень',
  zapomni: 'Сначала целиком считаю подкоренное выражение, корень извлекаю последним.',
  znak: '\\sqrt{2gh}',
  zadachi: zadachi(
    'korni',
    KORNI.map((h10) => {
      const h = h10 / 10;
      const pod = 2 * h10;
      const otvet = q(Math.round(Math.sqrt(pod)));
      return {
        uslovie: `Вычислите $v = \\sqrt{2gh}$ при $g = 10$ и $h = ${d(h)}$.`,
        otvet: zq(otvet),
        podskazka: 'Перемножь $2$, $g$ и $h$, а потом извлеки корень.',
        razbor: [
          `Под корнем: $2 \\cdot 10 \\cdot ${d(h)} = ${pod}$.`,
          `$v = \\sqrt{${pod}} = ${t(otvet)}$.`,
        ],
        proverka: () => bl(Math.sqrt(2 * 10 * h)),
      };
    }),
  ),
};

/* ── Блок 4. Степени десяти: W = CU²/2, C = 10^{-k} ── */
const STEPENI: [number, number][] = [
  [4, 20],
  [3, 10],
  [4, 100],
  [6, 300],
  [5, 40],
  [3, 30],
];

const blokStepeni: BlokOpornyh = {
  slug: 'stepeni',
  nazvanie: 'Степени десяти',
  opisanie: 'Отрицательная степень десяти — это десятичная дробь',
  zapomni: '$10^{-k}$ — это $0{,}0\\ldots01$, где единица стоит на $k$-м месте после запятой.',
  znak: '10^{-4}',
  zadachi: zadachi(
    'stepeni',
    STEPENI.map(([k, U]) => {
      const C = q(1, 10 ** k);
      const cu = q(U * U, 10 ** k);
      const otvet = q(U * U, 2 * 10 ** k);
      return {
        uslovie: `Вычислите $W = \\dfrac{CU^2}{2}$ при $C = 10^{-${k}}$ и $U = ${U}$.`,
        otvet: zq(otvet),
        podskazka: `В записи $10^{-${k}}$ после запятой ${k} знаков.`,
        razbor: [
          `$C = ${t(C)}$, $U^2 = ${U * U}$.`,
          `$CU^2 = ${t(cu)}$, $W = ${t(cu)} : 2 = ${t(otvet)}$.`,
        ],
        proverka: () => bl((10 ** -k * U ** 2) / 2),
      };
    }),
  ),
};

/* ── Блок 5. Перевод единиц: s = nl, сантиметры в километры ── */
const EDINICY: [number, number][] = [
  [2000, 75],
  [3000, 60],
  [1200, 80],
  [5000, 70],
  [2500, 64],
  [4000, 55],
];

const blokEdinicy: BlokOpornyh = {
  slug: 'edinicy',
  nazvanie: 'Перевод единиц',
  opisanie: 'Сантиметры в километры',
  zapomni: '$1$ км $= 1000$ м $= 100\\,000$ см.',
  znak: ': 100\\,000',
  zadachi: zadachi(
    'edinicy',
    EDINICY.map(([n, l]) => {
      const otvet = q(n * l, 100000);
      return {
        uslovie: `Человек сделал ${n} шагов длиной ${l} см. Найдите пройденный путь $s = nl$ в километрах.`,
        otvet: zq(otvet),
        podskazka: 'Посчитай путь в сантиметрах и раздели на $100\\,000$.',
        razbor: [
          `$s = ${n} \\cdot ${l} = ${n * l}$ см.`,
          `$${n * l} : 100\\,000 = ${t(otvet)}$ км.`,
        ],
        proverka: () => bl((n * l) / 100 / 1000),
      };
    }),
  ),
};

/* ── Блок 6. Выразить неизвестную ── */
const blokVyrazit: BlokOpornyh = {
  slug: 'vyrazit',
  nazvanie: 'Выразить неизвестную',
  opisanie: 'Найти букву, которая стоит не слева',
  zapomni: 'Неизвестный множитель $=$ произведение $:$ известный множитель.',
  znak: 'm = \\dfrac{F}{a}',
  zadachi: zadachi('vyrazit', [
    {
      uslovie: 'Из формулы $F = ma$ найдите $m$, если $F = 126$ и $a = 9$.',
      otvet: '14',
      podskazka: '$m$ — неизвестный множитель.',
      razbor: ['$m = \\dfrac{F}{a}$.', '$m = \\dfrac{126}{9} = 14$.'],
      proverka: () => bl(126 / 9),
    },
    {
      uslovie: 'Из формулы $P = I^2R$ найдите $R$, если $P = 288$ и $I = 4$.',
      otvet: '18',
      podskazka: 'Делим на квадрат силы тока, а не на саму силу тока.',
      razbor: ['$R = \\dfrac{P}{I^2}$.', '$R = \\dfrac{288}{16} = 18$.'],
      proverka: () => bl(288 / 4 ** 2),
    },
    {
      uslovie: 'Из формулы $F = kx$ найдите $x$, если $F = 45$ и $k = 300$.',
      otvet: '0,15',
      podskazka: 'Делим силу на жёсткость.',
      razbor: ['$x = \\dfrac{F}{k}$.', '$x = \\dfrac{45}{300} = 0{,}15$.'],
      proverka: () => bl(45 / 300),
    },
    {
      uslovie: 'Из формулы $V = abc$ найдите $a$, если $V = 90$, $b = 3$ и $c = 7{,}5$.',
      otvet: '4',
      podskazka: 'Сначала найди произведение $bc$.',
      razbor: [
        '$a = \\dfrac{V}{bc}$, $bc = 3 \\cdot 7{,}5 = 22{,}5$.',
        '$a = \\dfrac{90}{22{,}5} = 4$.',
      ],
      proverka: () => bl(90 / 3 / 7.5),
    },
    {
      uslovie:
        'Из формулы $S = \\dfrac{1}{2}bc\\sin\\alpha$ найдите $\\sin\\alpha$, если $S = 12$, $b = 6$ и $c = 10$.',
      otvet: '0,4',
      podskazka: 'Сначала умножь обе части на 2.',
      razbor: ['$\\sin\\alpha = \\dfrac{2S}{bc}$.', '$\\sin\\alpha = \\dfrac{24}{60} = 0{,}4$.'],
      proverka: () => bl((2 * 12) / (6 * 10)),
    },
    {
      uslovie:
        'Из формулы $r = \\dfrac{a + b - c}{2}$ найдите $c$, если $a = 9$, $b = 40$ и $r = 4$.',
      otvet: '41',
      podskazka: 'Умножь обе части на 2: $2r = a + b - c$.',
      razbor: ['$c = a + b - 2r$.', '$c = 9 + 40 - 8 = 41$.'],
      proverka: () => bl(9 + 40 - 2 * 4),
    },
    {
      uslovie: 'Из формулы $E = mgh$ найдите $m$, если $E = 490$, $g = 9{,}8$ и $h = 10$.',
      otvet: '5',
      podskazka: 'Делим энергию на произведение $gh$.',
      razbor: ['$m = \\dfrac{E}{gh}$, $gh = 98$.', '$m = \\dfrac{490}{98} = 5$.'],
      proverka: () => bl(490 / (9.8 * 10)),
    },
  ]),
};

export const OPORNYE_04: NavykOpornyh[] = [
  {
    id: 'schet',
    nazvanie: 'Считаем по формуле',
    lead: 'Подставить числа и посчитать в правильном порядке',
    ton: 'blue',
    bloki: [blokPoryadok, blokDrobi, blokKorni],
  },
  {
    id: 'perevod',
    nazvanie: 'Единицы и неизвестная',
    lead: 'Степени десяти, перевод единиц и неизвестная не слева',
    ton: 'orange',
    bloki: [blokStepeni, blokEdinicy, blokVyrazit],
  },
];
