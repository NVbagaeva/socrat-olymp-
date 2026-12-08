/**
 * Все задачи из файлов «Примеры прототипов» и «Примеры решений»
 * задания 7 «Задачника ОГЭ 2026» Е. А. Ширяевой — данными для
 * генератора (lib/oge/chislovaya-pryamaya). otvetZadachnika — ответ из
 * «Примеров решений»: pnpm test:oge-chislovaya-pryamaya собирает задачу
 * моделью и сверяет.
 *
 * Положения точек сняты с рисунков задачника (в «Примерах решений»
 * автор сам подставляет a ≈ 3,8, m = −1, n = 2, x ≈ 0,9 — они и взяты).
 * Первый пример каждого типа показан на странице в «Типах задач».
 */

import { drob } from '@/lib/oge/chislovaya-pryamaya/drob';
import type { DannyePoTipu } from '@/lib/oge/chislovaya-pryamaya/zadachi';
import type { KodTipa } from '@/lib/oge/chislovaya-pryamaya/tipy';

export type Primer = {
  [K in KodTipa]: {
    kod: K;
    /** Где в задачнике: блок и номер. */
    gde: string;
    dannye: DannyePoTipu[K];
    otvetZadachnika: string;
  };
}[KodTipa];

const B1 = 'Блок 1 «ФИПИ»';
const B2 = 'Блок 2 «ФИПИ. Расширенная версия»';
const B3 = '«Типовые экзаменационные варианты»';

