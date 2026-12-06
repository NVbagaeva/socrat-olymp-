/**
 * База, задание «Числа и неравенства»: опорные задачи — короткие шаги,
 * из которых складывается соответствие: оценить корень и логарифм,
 * найти дробь, решить неравенство методом интервалов, показательное,
 * логарифмическое, область определения корня. Ответ пересчитывается
 * независимо (перебором или Math); их сверяет pnpm test:baza.
 */

import type { BlokOpornyh, MikroZadacha, NavykOpornyh } from '@/lib/baza/types';

const zadachi = (slug: string, spisok: Omit<MikroZadacha, 'id'>[]): MikroZadacha[] =>
  spisok.map((z, i) => ({ ...z, id: `b18-${slug}-${String(i + 1).padStart(2, '0')}` }));

/** Сколько целых x из [−50; 50] подходит. */
const celyh = (f: (x: number) => boolean): number => {
  let n = 0;
  for (let x = -50; x <= 50; x += 1) if (f(x)) n += 1;
  return n;
};

/* ── Блок 1. Корень между целыми ── */
const KORNI = [30, 50, 75, 12, 90, 40];

const blokKorni: BlokOpornyh = {
  slug: 'korni',
  nazvanie: 'Корень между целыми',
  opisanie: 'Найти два соседних квадрата',
  zapomni: '$n^2 < a < (n + 1)^2 \\Rightarrow n < \\sqrt{a} < n + 1$.',
  znak: '\\sqrt{a}',
  zadachi: zadachi(
    'korni',
    KORNI.map((a) => {
      const n = Math.floor(Math.sqrt(a));
      return {
        uslovie: `Между какими соседними целыми числами лежит $\\sqrt{${a}}$? В ответе укажите меньшее.`,
        otvet: String(n),
        podskazka: `Вспомни квадраты чисел рядом с $${a}$.`,
        razbor: [
          `$${n}^2 = ${n * n}$, $${n + 1}^2 = ${(n + 1) ** 2}$.`,
          `$${n * n} < ${a} < ${(n + 1) ** 2}$, значит, $${n} < \\sqrt{${a}} < ${n + 1}$; меньшее — $${n}$.`,
        ],
        proverka: () => String(Math.floor(Math.sqrt(a))),
      };
    }),
  ),
};

/* ── Блок 2. Логарифм между целыми ── */
const LOGI: [number, number][] = [
  [2, 20],
  [2, 50],
  [3, 50],
  [2, 100],
  [3, 20],
  [5, 40],
];

const blokLogi: BlokOpornyh = {
  slug: 'logi',
  nazvanie: 'Логарифм между целыми',
  opisanie: 'Найти две соседние степени основания',
  zapomni: '$b^n < a < b^{n + 1} \\Rightarrow n < \\log_b a < n + 1$.',
  znak: '\\log_b a',
  zadachi: zadachi(
    'logi',
    LOGI.map(([b, a]) => {
      let n = 0;
      while (b ** (n + 1) < a) n += 1;
      return {
        uslovie: `Между какими соседними целыми числами лежит $\\log_${b} ${a}$? В ответе укажите меньшее.`,
        otvet: String(n),
        podskazka: `Выпиши степени числа $${b}$: $${b}$, $${b * b}$, $${b ** 3}$…`,
        razbor: [
          `$${b}^${n} = ${b ** n}$, $${b}^${n + 1} = ${b ** (n + 1)}$.`,
          `$${b ** n} < ${a} < ${b ** (n + 1)}$, значит, $${n} < \\log_${b} ${a} < ${n + 1}$; меньшее — $${n}$.`,
        ],
        proverka: () => String(Math.floor(Math.log(a) / Math.log(b) + 1e-12)),
      };
    }),
  ),
};

/* ── Блок 3. Число на отрезке: дробь и отрицательная степень ── */
const DROBI: [string, number, string][] = [
  ['\\dfrac{17}{5}', 17 / 5, '$\\dfrac{17}{5} = 3{,}4$'],
  ['(0{,}8)^{-1}', 1 / 0.8, '$(0{,}8)^{-1} = \\dfrac{10}{8} = 1{,}25$'],
  ['\\dfrac{23}{4}', 23 / 4, '$\\dfrac{23}{4} = 5{,}75$'],
  ['(0{,}4)^{-1}', 1 / 0.4, '$(0{,}4)^{-1} = \\dfrac{10}{4} = 2{,}5$'],
  ['\\dfrac{29}{8}', 29 / 8, '$\\dfrac{29}{8} = 3{,}625$'],
  ['(0{,}4)^{-2}', 0.4 ** -2, '$(0{,}4)^{-2} = 2{,}5^2 = 6{,}25$'],
];

