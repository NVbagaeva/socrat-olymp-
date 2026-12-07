/**
 * База, «Задачи на смекалку»: опорные задачи — один приём за раз.
 * Связи с двумя концами, распилы и куски, деление с остатком для
 * квартир, шаг обмена, среднее арифметическое. Ответ — по формуле
 * приёма, пересчёт — перебором (pnpm test:baza сверяет их).
 */

import type { BlokOpornyh, MikroZadacha, NavykOpornyh } from '@/lib/baza/types';

const zadachi = (slug: string, spisok: Omit<MikroZadacha, 'id'>[]): MikroZadacha[] =>
  spisok.map((z, i) => ({ ...z, id: `b21-${slug}-${String(i + 1).padStart(2, '0')}` }));

/* ── Блок 1. Связи: nk / 2 ── */
const SVYAZI: [number, number][] = [
  [6, 3],
  [10, 4],
  [8, 5],
  [12, 3],
  [7, 4],
  [9, 6],
];

const blokSvyazi: BlokOpornyh = {
  slug: 'svyazi',
  nazvanie: 'Связи с двумя концами',
  opisanie: 'Провода, договоры, рукопожатия: посчитать концы и разделить пополам',
  zapomni: 'Связей $= \\dfrac{nk}{2}$: у каждой связи два конца.',
  znak: '\\dfrac{nk}{2}',
  zadachi: zadachi(
    'svyazi',
    SVYAZI.map(([n, k]) => ({
      uslovie: `$${n}$ столбов, от каждого отходит $${k}$ проводов. Сколько всего проводов?`,
      otvet: String((n * k) / 2),
      podskazka: 'Каждый провод соединяет два столба — у обоих он посчитан.',
      razbor: [
        `Концов: $${n} \\cdot ${k} = ${n * k}$.`,
        `Проводов: $\\dfrac{${n * k}}{2} = ${(n * k) / 2}$.`,
      ],
      proverka: () => {
        let koncov = 0;
        for (let i = 0; i < n; i += 1) koncov += k;
        return String(koncov / 2);
      },
    })),
  ),
};

/* ── Блок 2. Распилы и куски ── */
const RASPILY: [number, number][] = [
  [9, 7],
  [13, 6],
  [20, 15],
  [11, 3],
  [25, 18],
  [8, 2],
];

const blokRaspily: BlokOpornyh = {
  slug: 'raspily',
  nazvanie: 'Распилы и куски',
  opisanie: 'Один распил добавляет один кусок',
  zapomni: 'Кусков $=$ досок $+$ распилов.',
  znak: 'n + 1',
  zadachi: zadachi(
    'raspily',
    RASPILY.map(([kuskov, raspilov]) => ({
      uslovie: `Сделали $${raspilov}$ распилов и получили $${kuskov}$ кусков. Сколько было досок?`,
      otvet: String(kuskov - raspilov),
      podskazka: 'Каждый распил увеличивает число кусков на один.',
      razbor: [`Досок: $${kuskov} - ${raspilov} = ${kuskov - raspilov}$.`],
      proverka: () => {
        for (let d = 1; d <= kuskov; d += 1) if (d + raspilov === kuskov) return String(d);
        return '?';
      },
    })),
  ),
};

/* ── Блок 3. Квартиры ── */
const KVARTIRY: [number, number, number][] = [
  [9, 4, 100],
  [5, 6, 75],
  [12, 3, 200],
  [10, 4, 41],
  [7, 5, 160],
  [16, 4, 129],
];

const blokKvartiry: BlokOpornyh = {
  slug: 'kvartiry',
  nazvanie: 'Подъезд по номеру квартиры',
  opisanie: 'Деление с остатком: неполный подъезд — следующий',
  zapomni:
    'Подъезд $= \\left\\lceil \\dfrac{\\text{номер}}{\\text{квартир в подъезде}} \\right\\rceil$.',
  znak: '\\lceil x \\rceil',
  zadachi: zadachi(
    'kvartiry',
    KVARTIRY.map(([f, k, n]) => {
      const v = f * k;
      const otvet = Math.ceil(n / v);
      return {
        uslovie: `В доме $${f}$ этажей, квартир на каждом этаже — $${k}$. В каком подъезде квартира № $${n}$?`,
        otvet: String(otvet),
        podskazka: 'Сначала посчитай квартиры в одном подъезде.',
        razbor: [
          `В подъезде $${f} \\cdot ${k} = ${v}$ квартир.`,
          `$${n} = ${v} \\cdot ${Math.floor(n / v)} + ${n % v}$: подъезд $${otvet}$.`,
        ],
        proverka: () => {
          let nomer = 0;
          for (let pod = 1; pod < 100; pod += 1) {
            nomer += v;
            if (nomer >= n) return String(pod);
          }
          return '?';
        },
      };
    }),
  ),
};

/* ── Блок 4. Шаг обмена ── */
const OBMEN: [number, number, number, number][] = [
  [9, 2, 80, 45],
  [11, 4, 100, 44],
  [7, 3, 60, 40],
  [6, 1, 90, 40],
  [10, 4, 75, 33],
  [5, 2, 50, 26],
];

