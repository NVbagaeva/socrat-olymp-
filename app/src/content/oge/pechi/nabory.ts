/**
 * Наборы данных сюжета «Печь для бани» (ОГЭ, задания 1–5).
 *
 * Первый — задача открытого банка ФИПИ из «Задачника ОГЭ 2026»
 * Е. А. Ширяевой (примеры прототипов): парилка 3,6 × 2 × 2,2 м и три
 * печи. Остальные пять придуманы для сайта: другие размеры парилки и
 * двери, другие печи, электрическая печь не всегда третья, — чтобы
 * ученик учился читать таблицу, а не запоминал ответ.
 *
 * Каждый набор устроен как у ФИПИ, и это проверяет pnpm test:oge-pechi:
 * две дровяные печи и одна электрическая; по объёму парилки подходит
 * ровно одна дровяная (вторая отсекается — часто «на волосок», как
 * 15,84 против 15,5) и электрическая; массы, цены, наименьшие и
 * наибольшие объёмы у печей разные; электрическая дешевле подходящей
 * дровяной, а с кабелем — дороже.
 */

import type { Arka, Nabor } from '@/lib/oge/pechi/tipy';

export const NABOR_FIPI: Nabor = {
  id: 'fipi',
  imya: 'Как у ФИПИ',
  parilka: { dlina: 3.6, shirina: 2, vysota: 2.2, dverShirina: 70, dverVysota: 1.8 },
  pechi: [
    { nomer: 1, tip: 'drova', obemMin: 8, obemMax: 15.5, massa: 45, tsena: 19500 },
    { nomer: 2, tip: 'drova', obemMin: 11, obemMax: 19.5, massa: 53, tsena: 22000 },
    { nomer: 3, tip: 'elektro', obemMin: 9, obemMax: 18, massa: 20, tsena: 17100 },
  ],
  kabel: 5400,
};

export const NABORY: readonly Nabor[] = [
  NABOR_FIPI,
  {
    /* V = 23: дровяная № 2 «до 22,5» не дотягивает. */
    id: 'prostornaya',
    imya: 'Просторная парилка',
    parilka: { dlina: 4, shirina: 2.5, vysota: 2.3, dverShirina: 80, dverVysota: 1.9 },
    pechi: [
      { nomer: 1, tip: 'elektro', obemMin: 12, obemMax: 24, massa: 25, tsena: 21500 },
      { nomer: 2, tip: 'drova', obemMin: 10, obemMax: 22.5, massa: 58, tsena: 24000 },
      { nomer: 3, tip: 'drova', obemMin: 18, obemMax: 26, massa: 72, tsena: 26500 },
    ],
    kabel: 6000,
  },
  {
    /* V = 9: дровяная № 3 начинается с 9,5 — мала не печь, а парилка. */
    id: 'malenkaya',
    imya: 'Маленькая парилка',
    parilka: { dlina: 2.5, shirina: 1.8, vysota: 2, dverShirina: 60, dverVysota: 1.7 },
    pechi: [
      { nomer: 1, tip: 'drova', obemMin: 6, obemMax: 10, massa: 38, tsena: 14500 },
      { nomer: 2, tip: 'elektro', obemMin: 5, obemMax: 12.5, massa: 12, tsena: 11200 },
      { nomer: 3, tip: 'drova', obemMin: 9.5, obemMax: 16, massa: 47, tsena: 17800 },
    ],
    kabel: 4800,
  },
  {
    /* V = 17,64: дровяная № 1 «до 17,5» — мимо. */
    id: 'dlinnaya',
    imya: 'Длинная парилка',
    parilka: { dlina: 4.2, shirina: 2, vysota: 2.1, dverShirina: 70, dverVysota: 1.9 },
    pechi: [
      { nomer: 1, tip: 'drova', obemMin: 12, obemMax: 17.5, massa: 50, tsena: 23000 },
      { nomer: 2, tip: 'drova', obemMin: 15, obemMax: 21, massa: 62, tsena: 25500 },
      { nomer: 3, tip: 'elektro', obemMin: 10, obemMax: 20, massa: 24, tsena: 19800 },
    ],
    kabel: 6300,
  },
  {
    /* V = 17,248: дровяная № 3 «до 17» — мимо. */
    id: 'kvadratnaya',
    imya: 'Квадратная парилка',
    parilka: { dlina: 2.8, shirina: 2.8, vysota: 2.2, dverShirina: 65, dverVysota: 1.8 },
    pechi: [
      { nomer: 1, tip: 'drova', obemMin: 14, obemMax: 20, massa: 55, tsena: 24500 },
      { nomer: 2, tip: 'elektro', obemMin: 8, obemMax: 18.5, massa: 18, tsena: 19400 },
      { nomer: 3, tip: 'drova', obemMin: 9, obemMax: 17, massa: 44, tsena: 20000 },
    ],
    kabel: 5800,
  },
  {
    /* V = 18: ровно на границе «16 – 24» — граница входит. */
    id: 'vysokaya',
    imya: 'Высокая парилка',
    parilka: { dlina: 3, shirina: 2.4, vysota: 2.5, dverShirina: 75, dverVysota: 2 },
    pechi: [
      { nomer: 1, tip: 'drova', obemMin: 10, obemMax: 17.5, massa: 48, tsena: 21000 },
      { nomer: 2, tip: 'drova', obemMin: 16, obemMax: 24, massa: 66, tsena: 28000 },
      { nomer: 3, tip: 'elektro', obemMin: 12, obemMax: 22, massa: 27, tsena: 23500 },
    ],
    kabel: 7000,
  },
];

/** Арка из задачи ФИПИ (пример 13): AB = 60, BD = 64. */
export const ARKA_FIPI: Arka = { vid: 'centr', w: 64, h: 60 };
/** Дополнительное задание задачника (пример 14): кожух 44, концы дуги на 44, верх на 50. */
export const ARKA_DOP: Arka = { vid: 'segment', w: 44, h: 44, H: 50 };
