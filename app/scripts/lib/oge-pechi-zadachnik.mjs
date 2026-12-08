/* scripts/lib/oge-pechi-zadachnik.mjs — задачи тренажёров «Задачника
   ОГЭ 2026» Е. А. Ширяевой по сюжету «Печь для бани»: данные условий и
   ответы. Нужны pnpm test:oge-pechi — генератор вопросов
   (lib/oge/pechi/zadachi.ts) на этих числах обязан дать те же ответы.

   В файлах тренажёров («тренажёр» и «тренажёр по 5») ответов нет —
   здесь они решены вручную, по схеме «примеров решений» задачника, и
   записаны числами, а не формулами: тест сверяет генератор с ними, а не
   сам с собой. Размеры арок сняты с рисунков (высота AB и ширина BD). */

const pechi = (rows) =>
  rows.map(([tip, obemMin, obemMax, massa, tsena], i) => ({
    nomer: i + 1,
    tip,
    obemMin,
    obemMax,
    massa,
    tsena,
  }));

const nabor = (id, [dlina, shirina, vysota, dverShirina, dverVysota], rows, kabel) => ({
  id,
  imya: id,
  parilka: { dlina, shirina, vysota, dverShirina, dverVysota },
  pechi: pechi(rows),
  kabel,
});

export const NABORY_ZADACHNIKA = {
  /* «Тренажёр», задания 1 и 2; он же вариант 1 «тренажёра по 5». */
  tren: nabor(
    'tren',
    [3.5, 2.2, 2, 60, 1.8],
    [
      ['drova', 8, 12, 40, 18000],
      ['drova', 10, 16, 48, 19500],
      ['elektro', 9, 15.5, 15, 15000],
    ],
    6500,
  ),
  po5v2: nabor(
    'po5v2',
    [3.2, 2.5, 1.9, 60, 1.7],
    [
      ['drova', 7, 11, 42, 17000],
      ['drova', 9, 17, 46, 18500],
      ['elektro', 8, 16.5, 18, 14000],
    ],
    6200,
  ),
  po5v3: nabor(
    'po5v3',
    [3.4, 2, 2.1, 62, 1.8],
    [
      ['drova', 8, 12, 39, 22000],
      ['drova', 10, 19.5, 41, 28000],
      ['elektro', 9, 17, 17, 19500],
    ],
    6800,
  ),
  po5v4: nabor(
    'po5v4',
    [3.5, 2, 2.3, 64, 1.9],
    [
      ['drova', 8, 15, 58, 16500],
      ['drova', 7, 16.5, 70, 21000],
      ['elektro', 9, 18, 33, 18000],
    ],
    6400,
  ),
  po5v5: nabor(
    'po5v5',
    [3, 2.5, 2.2, 64, 2],
    [
      ['drova', 7, 14, 43, 17000],
      ['drova', 9, 17, 61, 24000],
      ['elektro', 8, 18.5, 28, 18500],
    ],
    5900,
  ),
  po5v6: nabor(
    'po5v6',
    [3.1, 2.2, 2, 60, 1.8],
    [
      ['drova', 8, 13, 42, 19000],
      ['drova', 11, 15, 54, 27000],
      ['elektro', 7, 17.5, 21, 22500],
    ],
    5700,
  ),
  po5v7: nabor(
    'po5v7',
    [3.3, 2, 2.2, 60, 2],
    [
      ['drova', 9, 14.5, 51, 16000],
      ['drova', 7, 16, 74, 22500],
      ['elektro', 10, 19, 22, 20000],
    ],
    5500,
  ),
  po5v8: nabor(
    'po5v8',
    [3.2, 2.4, 2, 62, 1.8],
    [
      ['drova', 7, 12.5, 49, 20500],
      ['drova', 10, 16, 66, 26000],
      ['elektro', 8, 17.5, 19, 22000],
    ],
    5400,
  ),
};

