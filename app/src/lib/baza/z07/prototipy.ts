/**
 * База, №7: соответствия по графикам и таблицам.
 *
 * A — процессы во времени (график или таблица ↔ характеристики периодов;
 * две линии на одном графике — dveLinii.ts),
 * B — функции на отрезке и прямые, C — производная (знаки, касательные,
 * графики производных). Генераторы — processy.ts и funkcii.ts.
 */

import type { GruppaBazy, Prototip } from '../types';
import { P05_07, P06_07, P07_07, P08_07, P09_07, P10_07, P11_07, P12_07 } from './funkcii';
import { P13_07 } from './dveLinii';
import { P01_07, P02_07, P03_07, P04_07 } from './processy';

export const GRUPPY_07: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Процессы: график и таблица', znak: 't \\mapsto y', ton: 'green' },
  { id: 'B', nazvanie: 'Функции на отрезке и прямые', znak: 'y = kx + b', ton: 'blue' },
  { id: 'C', nazvanie: 'Производная', znak: "f'(x_0) = k", ton: 'orange' },
];

export const PROTOTIPY_07: Prototip[] = [
  P01_07,
  P02_07,
  P03_07,
  P04_07,
  P13_07,
  P05_07,
  P06_07,
  P07_07,
  P08_07,
  P09_07,
  P10_07,
  P11_07,
  P12_07,
];
