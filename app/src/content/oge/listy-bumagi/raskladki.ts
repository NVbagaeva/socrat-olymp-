/**
 * Раскладки листа А0 для рисунка сюжета «Листы бумаги» (ОГЭ, задания 1–5).
 *
 * Первая — как на рисунке ФИПИ в задачнике: А1 справа, А2 снизу, А3
 * справа, А4 снизу, А5 справа, слева от А5 — ещё один лист А5 без
 * подписи. Остальные пять нарисованы для сайта: лист режут в другом
 * порядке и глубже — до А6 и А7, — чтобы ученик видел, что формат
 * определяется размером, а не местом на листе.
 *
 * Как читается раскладка — lib/oge/listy-bumagi/tipy.ts (Raskladka),
 * раскрой считает raskroy() в formaty.ts.
 */

import type { Raskladka } from '@/lib/oge/listy-bumagi/tipy';

export const RASKLADKA_FIPI: Raskladka = {
  id: 'fipi',
  imya: 'Как у ФИПИ: А1 справа',
  khody: ['konec', 'konec', 'konec', 'konec', 'konec'],
};

export const RASKLADKI: readonly Raskladka[] = [
  RASKLADKA_FIPI,
  {
    id: 'zerkalo',
    imya: 'А1 слева, до А6',
    khody: ['nachalo', 'konec', 'nachalo', 'konec', 'nachalo', 'konec'],
  },
  {
    id: 'spiral',
    imya: 'Спираль по часовой стрелке',
    khody: ['konec', 'konec', 'nachalo', 'nachalo', 'konec', 'konec', 'nachalo'],
  },
  {
    id: 'verkh',
    imya: 'А2 сверху, до А6',
    khody: ['konec', 'nachalo', 'konec', 'nachalo', 'konec', 'nachalo'],
  },
  {
    id: 'spiral-protiv',
    imya: 'Спираль против часовой стрелки',
    khody: ['nachalo', 'nachalo', 'konec', 'konec', 'nachalo', 'nachalo', 'konec'],
  },
  {
    id: 'ugol',
    imya: 'К правому нижнему углу, до А7',
    khody: ['nachalo', 'nachalo', 'nachalo', 'nachalo', 'nachalo', 'nachalo', 'nachalo'],
  },
];
