/**
 * Разбор сюжета «Листы бумаги» по задаче ФИПИ: таблица и девять
 * вопросов из стороннего задачника (примеры решений), собранные
 * генератором вопросов. otvetZadachnika — ответ из задачника:
 * pnpm test:oge-listy-bumagi сверяет его с генератором.
 */

import { RAZMERY } from '@/lib/oge/listy-bumagi/formaty';
import type { Uslovie } from '@/lib/oge/listy-bumagi/tipy';
import {
  voprosKolichestvo,
  voprosMassa,
  voprosOtnoshenie,
  voprosPloshchad,
  voprosRazmer,
  voprosShrift,
  voprosSootvetstvie,
  type Vopros,
} from '@/lib/oge/listy-bumagi/zadachi';

/** Таблица ФИПИ: листы № 1–4 — форматы А5, А2, А0, А3. */
export const USLOVIE_FIPI: Uslovie = {
  stroki: [5, 2, 0, 3].map((f) => ({ format: f, ...RAZMERY[f]! })),
};
const U = USLOVIE_FIPI;

export interface PunktRazbora {
  /** Какое задание ОГЭ (1–5) этот вопрос. */
  zadanie: 1 | 2 | 3 | 4 | 5;
  vopros: Vopros;
  otvetZadachnika: string;
}

/* Сторона листа — от того же соседа, что в задачнике: ширина А4 — по А5,
   длина А1 — по А2. */
export const RAZBOR: readonly PunktRazbora[] = [
  { zadanie: 1, vopros: voprosSootvetstvie(U), otvetZadachnika: '3241' },
  { zadanie: 2, vopros: voprosKolichestvo(1, 5), otvetZadachnika: '16' },
  { zadanie: 3, vopros: voprosRazmer(U, 4, 'shirina', { ot: 5 }), otvetZadachnika: '210' },
  { zadanie: 3, vopros: voprosRazmer(U, 1, 'dlina', { ot: 2 }), otvetZadachnika: '840' },
  { zadanie: 4, vopros: voprosOtnoshenie(U, 6, 'bolshaya-k-menshey'), otvetZadachnika: '1,4' },
  { zadanie: 4, vopros: voprosOtnoshenie(U, 5, 'diagonal-k-menshey'), otvetZadachnika: '1,7' },
  { zadanie: 4, vopros: voprosPloshchad(3), otvetZadachnika: '1250' },
  { zadanie: 5, vopros: voprosMassa(2, 120, 180), otvetZadachnika: '5400' },
  { zadanie: 5, vopros: voprosShrift(U, 2, 3, 20, 'fipi'), otvetZadachnika: '14' },
];