const blokObmen: BlokOpornyh = {
  slug: 'obmen',
  nazvanie: 'Шаг обмена',
  opisanie: 'Изменение за один обмен одинаково — делим всё изменение на шаг',
  zapomni: 'Число шагов $= \\dfrac{\\text{всё изменение}}{\\text{изменение за шаг}}$.',
  znak: '\\dfrac{\\Delta}{\\delta}',
  zadachi: zadachi(
    'obmen',
    OBMEN.map(([otd, pol, bylo, stalo]) => {
      const otvet = (bylo - stalo) / (otd - pol);
      return {
        uslovie: `За обмен отдают $${otd}$ маленьких фишек и получают $${pol}$ больших. Было $${bylo}$ фишек, стало $${stalo}$. Сколько обменов?`,
        otvet: String(otvet),
        podskazka: 'На сколько фишек меньше после одного обмена?',
        razbor: [
          `За обмен: $${otd} - ${pol} = ${otd - pol}$.`,
          `$\\dfrac{${bylo} - ${stalo}}{${otd - pol}} = ${otvet}$.`,
        ],
        proverka: () => {
          let f = bylo;
          let raz = 0;
          while (f > stalo) {
            f -= otd - pol;
            raz += 1;
          }
          return String(raz);
        },
      };
    }),
  ),
};

/* ── Блок 5. Среднее арифметическое ── */
const SREDNIE: [number, number, number][] = [
  [5, 12, 14],
  [10, 13, 15],
  [7, 20, 21],
  [4, 9, 11],
  [8, 15, 17],
  [6, 30, 31],
];

const blokSrednee: BlokOpornyh = {
  slug: 'srednee',
  nazvanie: 'Добавили число к среднему',
  opisanie: 'Через суммы: среднее, умноженное на количество',
  zapomni: 'Сумма $=$ среднее $\\cdot$ количество.',
  znak: '\\overline{x} \\cdot n',
  zadachi: zadachi(
    'srednee',
    SREDNIE.map(([n, s1, s2]) => {
      const otvet = (n + 1) * s2 - n * s1;
      return {
        uslovie: `Среднее $${n}$ чисел равно $${s1}$. Добавили ещё одно — среднее стало $${s2}$. Чему равно новое число?`,
        otvet: String(otvet),
        podskazka: 'Найди сумму до и после.',
        razbor: [
          `До: $${n} \\cdot ${s1} = ${n * s1}$, после: $${n + 1} \\cdot ${s2} = ${(n + 1) * s2}$.`,
          `Новое число: $${(n + 1) * s2} - ${n * s1} = ${otvet}$.`,
        ],
        proverka: () => {
          for (let x = 1; x < 1000; x += 1) if ((n * s1 + x) / (n + 1) === s2) return String(x);
          return '?';
        },
      };
    }),
  ),
};

/* ── Блок 6. Последний день ── */
const ULITKI: [number, number, number][] = [
  [5, 3, 15],
  [4, 2, 12],
  [6, 4, 20],
  [3, 1, 11],
  [7, 5, 17],
  [8, 6, 30],
];

const blokUlitka: BlokOpornyh = {
  slug: 'ulitka',
  nazvanie: 'Последний день',
  opisanie: 'В последний день не сползают: ошибка на единицу',
  zapomni: 'Дней $= \\left\\lceil \\dfrac{H - a}{a - b} \\right\\rceil + 1$.',
  znak: 'H - a',
  zadachi: zadachi(
    'ulitka',
    ULITKI.map(([a, b, h]) => {
      const otvet = Math.ceil((h - a) / (a - b)) + 1;
      return {
        uslovie: `Улитка за день поднимается на $${a}$ м, за ночь сползает на $${b}$ м. За сколько дней она доползёт до вершины дерева высотой $${h}$ м?`,
        otvet: String(otvet),
        podskazka: 'В последний день улитка уже не сползает.',
        razbor: [
          `Утром последнего дня достаточно $${h} - ${a} = ${h - a}$ м; за сутки $+${a - b}$ м.`,
          `Суток $${otvet - 1}$, плюс последний день: $${otvet}$.`,
        ],
        proverka: () => {
          let x = 0;
          for (let d = 1; d < 100; d += 1) {
            x += a;
            if (x >= h) return String(d);
            x -= b;
          }
          return '?';
        },
      };
    }),
  ),
};

export const OPORNYE_21: NavykOpornyh[] = [
  {
    id: 'podschet',
    nazvanie: 'Подсчёт',
    lead: 'Связи, распилы, квартиры',
    ton: 'blue',
    bloki: [blokSvyazi, blokRaspily, blokKvartiry],
  },
  {
    id: 'shagi',
    nazvanie: 'Шаги и средние',
    lead: 'Одинаковый шаг, сумма через среднее, последний день',
    ton: 'orange',
    bloki: [blokObmen, blokSrednee, blokUlitka],
  },
];
