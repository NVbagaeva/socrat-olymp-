/**
 * База, задание «Числа и их свойства»: опорные задачи — признаки
 * делимости, остатки, дописать цифру, число вида НОК·k + r, сумма и
 * произведение цифр. Ответ пересчитывается независимо (делением или
 * перебором); их сверяет pnpm test:baza.
 */

import type { BlokOpornyh, MikroZadacha, NavykOpornyh } from '@/lib/baza/types';
import { chTex, proizvCifr, summaCifr } from '@/lib/baza/z19/obshchee';

const zadachi = (slug: string, spisok: Omit<MikroZadacha, 'id'>[]): MikroZadacha[] =>
  spisok.map((z, i) => ({ ...z, id: `b19-${slug}-${String(i + 1).padStart(2, '0')}` }));

const nod = (a: number, b: number): number => (b === 0 ? a : nod(b, a % b));
const nok = (a: number, b: number): number => (a / nod(a, b)) * b;
const cifrySum = (n: number): string => String(n).split('').join(' + ');

/* ── Блок 1. Остаток от деления на 3 и на 9 по сумме цифр ── */
const OST: [number, number][] = [
  [7256, 9],
  [48513, 9],
  [5372, 3],
  [91046, 9],
  [83317, 3],
  [62908, 9],
];

const blokOstatok: BlokOpornyh = {
  slug: 'summa',
  nazvanie: 'Остаток по сумме цифр',
  opisanie: 'Число и сумма его цифр дают один остаток при делении на 3 и на 9',
  zapomni: 'Остаток от деления на $3$ и на $9$ — как у суммы цифр.',
  znak: 'n \\bmod 9',
  zadachi: zadachi(
    'summa',
    OST.map(([n, d]) => {
      const s = summaCifr(n);
      return {
        uslovie: `Найдите остаток от деления числа $${chTex(n)}$ на $${d}$.`,
        otvet: String(s % d),
        podskazka: 'Найди сумму цифр и её остаток.',
        razbor: [
          `Сумма цифр: $${cifrySum(n)} = ${s}$.`,
          `$${s} = ${d} \\cdot ${Math.floor(s / d)} + ${s % d}$, остаток — $${s % d}$.`,
        ],
        proverka: () => String(n % d),
      };
    }),
  ),
};

/* ── Блок 2. Дописать цифру справа, чтобы делилось ── */
const DOPISAT: [number, number][] = [
  [472, 15],
  [381, 6],
  [531, 12],
  [147, 18],
  [724, 45],
  [295, 4],
];

const blokDopisat: BlokOpornyh = {
  slug: 'dopisat',
  nazvanie: 'Дописать цифру',
  opisanie: 'Сначала признак по последней цифре, потом сумма цифр',
  zapomni:
    '$6 = 2 \\cdot 3$, $12 = 4 \\cdot 3$, $15 = 3 \\cdot 5$, $18 = 2 \\cdot 9$, $45 = 5 \\cdot 9$.',
  znak: '\\overline{abc\\,?}',
  zadachi: zadachi(
    'dopisat',
    DOPISAT.map(([a, d]) => {
      const c = Array.from({ length: 10 }, (_, i) => i).find((i) => (a * 10 + i) % d === 0) ?? -1;
      const n = a * 10 + c;
      return {
        uslovie: `Какую наименьшую цифру нужно дописать справа к числу $${a}$, чтобы получилось число, кратное $${d}$?`,
        otvet: String(c),
        podskazka: 'Разложи делитель на взаимно простые множители и проверь каждый признак.',
        razbor: [
          `Перебираю цифры от $0$: первая подходящая — $${c}$.`,
          `$${n} = ${d} \\cdot ${n / d}$, ответ — $${c}$.`,
        ],
        proverka: () => {
          for (let i = 0; i <= 9; i += 1) if (Number(`${a}${i}`) % d === 0) return String(i);
          return '';
        },
      };
    }),
  ),
};

/* ── Блок 3. Один остаток от двух делителей ── */
const OSTATKI: [number, number, number][] = [
  [5, 8, 4],
  [6, 9, 2],
  [4, 7, 3],
  [10, 12, 5],
  [3, 11, 1],
  [6, 8, 5],
];

const blokNok: BlokOpornyh = {
  slug: 'nok',
  nazvanie: 'Равные остатки',
  opisanie: 'Вычесть остаток и делить на НОК',
  zapomni: 'Одинаковый остаток $r$ при делении на $a$ и $b$: $n = \\text{НОК}(a, b) \\cdot k + r$.',
  znak: '40k + 4',
  zadachi: zadachi(
    'nok',
    OSTATKI.map(([a, b, r]) => {
      const L = nok(a, b);
      const k = Math.ceil((100 - r) / L);
      const n = L * k + r;
      return {
        uslovie: `Найдите наименьшее трёхзначное число, которое при делении и на $${a}$, и на $${b}$ даёт остаток $${r}$.`,
        otvet: String(n),
        podskazka: `Число на $${r}$ больше кратного $${a}$ и $${b}$.`,
        razbor: [
          `$\\text{НОК}(${a}, ${b}) = ${L}$, число имеет вид $${L}k + ${r}$.`,
          `$${L} \\cdot ${k - 1} + ${r} = ${L * (k - 1) + r}$ — двузначное, $${L} \\cdot ${k} + ${r} = ${n}$.`,
        ],
        proverka: () => {
          for (let x = 100; x <= 999; x += 1) if (x % a === r && x % b === r) return String(x);
          return '';
        },
      };
    }),
  ),
};

