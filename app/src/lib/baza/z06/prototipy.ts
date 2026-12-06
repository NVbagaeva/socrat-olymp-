/**
 * База, №6: выбор оптимального варианта.
 *
 * A — отбор строк таблицы по условиям, B — наборы (покрыть всё в
 * пределах суммы или дешевле всего), C — посчитать варианты и сравнить,
 * D — тарифы, проценты, кредит, судейские оценки. Генераторы — vybor.ts,
 * nabory.ts и raschet.ts.
 */

import type { GruppaBazy, Prototip } from '../types';
import { P09_06, P10_06, P11_06 } from './nabory';
import {
  P12_06,
  P13_06,
  P14_06,
  P15_06,
  P16_06,
  P17_06,
  P18_06,
  P19_06,
  P20_06,
  P21_06,
  P22_06,
  P23_06,
} from './raschet';
import { P01_06, P02_06, P03_06, P04_06, P05_06, P06_06, P07_06, P08_06 } from './vybor';

export const GRUPPY_06: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Отбор по условиям из таблицы', znak: 'x \\leqslant a', ton: 'green' },
  { id: 'B', nazvanie: 'Наборы: покрыть всё', znak: '1 + 3 + 5', ton: 'blue' },
  { id: 'C', nazvanie: 'Посчитать и сравнить', znak: '\\min(A, B, C)', ton: 'orange' },
  { id: 'D', nazvanie: 'Тарифы, проценты, кредит', znak: 'a + b\\,(t - t_0)', ton: 'navy' },
];

export const PROTOTIPY_06: Prototip[] = [
  P01_06,
  P02_06,
  P03_06,
  P04_06,
  P05_06,
  P06_06,
  P07_06,
  P08_06,
  P09_06,
  P10_06,
  P11_06,
  P12_06,
  P13_06,
  P14_06,
  P15_06,
  P16_06,
  P17_06,
  P18_06,
  P19_06,
  P20_06,
  P21_06,
  P22_06,
  P23_06,
];
