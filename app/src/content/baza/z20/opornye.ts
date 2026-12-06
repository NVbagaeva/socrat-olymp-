/**
 * База, «Текстовые задачи»: опорные задачи — один шаг большой задачи.
 * Вещество в растворе, скорость сближения, скорость по реке, средняя
 * скорость, производительность. Ответ считается точно (дробью),
 * независимый пересчёт — другим путём; их сверяет pnpm test:baza.
 */

import { tex, zapis } from '@/lib/baza/chisla';
import type { BlokOpornyh, MikroZadacha, NavykOpornyh } from '@/lib/baza/types';

const zadachi = (slug: string, spisok: Omit<MikroZadacha, 'id'>[]): MikroZadacha[] =>
  spisok.map((z, i) => ({ ...z, id: `b20-${slug}-${String(i + 1).padStart(2, '0')}` }));

/** m/n записью бланка и в TeX. */
const z = (m: number, n = 1): string => zapis(m, n);
const t = (m: number, n = 1): string => tex(zapis(m, n));
/** Пересчёт в плавающей точке → запись бланка (до сотых). */
const bl = (x: number): string => zapis(Math.round(x * 100), 100);

/* ── Блок 1. Вещество в растворе ── */
const VESHCHESTVO: [number, number][] = [
  [5, 12],
  [8, 15],
  [3, 40],
  [12, 25],
  [6, 35],
  [20, 8],
];

const blokVeshchestvo: BlokOpornyh = {
  slug: 'veshchestvo',
  nazvanie: 'Вещество в растворе',
  opisanie: 'Сколько чистого вещества в растворе данной концентрации',
  zapomni: 'Вещество $=$ объём $\\cdot \\dfrac{p}{100}$.',
  znak: 'V \\cdot \\dfrac{p}{100}',
  zadachi: zadachi(
    'veshchestvo',
    VESHCHESTVO.map(([v, p]) => ({
      uslovie: `Сколько литров вещества в $${v}$ л $${p}$-процентного раствора?`,
      otvet: z(v * p, 100),
      podskazka: `$${p}\\%$ — это $${t(p, 100)}$ от объёма.`,
      razbor: [`$${v} \\cdot ${t(p, 100)} = ${t(v * p, 100)}$ л.`],
      proverka: () => bl((v / 100) * p),
    })),
  ),
};

/* ── Блок 2. Концентрация смеси ── */
const SMESI: [number, number, number, number][] = [
  [2, 30, 3, 10],
  [1, 20, 4, 5],
  [3, 40, 2, 15],
  [4, 25, 1, 50],
  [5, 12, 5, 18],
  [6, 10, 4, 35],
];

const blokSmes: BlokOpornyh = {
  slug: 'smes',
  nazvanie: 'Концентрация смеси',
  opisanie: 'Сложить вещество двух растворов и разделить на весь объём',
  zapomni: 'Концентрация $= \\dfrac{V_1 p_1 + V_2 p_2}{V_1 + V_2}$ (в процентах).',
  znak: '\\dfrac{V_1p_1 + V_2p_2}{V_1 + V_2}',
  zadachi: zadachi(
    'smes',
    SMESI.map(([v1, p1, v2, p2]) => ({
      uslovie: `Смешали $${v1}$ л $${p1}$-процентного и $${v2}$ л $${p2}$-процентного раствора. Найдите концентрацию смеси в процентах.`,
      otvet: z(v1 * p1 + v2 * p2, v1 + v2),
      podskazka: 'Посчитай вещество в каждом растворе и сложи.',
      razbor: [
        `Вещества: $${t(v1 * p1, 100)} + ${t(v2 * p2, 100)} = ${t(v1 * p1 + v2 * p2, 100)}$ л в $${v1 + v2}$ л.`,
        `$\\dfrac{${t(v1 * p1 + v2 * p2, 100)}}{${v1 + v2}} \\cdot 100\\% = ${t(v1 * p1 + v2 * p2, v1 + v2)}\\%$.`,
      ],
      proverka: () => bl((v1 * p1 + v2 * p2) / (v1 + v2)),
    })),
  ),
};

/* ── Блок 3. Скорость сближения ── */
const VSTRECHA: [number, number, number][] = [
  [60, 80, 420],
  [45, 55, 250],
  [12, 18, 75],
  [5, 15, 50],
  [70, 90, 400],
  [4, 6, 25],
];

const blokVstrecha: BlokOpornyh = {
  slug: 'vstrecha',
  nazvanie: 'Встреча',
  opisanie: 'Навстречу друг другу: скорости складываются',
  zapomni: 'Навстречу: $t = \\dfrac{s}{v_1 + v_2}$.',
  znak: '\\dfrac{s}{v_1 + v_2}',
  zadachi: zadachi(
    'vstrecha',
    VSTRECHA.map(([v1, v2, s]) => ({
      uslovie: `Расстояние $${s}$ км, скорости навстречу $${v1}$ и $${v2}$ км/ч. Через сколько часов встреча?`,
      otvet: z(s, v1 + v2),
      podskazka: 'Каждый час расстояние сокращается на сумму скоростей.',
      razbor: [
        `$v_1 + v_2 = ${v1 + v2}$ км/ч.`,
        `$t = \\dfrac{${s}}{${v1 + v2}} = ${t(s, v1 + v2)}$ ч.`,
      ],
      proverka: () => {
        /* Перебор по шесть минут. */
        for (let k = 1; k < 10000; k += 1)
          if (Math.abs(((v1 + v2) * k) / 10 - s) < 1e-9) return z(k, 10);
        return bl(s / (v1 + v2));
      },
    })),
  ),
};