/* Задачи: где в задачнике, какой набор, вид вопроса, его числа, ответ. */
const d = (dostavka, porog, naTovar, naDostavku) => ({ dostavka, porog, naTovar, naDostavku });

export const ZADACHI_ZADACHNIKA = [
  /* «Тренажёр», задание 1 (стр. 1–2). */
  { gde: 'тренажёр 1.1', n: 'tren', vid: 'massy', poryadok: [3, 1, 2], otvet: '312' },
  { gde: 'тренажёр 1.2', n: 'tren', vid: 'stoimosti', poryadok: [3, 2, 1], otvet: '321' },
  { gde: 'тренажёр 1.3', n: 'tren', vid: 'obem', otvet: '15,4' },
  { gde: 'тренажёр 1.4', n: 'tren', vid: 'pol', otvet: '7,7' },
  { gde: 'тренажёр 1.5', n: 'tren', vid: 'potolok', otvet: '7,7' },
  { gde: 'тренажёр 1.6', n: 'tren', vid: 'steny', otvet: '21,72' },
  { gde: 'тренажёр 1.7', n: 'tren', vid: 'deshevle', otvet: '2000' },
  { gde: 'тренажёр 1.8', n: 'tren', vid: 'dorozhe', otvet: '4500' },
  { gde: 'тренажёр 1.9', n: 'tren', vid: 'drovaDostavka', dostavka: 1400, otvet: '20900' },
  { gde: 'тренажёр 1.10', n: 'tren', vid: 'drovaDostavka', dostavka: 1200, otvet: '20700' },
  { gde: 'тренажёр 1.11', n: 'tren', vid: 'elektroDostavka', dostavka: 1000, otvet: '22500' },
  { gde: 'тренажёр 1.12', n: 'tren', vid: 'elektroDostavka', dostavka: 800, otvet: '22300' },
  { gde: 'тренажёр 1.13', n: 'tren', vid: 'skidka', nomer: 1, procent: 10, otvet: '16200' },
  { gde: 'тренажёр 1.14', n: 'tren', vid: 'skidka', nomer: 2, procent: 10, otvet: '17550' },
  { gde: 'тренажёр 1.15', n: 'tren', vid: 'skidka', nomer: 3, procent: 15, otvet: '12750' },
  /* «Тренажёр», задание 2 (стр. 3–4). */
  { gde: 'тренажёр 2.1', n: 'tren', vid: 'obemMax', poryadok: [1, 3, 2], otvet: '132' },
  { gde: 'тренажёр 2.2', n: 'tren', vid: 'obemMin', poryadok: [1, 3, 2], otvet: '132' },
  {
    gde: 'тренажёр 2.3',
    n: 'tren',
    vid: 'proshlyyGod',
    skidki: [10, 35, 25],
    nomer: 1,
    otvet: '20000',
  },
  {
    gde: 'тренажёр 2.4',
    n: 'tren',
    vid: 'proshlyyGod',
    skidki: [10, 35, 25],
    nomer: 2,
    otvet: '30000',
  },
  {
    gde: 'тренажёр 2.5',
    n: 'tren',
    vid: 'proshlyyGod',
    skidki: [10, 35, 25],
    nomer: 3,
    otvet: '20000',
  },
  {
    gde: 'тренажёр 2.6',
    n: 'tren',
    vid: 'dostavkaSkidka',
    nomer: 2,
    u: d(1000, 19000, 5, 30),
    otvet: '19225',
  },
  {
    gde: 'тренажёр 2.7',
    n: 'tren',
    vid: 'dostavkaSkidka',
    nomer: 2,
    u: d(1000, 19000, 10, 25),
    otvet: '18300',
  },
  {
    gde: 'тренажёр 2.8',
    n: 'tren',
    vid: 'dostavkaSkidka',
    nomer: 1,
    u: d(1000, 17000, 15, 20),
    otvet: '16100',
  },
  {
    gde: 'тренажёр 2.9',
    n: 'tren',
    vid: 'dostavkaSkidka',
    nomer: 1,
    u: d(1000, 17000, 5, 25),
    otvet: '17850',
  },
  /* «Тренажёр», задание 3 (стр. 5–9): арки, высота AB и ширина BD. */
  { gde: 'тренажёр 3.1', vid: 'arka', h: 44, w: 66, otvet: '55' },
  { gde: 'тренажёр 3.2', vid: 'arka', h: 60, w: 64, otvet: '68' },
  { gde: 'тренажёр 3.3', vid: 'arka', h: 48, w: 72, otvet: '60' },
  { gde: 'тренажёр 3.4', vid: 'arka', h: 45, w: 48, otvet: '51' },
  { gde: 'тренажёр 3.5', vid: 'arka', h: 48, w: 40, otvet: '52' },
  { gde: 'тренажёр 3.6', vid: 'arka', h: 52, w: 78, otvet: '65' },
  { gde: 'тренажёр 3.7', vid: 'arka', h: 40, w: 60, otvet: '50' },
  { gde: 'тренажёр 3.8', vid: 'arka', h: 60, w: 50, otvet: '65' },
  { gde: 'тренажёр 3.9', vid: 'arka', h: 36, w: 54, otvet: '45' },
  { gde: 'тренажёр 3.10', vid: 'arka', h: 72, w: 42, otvet: '75' },
  /* «Тренажёр по 5», вариант 1 (стр. 1–2). */
  { gde: 'по 5, в. 1, № 1', n: 'tren', vid: 'massy', poryadok: [3, 1, 2], otvet: '312' },
  { gde: 'по 5, в. 1, № 2', n: 'tren', vid: 'obem', otvet: '15,4' },
  { gde: 'по 5, в. 1, № 3', n: 'tren', vid: 'drovaDostavka', dostavka: 1400, otvet: '20900' },
  {
    gde: 'по 5, в. 1, № 4',
    n: 'tren',
    vid: 'dostavkaSkidka',
    nomer: 2,
    u: d(1000, 19000, 5, 30),
    otvet: '19225',
  },
  { gde: 'по 5, в. 1, № 5', vid: 'arka', h: 52, w: 78, otvet: '65' },
  /* Вариант 2 (стр. 3–4). */
  { gde: 'по 5, в. 2, № 1', n: 'po5v2', vid: 'stoimosti', poryadok: [2, 3, 1], otvet: '231' },
  { gde: 'по 5, в. 2, № 2', n: 'po5v2', vid: 'obem', otvet: '15,2' },
  { gde: 'по 5, в. 2, № 3', n: 'po5v2', vid: 'drovaDostavka', dostavka: 1200, otvet: '19700' },
  {
    gde: 'по 5, в. 2, № 4',
    n: 'po5v2',
    vid: 'dostavkaSkidka',
    nomer: 2,
    u: d(1000, 15000, 10, 25),
    otvet: '17400',
  },
  { gde: 'по 5, в. 2, № 5', vid: 'arka', h: 48, w: 40, otvet: '52' },
  /* Вариант 3 (стр. 5–6). */
  { gde: 'по 5, в. 3, № 1', n: 'po5v3', vid: 'massy', poryadok: [3, 2, 1], otvet: '321' },
  { gde: 'по 5, в. 3, № 2', n: 'po5v3', vid: 'pol', otvet: '6,8' },
  { gde: 'по 5, в. 3, № 3', n: 'po5v3', vid: 'elektroDostavka', dostavka: 1000, otvet: '27300' },
  {
    gde: 'по 5, в. 3, № 4',
    n: 'po5v3',
    vid: 'dostavkaSkidka',
    nomer: 1,
    u: d(800, 20000, 15, 20),
    otvet: '19340',
  },
  { gde: 'по 5, в. 3, № 5', vid: 'arka', h: 44, w: 66, otvet: '55' },
  /* Вариант 4 (стр. 7–8). */
  { gde: 'по 5, в. 4, № 1', n: 'po5v4', vid: 'stoimosti', poryadok: [1, 3, 2], otvet: '132' },
  { gde: 'по 5, в. 4, № 2', n: 'po5v4', vid: 'potolok', otvet: '7' },
  { gde: 'по 5, в. 4, № 3', n: 'po5v4', vid: 'elektroDostavka', dostavka: 800, otvet: '25200' },
  {
    gde: 'по 5, в. 4, № 4',
    n: 'po5v4',
    vid: 'dostavkaSkidka',
    nomer: 1,
    u: d(1000, 15000, 5, 25),
    otvet: '16425',
  },
  { gde: 'по 5, в. 4, № 5', vid: 'arka', h: 72, w: 42, otvet: '75' },
  /* Вариант 5 (стр. 9–10). */
  { gde: 'по 5, в. 5, № 1', n: 'po5v5', vid: 'obemMax', poryadok: [2, 3, 1], otvet: '231' },
  { gde: 'по 5, в. 5, № 2', n: 'po5v5', vid: 'steny', otvet: '22,92' },
  { gde: 'по 5, в. 5, № 3', n: 'po5v5', vid: 'dorozhe', otvet: '5500' },
  {
    gde: 'по 5, в. 5, № 4',
    n: 'po5v5',
    vid: 'proshlyyGod',
    skidki: [15, 40, 25],
    nomer: 2,
    otvet: '40000',
  },
  { gde: 'по 5, в. 5, № 5', vid: 'arka', h: 48, w: 72, otvet: '60' },
  /* Вариант 6 (стр. 11–12). */
  { gde: 'по 5, в. 6, № 1', n: 'po5v6', vid: 'obemMin', poryadok: [3, 1, 2], otvet: '312' },
  { gde: 'по 5, в. 6, № 2', n: 'po5v6', vid: 'steny', otvet: '20,12' },
  { gde: 'по 5, в. 6, № 3', n: 'po5v6', vid: 'deshevle', otvet: '1200' },
  {
    gde: 'по 5, в. 6, № 4',
    n: 'po5v6',
    vid: 'proshlyyGod',
    skidki: [10, 35, 25],
    nomer: 3,
    otvet: '30000',
  },
  { gde: 'по 5, в. 6, № 5', vid: 'arka', h: 45, w: 48, otvet: '51' },
  /* Вариант 7 (стр. 13–14). */
  { gde: 'по 5, в. 7, № 1', n: 'po5v7', vid: 'obem', otvet: '14,52' },
  { gde: 'по 5, в. 7, № 2', n: 'po5v7', vid: 'skidka', nomer: 2, procent: 10, otvet: '20250' },
  { gde: 'по 5, в. 7, № 3', n: 'po5v7', vid: 'deshevle', otvet: '3000' },
  {
    gde: 'по 5, в. 7, № 4',
    n: 'po5v7',
    vid: 'dostavkaSkidka',
    nomer: 3,
    u: d(1000, 18000, 5, 30),
    otvet: '19700',
  },
  { gde: 'по 5, в. 7, № 5', vid: 'arka', h: 36, w: 54, otvet: '45' },
  /* Вариант 8 (стр. 15–16). */
  { gde: 'по 5, в. 8, № 1', n: 'po5v8', vid: 'obem', otvet: '15,36' },
  { gde: 'по 5, в. 8, № 2', n: 'po5v8', vid: 'skidka', nomer: 3, procent: 15, otvet: '18700' },
  { gde: 'по 5, в. 8, № 3', n: 'po5v8', vid: 'dorozhe', otvet: '4000' },
  {
    gde: 'по 5, в. 8, № 4',
    n: 'po5v8',
    vid: 'dostavkaSkidka',
    nomer: 3,
    u: d(1000, 20000, 10, 35),
    otvet: '20450',
  },
  { gde: 'по 5, в. 8, № 5', vid: 'arka', h: 60, w: 64, otvet: '68' },
];