const blokDrobi: BlokOpornyh = {
  slug: 'drobi',
  nazvanie: 'Дробь и степень на прямой',
  opisanie: 'Перевести в десятичную и найти отрезок',
  zapomni: '$(0{,}d)^{-1} = \\dfrac{1}{0{,}d}$: перевернуть дробь.',
  znak: '(0{,}8)^{-1}',
  zadachi: zadachi(
    'drobi',
    DROBI.map(([t, x, shag]) => {
      const n = Math.floor(x + 1e-12);
      return {
        uslovie: `Какому отрезку $[n;\\,n + 1]$ с целым $n$ принадлежит число $${t}$? В ответе укажите $n$.`,
        otvet: String(n),
        podskazka: 'Переведи число в десятичную запись.',
        razbor: [shag + '.', `Число на отрезке $[${n};\\,${n + 1}]$, $n = ${n}$.`],
        proverka: () => String(Math.floor(x + 1e-12)),
      };
    }),
  ),
};

/* ── Блок 4. Метод интервалов: сколько целых решений ── */
const INTERVALY: [number, number, boolean][] = [
  [-3, 2, false],
  [-1, 6, false],
  [-4, 4, true],
  [0, 7, true],
  [-5, 1, false],
  [2, 9, true],
];

const blokIntervaly: BlokOpornyh = {
  slug: 'intervaly',
  nazvanie: 'Метод интервалов',
  opisanie: 'Нули, знаки на промежутках, выколотые точки',
  zapomni: 'Нуль знаменателя всегда выколот; нуль числителя входит, если неравенство нестрогое.',
  znak: '\\dfrac{x - a}{x - b}',
  zadachi: zadachi(
    'intervaly',
    INTERVALY.map(([a, b, drob]) => {
      const f = drob
        ? (x: number) => x !== b && (x - a) / (x - b) <= 0
        : (x: number) => (x - a) * (x - b) <= 0;
      const n = drob ? b - a : b - a + 1;
      const zn = (c: number) => (c < 0 ? `x + ${-c}` : c === 0 ? 'x' : `x - ${c}`);
      const ner = drob ? `\\dfrac{${zn(a)}}{${zn(b)}} \\le 0` : `(${zn(a)})(${zn(b)}) \\le 0`;
      const resh = drob ? `[${a};\\,${b})` : `[${a};\\,${b}]`;
      return {
        uslovie: `Сколько целых решений у неравенства $${ner}$?`,
        otvet: String(n),
        podskazka: drob
          ? 'Нуль знаменателя в решение не входит.'
          : 'Произведение не больше нуля между корнями, корни входят.',
        razbor: [
          `Нули: $${a}$ и $${b}$; между ними выражение отрицательно.`,
          drob
            ? `$x = ${b}$ обнуляет знаменатель — выколото. Решение $${resh}$, целых — $${n}$.`
            : `Решение $${resh}$, целых — $${n}$.`,
        ],
        proverka: () => String(celyh(f)),
      };
    }),
  ),
};

/* ── Блок 5. Показательные и логарифмические ── */
const STEPENI: { uslovie: string; f: (x: number) => boolean; razbor: string[]; otvet: number }[] = [
  {
    uslovie: 'Найдите наименьшее целое решение неравенства $2^x > 8$.',
    f: (x) => 2 ** x > 8,
    razbor: ['$8 = 2^3$, основание больше $1$: $x > 3$.', 'Наименьшее целое — $4$.'],
    otvet: 4,
  },
  {
    uslovie: 'Найдите наибольшее целое решение неравенства $\\left(\\dfrac{1}{3}\\right)^x > 9$.',
    f: (x) => (1 / 3) ** x > 9 + 1e-9,
    razbor: [
      '$9 = \\left(\\dfrac{1}{3}\\right)^{-2}$, основание меньше $1$, знак меняется: $x < -2$.',
      'Наибольшее целое — $-3$.',
    ],
    otvet: -3,
  },
  {
    uslovie: 'Сколько целых решений у неравенства $\\log_2 x < 3$?',
    f: (x) => x > 0 && Math.log2(x) < 3,
    razbor: ['$\\log_2 x < \\log_2 8$, и $x > 0$: $0 < x < 8$.', 'Целые $1, \\ldots, 7$ — их $7$.'],
    otvet: 7,
  },
  {
    uslovie: 'Сколько целых решений у неравенства $\\log_3 x \\le 2$?',
    f: (x) => x > 0 && Math.log(x) / Math.log(3) <= 2 + 1e-12,
    razbor: [
      '$\\log_3 x \\le \\log_3 9$, и $x > 0$: $0 < x \\le 9$.',
      'Целые $1, \\ldots, 9$ — их $9$.',
    ],
    otvet: 9,
  },
  {
    uslovie: 'Найдите наименьшее целое решение неравенства $5^{x} \\ge \\dfrac{1}{25}$.',
    f: (x) => 5 ** x >= 1 / 25 - 1e-12,
    razbor: ['$\\dfrac{1}{25} = 5^{-2}$: $x \\ge -2$.', 'Наименьшее целое — $-2$.'],
    otvet: -2,
  },
  {
    uslovie: 'Сколько целых решений у неравенства $\\log_{0{,}5} x > -2$?',
    f: (x) => x > 0 && Math.log(x) / Math.log(0.5) > -2 + 1e-12,
    razbor: [
      '$-2 = \\log_{0{,}5} 4$, основание меньше $1$, знак меняется: $0 < x < 4$.',
      'Целые $1$, $2$, $3$ — их $3$.',
    ],
    otvet: 3,
  },
];

