/**
 * База, №3: опорные задачи — один шаг чтения рисунка словами: найти цену
 * деления, прочитать точку между подписями, посчитать дни выше порога,
 * найти разность с отрицательным числом, время в пути по расписанию.
 * Числа даются в условии (рисунок здесь не нужен), ответ считается из
 * них; независимый пересчёт (перебором) сверяет pnpm test:baza.
 */

import { tex, zapis } from '@/lib/baza/chisla';
import type { BlokOpornyh, MikroZadacha, NavykOpornyh } from '@/lib/baza/types';

const zadachi = (slug: string, spisok: Omit<MikroZadacha, 'id'>[]): MikroZadacha[] =>
  spisok.map((z, i) => ({ ...z, id: `b3-${slug}-${String(i + 1).padStart(2, '0')}` }));

/** Число в записи бланка по сотым долям: 620 → «6,2», −300 → «−3». */
const ch = (sotye: number): string => zapis(sotye, 100);
/** Тот же текст в TeX. */
const t = (sotye: number): string => tex(ch(sotye));
/** Значения списком для условия: «$3;\ -1;\ 0$» — минусы в KaTeX. */
const spisokChisel = (v: readonly number[]): string =>
  `$${v.map((x) => t(Math.round(x * 100))).join(';\\ ')}$`;

/* ── Блок 1. Цена деления ──
   [подпись a, подпись b, клеток между ними] — в сотых. */
const CENA: [number, number, number][] = [
  [0, 2000, 5],
  [74000, 74400, 2],
  [6000, 6500, 5],
  [-1000, 0, 5],
  [2000, 2400, 4],
  [100000, 200000, 4],
];

const blokCena: BlokOpornyh = {
  slug: 'cena',
  nazvanie: 'Цена деления',
  opisanie: 'Сколько единиц в одной клетке',
  zapomni: 'Цена деления $=$ (разность соседних подписей) $:$ (число клеток между ними).',
  znak: '\\tfrac{\\Delta}{n}',
  zadachi: zadachi(
    'cena',
    CENA.map(([a, b, n]) => {
      const otvet = ch((b - a) / n);
      return {
        uslovie: `На вертикальной оси соседние подписи — ${ch(a)} и ${ch(b)}, между ними ${n} клеток. Сколько единиц в одной клетке?`,
        otvet,
        podskazka: 'Раздели разность подписей на число клеток.',
        razbor: [
          `$${t(b)} - ${a < 0 ? `(${t(a)})` : t(a)} = ${t(b - a)}$.`,
          `$${t(b - a)} : ${n} = ${tex(otvet)}$.`,
        ],
        proverka: () => {
          /* Шагаем по клеткам, пока не дойдём до второй подписи. */
          for (let d = 1; d <= Math.abs(b - a); d += 1) if (a + d * n === b) return ch(d);
          return 'нет';
        },
      };
    }),
  ),
};

/* ── Блок 2. Точка между подписями ──
   [ближайшая подпись снизу, цена деления, на сколько клеток выше] — в сотых. */
const TOCHKA: [number, number, number][] = [
  [74000, 200, 1],
  [2000, 400, 3],
  [-1000, 200, 2],
  [6200, 20, 3],
  [400, 100, 2],
  [-2000, 400, 1],
];

const blokTochka: BlokOpornyh = {
  slug: 'tochka',
  nazvanie: 'Значение точки',
  opisanie: 'Точка стоит между подписями',
  zapomni: 'Значение $=$ ближайшая подпись снизу $+$ число клеток $\\cdot$ цена деления.',
  znak: '\\bullet',
  zadachi: zadachi(
    'tochka',
    TOCHKA.map(([a, c, k]) => {
      const otvet = ch(a + k * c);
      return {
        uslovie: `Точка графика стоит на ${k} ${k === 1 ? 'клетку' : 'клетки'} выше подписи ${ch(a)}, одна клетка — ${ch(c)}. Какое значение у точки?`,
        otvet,
        podskazka: 'Прибавь к подписи столько цен деления, сколько клеток до точки.',
        razbor: [`$${t(a)} + ${k} \\cdot ${t(c)} = ${tex(otvet)}$.`],
        proverka: () => {
          let v = a;
          for (let i = 0; i < k; i += 1) v += c;
          return ch(v);
        },
      };
    }),
  ),
};

