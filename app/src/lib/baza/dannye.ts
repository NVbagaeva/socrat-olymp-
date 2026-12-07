'use client';

/**
 * Раздел базы в браузере: загрузка банка и прототипов, хранилища
 * прогресса. Всё — по номеру задания, ключи хранилища — с префиксом
 * базы («budetege:baza:zadanie-5:…»): прогресс базы не пересекается с
 * профилем.
 */

import { dataUrl } from '../dataUrl';
import { createLogStore, type LogStore } from '../progressLog';
import { createProgressStore, type ProgressStore } from '../progressStore';
import type { SyncedStore } from '../syncedStore';
import { createVyborBanka } from '../trening/vybor';
import type { VyborBanka } from '../trening/vybor';
import { createZagruzka, type Zagruzka } from '../trening/zagruzka';
import type { Prototip, Resheno, ZadachaLite } from './types';

/* Прототипы раздела — отдельным куском сборки: строками, чтобы сборщик
   знал адреса кусков. Новый раздел базы добавляет сюда строку. */
const PROTOTIPY: Readonly<Record<string, () => Promise<{ prototipy: readonly Prototip[] }>>> = {
  '1': () => import('./z01/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_01 })),
  '2': () => import('./z02/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_02 })),
  '3': () => import('./z03/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_03 })),
  '4': () => import('./z04/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_04 })),
  '5': () => import('./z05/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_05 })),
  '6': () => import('./z06/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_06 })),
  '7': () => import('./z07/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_07 })),
  '8': () => import('./z08/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_08 })),
  '9': () => import('./z09/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_09 })),
  '10': () => import('./z10/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_10 })),
  '11': () => import('./z11/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_11 })),
  '12': () => import('./z12/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_12 })),
  '13': () => import('./z13/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_13 })),
  '14': () => import('./z14/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_14 })),
  '15': () => import('./z15/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_15 })),
  '16': () => import('./z16/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_16 })),
  '17': () => import('./z17/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_17 })),
  '18': () => import('./z18/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_18 })),
  '19': () => import('./z19/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_19 })),
  '20': () => import('./z20/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_20 })),
  '21': () => import('./z21/prototipy').then((m) => ({ prototipy: m.PROTOTIPY_21 })),
};

export interface BrauzerRazdela {
  zagruzka: Zagruzka<ZadachaLite, Resheno, Prototip>;
  log: LogStore;
  vybor: SyncedStore<VyborBanka>;
  opornye: ProgressStore;
}

const razdely = new Map<string, BrauzerRazdela>();

export function brauzerRazdela(slug: string): BrauzerRazdela {
  let r = razdely.get(slug);
  if (r === undefined) {
    const zagruzit = PROTOTIPY[slug];
    if (zagruzit === undefined) throw new Error(`У задания базы №${slug} нет банка`);
    const key = `budetege:baza:zadanie-${slug}`;
    r = {
      zagruzka: createZagruzka<ZadachaLite, Resheno, Prototip>({
        url: (prototip) => dataUrl(`/data/baza/${slug}/${prototip}.json`),
        reshatel: () =>
          zagruzit().then(({ prototipy }) => (id: string) => {
            const p = prototipy.find((x) => x.id === id);
            if (p === undefined) throw new Error(`нет прототипа ${id}`);
            return p;
          }),
      }),
      log: createLogStore(`${key}:log:v1`),
      vybor: createVyborBanka(`${key}:vybor:v1`),
      opornye: createProgressStore(`${key}:opornye:v1`),
    };
    razdely.set(slug, r);
  }
  return r;
}