export const PRIMERY: readonly Primer[] = [
  {
    kod: 'chislo-a',
    gde: `${B1}, задание 1`,
    dannye: {
      a: drob(38, 10),
      utv: [
        { vid: 'a-c', znak: '<', c: 3 },
        { vid: 'a-c', znak: '>', c: 4 },
        { vid: 'c-a', znak: '<', c: 5 },
        { vid: 'c-a', znak: '>', c: 4 },
      ],
    },
    otvetZadachnika: '4',
  },
  {
    kod: 'dva-chisla',
    gde: `${B1}, задание 2`,
    dannye: {
      tochki: [
        { imya: 'm', x: -1 },
        { imya: 'n', x: 2 },
      ],
      utv: [
        { vid: 'summa', x: 'm', y: 'n', znak: '>' },
        { vid: 'raznost', x: 'n', y: 'm', znak: '>' },
        { vid: 'kvLevyy', x: 'm', y: 'n', znak: '<' },
        { vid: 'kvPravyy', x: 'm', y: 'n', znak: '<' },
      ],
      ishchem: 'neverno',
    },
    otvetZadachnika: '3',
  },
  {
    kod: 'raznosti',
    gde: `${B1}, задание 3`,
    dannye: {
      tochki: [
        { imya: 'r', x: 0 },
        { imya: 's', x: 5 },
        { imya: 't', x: 4 },
      ],
      raznosti: [
        ['s', 'r'],
        ['s', 't'],
        ['r', 't'],
      ],
      ishchem: 'otric',
    },
    otvetZadachnika: '3',
  },
  {
    kod: 'tochka-drob',
    gde: `${B1}, задание 4`,
    dannye: { k: 4, x: drob(37, 7) },
    otvetZadachnika: '3',
  },
  {
    kod: 'mezhdu-celymi-drob',
    gde: `${B1}, задание 5`,
    dannye: {
      x: drob(171, 14),
      varianty: [
        [11, 12],
        [12, 13],
        [13, 14],
        [14, 15],
      ],
    },
    otvetZadachnika: '2',
  },
  {
    kod: 'promezhutok-drob',
    gde: `${B1}, задание 6`,
    dannye: {
      x: drob(5, 7),
      varianty: [
        ['0,4', '0,5'],
        ['0,5', '0,6'],
        ['0,6', '0,7'],
        ['0,7', '0,8'],
      ],
    },
    otvetZadachnika: '4',
  },
  {
    kod: 'mezhdu-drobyami',
    gde: `${B1}, задание 7`,
    dannye: { a: drob(9, 4), b: drob(7, 3), varianty: ['2,1', '2,2', '2,3', '2,4'] },
    otvetZadachnika: '3',
  },
  {
    kod: 'otrezok-drob',
    gde: `${B1}, задание 8`,
    dannye: { otrezok: [5, 6], varianty: [52, 60, 68, 72].map((p) => drob(p, 11)) },
    otvetZadachnika: '2',
  },
  {
    kod: 'chislo-tochki-drob',
    gde: `${B1}, задание 9`,
    dannye: {
      shkala: 'desyatye',
      tochka: drob(64, 100),
      varianty: [3, 5, 9, 11].map((p) => drob(p, 14)),
    },
    otvetZadachnika: '3',
  },
  {
    kod: 'chislo-tochki-drob',
    gde: `${B1}, задание 10`,
    dannye: {
      shkala: 'celye',
      tochka: drob(72, 10),
      varianty: [100, 103, 115, 122].map((p) => drob(p, 17)),
    },
    otvetZadachnika: '4',
  },
  {
    kod: 'poryadok-desyatichnyh',
    gde: `${B1}, задание 11`,
    dannye: { chisla: ['0,27', '-0,028', '-0,209', '0,021'], iskomoe: 0 },
    otvetZadachnika: '4',
  },
  {
    kod: 'tochka-koren',
    gde: `${B1}, задание 12`,
    dannye: { k: 6, n: 45 },
    otvetZadachnika: '2',
  },
  {
    kod: 'mezhdu-celymi-koren',
    gde: `${B1}, задание 13`,
    dannye: {
      n: 67,
      varianty: [
        [6, 7],
        [66, 68],
        [8, 9],
        [33, 34],
      ],
    },
    otvetZadachnika: '3',
  },
  {
    kod: 'otrezok-koren',
    gde: `${B1}, задание 14`,
    dannye: { otrezok: [5, 6], varianty: [5, 6, 20, 29] },
    otvetZadachnika: '4',
  },
  {
    kod: 'moduli',
    gde: `${B2}, задание 1`,
    dannye: {
      tochki: [
        { imya: 'm', x: -2 },
        { imya: 'n', x: 3 },
      ],
      poryadok: 0,
    },
    otvetZadachnika: '1',
  },
  {
    kod: 'stepeni',
    gde: `${B2}, задание 2`,
    dannye: { a: drob(-8, 10), pokazateli: [1, 2, 3] },
    otvetZadachnika: '1',
  },
  {
    kod: 'sravnenie-drobey',
    gde: `${B2}, задание 3`,
    dannye: { k: 3, znak: '<' },
    otvetZadachnika: '1',
  },
  {
    kod: 'svoystva',
    gde: `${B2}, задание 4`,
    dannye: {
      x: 'x',
      y: 'y',
      utv: [
        { vid: 'minus', c: 31 },
        { vid: 'del', c: 13 },
        { vid: 'delMinus', c: 4 },
        { vid: 'plus', c: 17 },
      ],
    },
    otvetZadachnika: '3',
  },
  {
    kod: 'obratnye',
    gde: `${B2}, задание 5`,
    dannye: {
      tochki: [
        { imya: 'x', x: drob(9, 10) },
        { imya: 'y', x: drob(12, 10) },
      ],
      varianty: [
        ['u', '1', 'v'],
        ['v', '1', 'u'],
        ['v', 'u', '1'],
        ['1', 'u', 'v'],
      ],
    },
    otvetZadachnika: '2',
  },
  {
    kod: 'tochka-smeshannye',
    gde: `${B2}, задание 6`,
    dannye: {
      chisla: [
        { vid: 'drob', d: drob(2, 9) },
        { vid: 'drob', d: drob(11, 4) },
        { vid: 'des', s: '1,2' },
        { vid: 'des', s: '0,6' },
      ],
      tochka: 1,
      sVariantami: false,
    },
    otvetZadachnika: '0,6',
  },
  {
    kod: 'shkala-drobey',
    gde: `${B2}, задание 7`,
    dannye: { m: 9, x: drob(8, 11), kletki: [5, 6, 7, 8] },
    otvetZadachnika: '2',
  },
  {
    kod: 'promezhutok-koren',
    gde: `${B2}, задание 8`,
    dannye: {
      n: 21,
      varianty: [
        [3, 4],
        [4, 5],
        [5, 6],
        [6, 7],
      ],
    },
    otvetZadachnika: '2',
  },
  {
    kod: 'chislo-tochki-koren',
    gde: `${B2}, задание 9`,
    dannye: { k: 5, tochka: drob(58, 10), varianty: [24, 29, 34, 42] },
    otvetZadachnika: '3',
  },
  {
    kod: 'celye-mezhdu-kornyami',
    gde: `${B2}, задание 10`,
    dannye: { a: { k: 2, n: 5 }, b: { k: 5, n: 2 } },
    otvetZadachnika: '3',
  },
  {
    kod: 'otrezok-drob',
    gde: `${B3}, задание 1`,
    dannye: { otrezok: [-6, -5], varianty: [-92, -83, -71, -67].map((p) => drob(p, 15)) },
    otvetZadachnika: '2',
  },
  {
    kod: 'poryadok-drobey',
    gde: `${B3}, задание 2`,
    dannye: { chisla: [drob(-6, 7), drob(6, 7), drob(6, 11), drob(6, 17)], iskomoe: 2 },
    otvetZadachnika: '3',
  },
  {
    kod: 'mezhdu-celymi-drob',
    gde: `${B3}, задание 3`,
    dannye: {
      x: drob(-128, 13),
      varianty: [
        [-9, -8],
        [-11, -10],
        [-10, -9],
        [-12, -11],
      ],
    },
    otvetZadachnika: '3',
  },
];