/* ── Блок 4. Произведение цифр ── */
const PROIZV: [number, number][] = [
  [30, 8],
  [24, 4],
  [42, 6],
  [20, 4],
  [36, 4],
];

const blokProizv: BlokOpornyh = {
  slug: 'proizv',
  nazvanie: 'Произведение цифр',
  opisanie: 'Разложить на множители-цифры и переставить',
  zapomni: 'Произведение цифр раскладываю на цифры, на свободные места ставлю единицы.',
  znak: 'a \\cdot b \\cdot c',
  zadachi: zadachi(
    'proizv',
    PROIZV.map(([P, d]) => {
      let n = 1000;
      while (n < 9999 && !(proizvCifr(n) === P && n % d === 0)) n += 1;
      return {
        uslovie: `Найдите наименьшее четырёхзначное число, кратное $${d}$, произведение цифр которого равно $${P}$.`,
        otvet: String(n),
        podskazka: `Разложи $${P}$ на цифры и проверь признак делимости на $${d}$.`,
        razbor: [
          `Произведение цифр $${String(n).split('').join(' \\cdot ')} = ${P}$.`,
          `$${n} = ${d} \\cdot ${n / d}$; меньших подходящих четырёхзначных нет — ответ $${n}$.`,
        ],
        proverka: () => {
          for (let x = 1000; x <= 9999; x += 1) {
            const c = String(x).split('').map(Number);
            if (c.reduce((p, q) => p * q, 1) === P && x % d === 0) return String(x);
          }
          return '';
        },
      };
    }),
  ),
};

/* ── Блок 5. Сумма цифр ── */
const SUMMA: [number, number][] = [
  [20, 4],
  [15, 5],
  [25, 4],
  [18, 9],
  [14, 7],
];

const blokSumma: BlokOpornyh = {
  slug: 'summa-cifr',
  nazvanie: 'Сумма цифр',
  opisanie: 'Наименьшее число с заданной суммой цифр и делимостью',
  zapomni: 'Наименьшее число — с наименьшей первой цифрой; большие цифры — в конец.',
  znak: 'a + b + c',
  zadachi: zadachi(
    'summa-cifr',
    SUMMA.map(([S, d]) => {
      let n = 100;
      while (n < 999 && !(summaCifr(n) === S && n % d === 0)) n += 1;
      return {
        uslovie: `Найдите наименьшее трёхзначное число, кратное $${d}$, сумма цифр которого равна $${S}$.`,
        otvet: String(n),
        podskazka: 'Перебирай кратные по возрастанию и считай сумму цифр.',
        razbor: [
          `Сумма цифр: $${cifrySum(n)} = ${S}$.`,
          `$${n} = ${d} \\cdot ${n / d}$; меньшие кратные не подходят по сумме цифр — ответ $${n}$.`,
        ],
        proverka: () => {
          for (let x = 100; x <= 999; x += 1) {
            const s = String(x)
              .split('')
              .reduce((p, q) => p + Number(q), 0);
            if (s === S && x % d === 0) return String(x);
          }
          return '';
        },
      };
    }),
  ),
};

/* ── Блок 6. Делимость на 11 ── */
const ODINNADCAT = [5126, 8371, 9174, 3829, 60478, 2541];

const blokOdinnadcat: BlokOpornyh = {
  slug: 'odinnadcat',
  nazvanie: 'Делимость на 11',
  opisanie: 'Разность сумм цифр на нечётных и чётных местах',
  zapomni:
    'Делится на $11$ $\\Leftrightarrow$ разность сумм цифр на нечётных и на чётных местах делится на $11$.',
  znak: '\\vdots\\, 11',
  zadachi: zadachi(
    'odinnadcat',
    ODINNADCAT.map((n) => {
      const c = String(n).split('').map(Number);
      const sprava = [...c].reverse();
      const alt = sprava.reduce((p, x, i) => p + (i % 2 === 0 ? x : -x), 0);
      const ost = ((alt % 11) + 11) % 11;
      const zapis = sprava
        .map((x, i) => (i === 0 ? String(x) : `${i % 2 === 1 ? '-' : '+'} ${x}`))
        .join(' ');
      return {
        uslovie: `Найдите остаток от деления числа $${chTex(n)}$ на $11$.`,
        otvet: String(ost),
        podskazka: 'Сложи цифры справа налево, чередуя знаки.',
        razbor: [
          `Справа налево с чередованием знаков: $${zapis} = ${alt}$.`,
          alt === ost
            ? `Остаток от деления на $11$ — $${ost}$.`
            : `$${alt} = 11 \\cdot ${(alt - ost) / 11 < 0 ? `(${(alt - ost) / 11})` : (alt - ost) / 11} + ${ost}$, остаток — $${ost}$.`,
        ],
        proverka: () => String(n % 11),
      };
    }),
  ),
};

export const OPORNYE_19: NavykOpornyh[] = [
  {
    id: 'delimost',
    nazvanie: 'Признаки и остатки',
    lead: 'Делимость без деления: по последним цифрам и по сумме цифр',
    ton: 'blue',
    bloki: [blokOstatok, blokOdinnadcat, blokDopisat],
  },
  {
    id: 'podbor',
    nazvanie: 'Подбор числа',
    lead: 'Остатки, сумма и произведение цифр',
    ton: 'orange',
    bloki: [blokNok, blokSumma, blokProizv],
  },
];