/* ── Блок 3. Сколько дней выше порога ── */
const POROG: [readonly number[], number, 1 | -1][] = [
  [[3, -1, 0, 4, 2, -2, 5], 0, 1],
  [[12, 15, 18, 14, 16, 19, 13, 17], 15, 1],
  [[-4, -8, -6, -2, -10, -6, -3], -5, -1],
  [[748, 752, 750, 755, 747, 751], 750, 1],
  [[22, 24, 20, 18, 21, 25, 19, 23], 21, -1],
  [[7, 9, 10, 8, 11, 10, 12], 10, 1],
];

const blokPorog: BlokOpornyh = {
  slug: 'porog',
  nazvanie: 'Дни выше порога',
  opisanie: 'Считаем точки строго выше или ниже линии',
  zapomni: 'Значение, равное порогу, **не** считается ни «выше», ни «ниже».',
  znak: '>',
  zadachi: zadachi(
    'porog',
    POROG.map(([v, p, z]) => {
      const dni = v.filter((x) => (z === 1 ? x > p : x < p));
      const otvet = String(dni.length);
      const naPoroge = v.filter((x) => x === p).length;
      return {
        uslovie: `Значения по дням: ${spisokChisel(v)}. Сколько дней значение было ${z === 1 ? 'выше' : 'ниже'} $${t(p * 100)}$?`,
        otvet,
        podskazka: 'Проверь каждое число отдельно. Равное порогу не подходит.',
        razbor: [
          `Подходят: ${dni.map((x) => `$${t(x * 100)}$`).join(', ')}.`,
          naPoroge > 0
            ? `Значение $${t(p * 100)}$ равно порогу — его не считаем. Всего $${otvet}$.`
            : `Всего $${otvet}$.`,
        ],
        proverka: () => {
          const s = [...v].sort((a, b) => a - b);
          return String(
            z === 1 ? s.length - s.filter((x) => x <= p).length : s.filter((x) => x < p).length,
          );
        },
      };
    }),
  ),
};

/* ── Блок 4. Разность наибольшего и наименьшего ── */
const RAZNOST: readonly (readonly number[])[] = [
  [4, -3, 6, 1, -5, 2],
  [18, 22, 16, 25, 20],
  [-12, -4, -15, -8, -2],
  [7, -1, 0, 9, 3],
  [63.4, 62.8, 63.2, 64, 63.6],
  [-6, 2, -10, 4, 0],
];

const blokRaznost: BlokOpornyh = {
  slug: 'raznost',
  nazvanie: 'Наибольшее минус наименьшее',
  opisanie: 'Разность, когда числа бывают отрицательными',
  zapomni: 'Вычесть отрицательное — то же, что прибавить его модуль: $5 - (-3) = 5 + 3$.',
  znak: '\\max - \\min',
  zadachi: zadachi(
    'raznost',
    RAZNOST.map((v) => {
      const s = v.map((x) => Math.round(x * 100));
      const mx = Math.max(...s);
      const mn = Math.min(...s);
      const otvet = ch(mx - mn);
      return {
        uslovie: `Значения: ${spisokChisel(v)}. Найдите разность между наибольшим и наименьшим.`,
        otvet,
        podskazka: 'Найди наибольшее и наименьшее и вычти; минус на минус даёт плюс.',
        razbor: [
          `Наибольшее $${t(mx)}$, наименьшее $${t(mn)}$.`,
          `$${t(mx)} - ${mn < 0 ? `(${t(mn)})` : t(mn)} = ${tex(otvet)}$.`,
        ],
        proverka: () => {
          const p = [...s].sort((a, b) => b - a);
          return ch((p[0] ?? 0) - (p[p.length - 1] ?? 0));
        },
      };
    }),
  ),
};

/* ── Блок 5. Время в пути по расписанию ── */
const RASPISANIE: [number, number][] = [
  [10 * 60 + 47, 12 * 60 + 22],
  [6 * 60 + 15, 7 * 60 + 58],
  [8 * 60 + 40, 10 * 60 + 5],
  [13 * 60 + 55, 15 * 60 + 10],
  [17 * 60 + 32, 19 * 60 + 47],
  [21 * 60 + 18, 22 * 60 + 51],
];

