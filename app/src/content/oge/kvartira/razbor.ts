/**
 * Разбор сюжета «Квартира» на плане ФИПИ: те же вопросы, что в задачнике
 * (примеры решений), собранные генератором вопросов. otvetZadachnika —
 * ответ из задачника: pnpm test:oge-kvartira сверяет его с генератором.
 */

import {
  PLITY_FIPI,
  STIRALKI_FIPI,
  TARIFY_FIPI,
  zadachaInterneta,
  zadachaPlity,
  zadachaStiralki,
} from '@/lib/oge/kvartira/tablicy';
import {
  nomeraFipi,
  voprosOkno,
  voprosPlitka,
  voprosPloshchad,
  voprosProcent,
  voprosTablica,
  voprosVybor,
  type Vopros,
} from '@/lib/oge/kvartira/zadachi';
import { PLAN_FIPI } from './plany';

export const NOMERA_FIPI = nomeraFipi(PLAN_FIPI);
const P = PLAN_FIPI;
const N = NOMERA_FIPI;

export interface PunktRazbora {
  /** Какое задание ОГЭ (1–5) этот вопрос. */
  zadanie: 1 | 2 | 3 | 4 | 5;
  vopros: Vopros;
  otvetZadachnika: string;
  /** Подсветить на плане при разборе. */
  podsvetka: readonly string[];
}

export const RAZBOR: readonly PunktRazbora[] = [
  { zadanie: 1, vopros: voprosTablica(P, N, ['kladovaya', 'sanuzel', 'spalnya', 'kukhnya']), otvetZadachnika: '4365', podsvetka: [] },
  { zadanie: 2, vopros: voprosOkno(P, N, 'spalnya'), otvetZadachnika: '120', podsvetka: ['spalnya'] },
  { zadanie: 2, vopros: voprosPloshchad(P, N, 'gostinaya'), otvetZadachnika: '23,04', podsvetka: ['gostinaya'] },
  { zadanie: 3, vopros: voprosProcent(P, N, 'koridor', 'kukhnya'), otvetZadachnika: '65', podsvetka: ['koridor', 'kukhnya'] },
  { zadanie: 3, vopros: voprosProcent(P, N, 'lodzhiya-spalnya', 'spalnya'), otvetZadachnika: '37,5', podsvetka: ['lodzhiya-spalnya', 'spalnya'] },
  { zadanie: 4, vopros: voprosPlitka(P, N, ['sanuzel'], { vid: 'Плитка для пола', a: 20, b: 40, upakovka: 8 }), otvetZadachnika: '8', podsvetka: ['sanuzel'] },
  { zadanie: 4, vopros: voprosPlitka(P, N, ['spalnya'], { vid: 'Паркетная доска', a: 20, b: 80, upakovka: 16 }), otvetZadachnika: '6', podsvetka: ['spalnya'] },
  { zadanie: 5, vopros: voprosVybor(zadachaPlity(PLITY_FIPI, { glubina: 60, obemMin: 54 })), otvetZadachnika: '20190', podsvetka: [] },
  { zadanie: 5, vopros: voprosVybor(zadachaStiralki(STIRALKI_FIPI, { tip: 'верт.', vmestMin: 6 })), otvetZadachnika: '28700', podsvetka: [] },
  { zadanie: 5, vopros: voprosVybor(zadachaInterneta(TARIFY_FIPI, 850)), otvetZadachnika: '800', podsvetka: [] },
];