/* ── Блок 4. По реке ── */
const REKA: [number, number, number, boolean][] = [
  [15, 3, 72, true],
  [20, 2, 54, false],
  [12, 4, 48, true],
  [18, 2, 80, false],
  [25, 5, 90, true],
  [10, 1, 63, false],
];

const blokReka: BlokOpornyh = {
  slug: 'reka',
  nazvanie: 'По реке',
  opisanie: 'По течению скорость больше, против — меньше',
  zapomni: 'По течению $v + u$, против течения $v - u$.',
  znak: 'v \\pm u',
  zadachi: zadachi(
    'reka',
    REKA.map(([v, u, s, po]) => {
      const sk = po ? v + u : v - u;
      return {
        uslovie: `Скорость катера в неподвижной воде $${v}$ км/ч, течение $${u}$ км/ч. За сколько часов он пройдёт $${s}$ км ${po ? 'по течению' : 'против течения'}?`,
        otvet: z(s, sk),
        podskazka: po
          ? 'Течение помогает: скорости складываются.'
          : 'Течение мешает: скорость течения вычитается.',
        razbor: [
          `Скорость: $${v} ${po ? '+' : '-'} ${u} = ${sk}$ км/ч.`,
          `$t = \\dfrac{${s}}{${sk}} = ${t(s, sk)}$ ч.`,
        ],
        proverka: () => bl(s / (po ? u + v : -u + v)),
      };
    }),
  ),
};

/* ── Блок 5. Средняя скорость ── */
const SREDNYAYA: [number, number, number, number][] = [
  [2, 60, 3, 80],
  [1, 90, 2, 60],
  [3, 50, 1, 70],
  [2, 75, 2, 45],
  [1, 40, 4, 65],
  [4, 55, 1, 80],
];

const blokSrednyaya: BlokOpornyh = {
  slug: 'srednyaya',
  nazvanie: 'Средняя скорость',
  opisanie: 'Весь путь делить на всё время',
  zapomni: '$v_{ср} = \\dfrac{s_1 + s_2}{t_1 + t_2}$.',
  znak: 'v_{ср}',
  zadachi: zadachi(
    'srednyaya',
    SREDNYAYA.map(([t1, v1, t2, v2]) => ({
      uslovie: `$${t1}$ ч автомобиль ехал со скоростью $${v1}$ км/ч, затем $${t2}$ ч — со скоростью $${v2}$ км/ч. Найдите среднюю скорость.`,
      otvet: z(t1 * v1 + t2 * v2, t1 + t2),
      podskazka: 'Сначала весь путь и всё время.',
      razbor: [
        `Путь $${t1 * v1} + ${t2 * v2} = ${t1 * v1 + t2 * v2}$ км, время $${t1 + t2}$ ч.`,
        `$v_{ср} = \\dfrac{${t1 * v1 + t2 * v2}}{${t1 + t2}} = ${t(t1 * v1 + t2 * v2, t1 + t2)}$ км/ч.`,
      ],
      proverka: () => bl((v1 * t1 + v2 * t2) / (t2 + t1)),
    })),
  ),
};

/* ── Блок 6. Работа вдвоём ── */
const RABOTA: [number, number][] = [
  [12, 6],
  [20, 30],
  [10, 15],
  [6, 3],
  [18, 9],
  [24, 8],
];

const blokRabota: BlokOpornyh = {
  slug: 'rabota',
  nazvanie: 'Работа вдвоём',
  opisanie: 'Производительности складываются',
  zapomni: 'Вместе: $\\dfrac{1}{t} = \\dfrac{1}{t_1} + \\dfrac{1}{t_2}$.',
  znak: '\\dfrac{1}{t_1} + \\dfrac{1}{t_2}',
  zadachi: zadachi(
    'rabota',
    RABOTA.map(([a, b]) => ({
      uslovie: `Первый выполняет работу за $${a}$ ч, второй — за $${b}$ ч. За сколько часов они выполнят её вместе?`,
      otvet: z(a * b, a + b),
      podskazka: 'Сложи части работы, которые каждый делает за час.',
      razbor: [
        `За час: $\\dfrac{1}{${a}} + \\dfrac{1}{${b}} = \\dfrac{${a + b}}{${a * b}}$.`,
        `Время: $\\dfrac{${a * b}}{${a + b}} = ${t(a * b, a + b)}$ ч.`,
      ],
      proverka: () => bl(1 / (1 / a + 1 / b)),
    })),
  ),
};

export const OPORNYE_20: NavykOpornyh[] = [
  {
    id: 'smesi-dvizhenie',
    nazvanie: 'Смеси и движение',
    lead: 'Вещество в растворе, встреча, движение по реке',
    ton: 'green',
    bloki: [blokVeshchestvo, blokSmes, blokVstrecha, blokReka],
  },
  {
    id: 'srednie-rabota',
    nazvanie: 'Средняя скорость и работа',
    lead: 'Весь путь на всё время, производительности складываются',
    ton: 'navy',
    bloki: [blokSrednyaya, blokRabota],
  },
];