const chm = (m: number): string => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

const blokVremya: BlokOpornyh = {
  slug: 'vremya',
  nazvanie: 'Время в пути',
  opisanie: 'Прибытие минус отправление, в часе 60 минут',
  zapomni:
    'Время в пути — **прибытие минус отправление**. Считай до ближайшего целого часа, потом целые часы, потом остаток.',
  znak: '\\Delta t',
  zadachi: zadachi(
    'vremya',
    RASPISANIE.map(([o, p]) => {
      const otvet = String(p - o);
      const doChasa = 60 - (o % 60);
      const celye = Math.floor(p / 60) - Math.floor(o / 60) - 1;
      return {
        uslovie: `Электропоезд отправляется в ${chm(o)} и прибывает в ${chm(p)}. Сколько минут он в пути?`,
        otvet,
        podskazka: 'Сначала до ближайшего целого часа, потом остальное.',
        razbor: [
          `До ${chm(Math.floor(o / 60) * 60 + 60)} — $${doChasa}$ мин${celye > 0 ? `, затем $${celye * 60}$ мин` : ''}, затем ещё $${p % 60}$ мин.`,
          `$${[doChasa, ...(celye > 0 ? [celye * 60] : []), p % 60].join(' + ')} = ${otvet}$.`,
        ],
        proverka: () => {
          let m = 0;
          for (let x = o; x < p; x += 1) m += 1;
          return String(m);
        },
      };
    }),
  ),
};

/* ── Блок 6. Строка таблицы по промежутку ──
   Штрафы: превышение 21–40 → 500, 41–60 → 1000, 61–80 → 2000, 81 и более → 5000. */
const SHTRAF: [number, number][] = [
  [94, 60],
  [135, 90],
  [112, 70],
  [150, 110],
  [83, 40],
  [165, 90],
];

const shtrafZa = (pr: number): number =>
  pr >= 81 ? 5000 : pr >= 61 ? 2000 : pr >= 41 ? 1000 : pr >= 21 ? 500 : 0;

const blokStroka: BlokOpornyh = {
  slug: 'stroka',
  nazvanie: 'Нужная строка таблицы',
  opisanie: 'Сначала посчитать, потом искать промежуток',
  zapomni:
    'Строку таблицы ищут по **посчитанной** величине: превышение — это скорость минус разрешённая.',
  znak: '\\boxplus',
  zadachi: zadachi(
    'stroka',
    SHTRAF.map(([v, l]) => {
      const pr = v - l;
      const otvet = String(shtrafZa(pr));
      return {
        uslovie: `Штраф за превышение скорости: на 21–40 км/ч — 500 руб., на 41–60 — 1000 руб., на 61–80 — 2000 руб., на 81 и более — 5000 руб. Скорость ${v} км/ч при разрешённой ${l} км/ч. Какой штраф?`,
        otvet,
        podskazka: 'Найди превышение и посмотри, в какой промежуток оно попадает.',
        razbor: [
          `Превышение: $${v} - ${l} = ${pr}$ км/ч.`,
          `Это строка с промежутком, куда входит $${pr}$: штраф $${otvet}$ руб.`,
        ],
        proverka: () => {
          const granicy: [number, number][] = [
            [21, 500],
            [41, 1000],
            [61, 2000],
            [81, 5000],
          ];
          let s = 0;
          for (const [g, r] of granicy) if (v - l >= g) s = r;
          return String(s);
        },
      };
    }),
  ),
};

export const OPORNYE_03: NavykOpornyh[] = [
  {
    id: 'os',
    nazvanie: 'Читаем ось',
    lead: 'Найти цену деления и прочитать точку между подписями',
    ton: 'blue',
    bloki: [blokCena, blokTochka],
  },
  {
    id: 'schet',
    nazvanie: 'Считаем по рисунку',
    lead: 'Дни выше порога и разность с отрицательными числами',
    ton: 'orange',
    bloki: [blokPorog, blokRaznost],
  },
  {
    id: 'tablica',
    nazvanie: 'Таблица и расписание',
    lead: 'Найти строку по промежутку и время в пути',
    ton: 'green',
    bloki: [blokStroka, blokVremya],
  },
];
