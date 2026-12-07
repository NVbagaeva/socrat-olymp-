/**
 * Наполненные разделы базы: номер задания → данные раздела.
 * Серверный модуль: его берут страницы на сборке и скрипты. В браузер
 * прототипы грузятся отдельно, по требованию (lib/baza/zagruzka.ts).
 */

import { RAZDEL_01 } from '@/content/baza/z01';
import { RAZDEL_02 } from '@/content/baza/z02';
import { RAZDEL_03 } from '@/content/baza/z03';
import { RAZDEL_04 } from '@/content/baza/z04';
import { RAZDEL_05 } from '@/content/baza/z05';
import { RAZDEL_06 } from '@/content/baza/z06';
import { RAZDEL_07 } from '@/content/baza/z07';
import { RAZDEL_08 } from '@/content/baza/z08';
import { RAZDEL_09 } from '@/content/baza/z09';
import { RAZDEL_10 } from '@/content/baza/z10';
import { RAZDEL_11 } from '@/content/baza/z11';
import { RAZDEL_12 } from '@/content/baza/z12';
import { RAZDEL_13 } from '@/content/baza/z13';
import { RAZDEL_14 } from '@/content/baza/z14';
import { RAZDEL_15 } from '@/content/baza/z15';
import { RAZDEL_16 } from '@/content/baza/z16';
import { RAZDEL_17 } from '@/content/baza/z17';
import { RAZDEL_18 } from '@/content/baza/z18';
import { RAZDEL_19 } from '@/content/baza/z19';
import { RAZDEL_20 } from '@/content/baza/z20';
import { RAZDEL_21 } from '@/content/baza/z21';
import type { RazdelBazy } from './types';

const RAZDELY: Readonly<Record<string, RazdelBazy>> = {
  '1': RAZDEL_01,
  '2': RAZDEL_02,
  '3': RAZDEL_03,
  '4': RAZDEL_04,
  '5': RAZDEL_05,
  '6': RAZDEL_06,
  '7': RAZDEL_07,
  '8': RAZDEL_08,
  '9': RAZDEL_09,
  '10': RAZDEL_10,
  '11': RAZDEL_11,
  '12': RAZDEL_12,
  '13': RAZDEL_13,
  '14': RAZDEL_14,
  '15': RAZDEL_15,
  '16': RAZDEL_16,
  '17': RAZDEL_17,
  '18': RAZDEL_18,
  '19': RAZDEL_19,
  '20': RAZDEL_20,
  '21': RAZDEL_21,
};

/** Раздел задания базы; undefined — наполнения ещё нет. */
export function razdelBazy(slug: string): RazdelBazy | undefined {
  return RAZDELY[slug];
}

export function napolnennyeRazdely(): RazdelBazy[] {
  return Object.values(RAZDELY);
}