const zapisCelogo = (n: number): string => (n < 0 ? `−${-n}` : String(n));

const blokStepeni: BlokOpornyh = {
  slug: 'stepeni',
  nazvanie: 'Степени и логарифмы',
  opisanie: 'Основание больше единицы или меньше',
  zapomni:
    'Основание больше $1$ — знак сохраняется, от $0$ до $1$ — меняется. У логарифма $x > 0$.',
  znak: '\\log_2 x < 3',
  zadachi: zadachi(
    'stepeni',
    STEPENI.map((s) => ({
      uslovie: s.uslovie,
      otvet: zapisCelogo(s.otvet),
      podskazka: 'Запиши правую часть как степень (логарифм) с тем же основанием.',
      razbor: s.razbor,
      proverka: () => {
        const r = Array.from({ length: 101 }, (_, i) => i - 50).filter(s.f);
        const otvet = s.uslovie.includes('Сколько')
          ? r.length
          : s.uslovie.includes('наибольшее')
            ? Math.max(...r)
            : Math.min(...r);
        return zapisCelogo(otvet);
      },
    })),
  ),
};

/* ── Блок 6. Область определения корня ── */
const OBLASTI: [number, number][] = [
  [1, 5],
  [-2, 3],
  [-4, 0],
  [2, 8],
  [-3, 3],
];

const blokOblasti: BlokOpornyh = {
  slug: 'oblasti',
  nazvanie: 'Где определён корень',
  opisanie: 'Подкоренное выражение не отрицательно',
  zapomni: '$\\sqrt{f(x)}$ определён при $f(x) \\ge 0$.',
  znak: '\\sqrt{f(x)}',
  zadachi: zadachi(
    'oblasti',
    OBLASTI.map(([a, b]) => {
      const zn = (c: number) => (c < 0 ? `x + ${-c}` : c === 0 ? 'x' : `x - ${c}`);
      const pr = (c: number) => (c < 0 ? `${c} - x` : c === 0 ? '-x' : `${c} - x`);
      const n = b - a + 1;
      return {
        uslovie: `При скольких целых $x$ определено выражение $\\sqrt{(${zn(a)})(${pr(b)})}$?`,
        otvet: String(n),
        podskazka: 'Подкоренное выражение должно быть не меньше нуля.',
        razbor: [
          `Нужно $(${zn(a)})(${pr(b)}) \\ge 0$; нули $${a}$ и $${b}$, между ними оба множителя положительны.`,
          `Решение $[${a};\\,${b}]$, целых — $${n}$.`,
        ],
        proverka: () => String(celyh((x) => (x - a) * (b - x) >= 0)),
      };
    }),
  ),
};

export const OPORNYE_18: NavykOpornyh[] = [
  {
    id: 'ocenka',
    nazvanie: 'Оцениваем числа',
    lead: 'Между какими целыми лежит корень, логарифм, дробь',
    ton: 'blue',
    bloki: [blokKorni, blokLogi, blokDrobi],
  },
  {
    id: 'neravenstva',
    nazvanie: 'Решаем неравенства',
    lead: 'Метод интервалов, степени, логарифмы и корни',
    ton: 'orange',
    bloki: [blokIntervaly, blokStepeni, blokOblasti],
  },
];
