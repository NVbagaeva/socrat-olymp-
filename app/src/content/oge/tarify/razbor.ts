/**
 * Разбор сюжета «Тарифы» на рисунке ФИПИ: все двадцать вопросов
 * задачника (примеры решений; 9 и 10 — по два пункта), собранные
 * генератором вопросов. otvetZadachnika — ответ из задачника:
 * pnpm test:oge-tarify сверяет его с генератором.
 */

import {
  voprosAbonplata,
  voprosEkstremum,
  voprosMesyacy,
  voprosPerekhod,
  voprosPeriody,
  voprosProcentMesyacy,
  voprosSchet,
  voprosStoimost,
} from '@/lib/oge/tarify/zadachi';
import {
  BANKI_FIPI,
  OMEGA_FIPI,
  SALONY_FIPI,
  voprosBanki,
  voprosOmega,
  voprosSalony,
} from '@/lib/oge/tarify/zadacha5';
import type { Vopros } from '@/lib/oge/tarify/tipy';
import { SYUZHET_FIPI } from './syuzhety';

const S = SYUZHET_FIPI;

export interface PunktRazbora {
  /** Номер в задачнике: «1», «9 А». */
  nomer: string;
  /** Какое задание ОГЭ (1–5) этот вопрос. */
  zadanie: 1 | 2 | 3 | 4 | 5;
  vopros: Vopros;
  otvetZadachnika: string;
}

export const RAZBOR: readonly PunktRazbora[] = [
  {
    nomer: '1',
    zadanie: 1,
    vopros: voprosMesyacy(S, 'gb', [1, 1.5, 3.75, 3]),
    otvetZadachnika: '12289',
  },
  {
    nomer: '2',
    zadanie: 1,
    vopros: voprosMesyacy(S, 'minuty', [300, 200, 150, 175]),
    otvetZadachnika: '19114',
  },
  /* Периоды: февраль – март, май – июнь, август – сентябрь, ноябрь – декабрь. */
  { nomer: '3', zadanie: 1, vopros: voprosPeriody(S, [1, 4, 7, 10]), otvetZadachnika: '3241' },
  { nomer: '4', zadanie: 2, vopros: voprosStoimost(S, 7), otvetZadachnika: '670' },
  { nomer: '5', zadanie: 3, vopros: voprosSchet(S, 'neMinuty'), otvetZadachnika: '5' },
  { nomer: '6', zadanie: 3, vopros: voprosSchet(S, 'daGb'), otvetZadachnika: '4' },
  { nomer: '7', zadanie: 3, vopros: voprosSchet(S, 'oba'), otvetZadachnika: '3' },
  { nomer: '8', zadanie: 3, vopros: voprosSchet(S, 'rovno', 360), otvetZadachnika: '4' },
  { nomer: '9 А', zadanie: 3, vopros: voprosEkstremum(S, 'minuty', 'max'), otvetZadachnika: '375' },
  { nomer: '9 Б', zadanie: 3, vopros: voprosEkstremum(S, 'minuty', 'min'), otvetZadachnika: '150' },
  { nomer: '10 А', zadanie: 3, vopros: voprosEkstremum(S, 'gb', 'max'), otvetZadachnika: '4' },
  { nomer: '10 Б', zadanie: 3, vopros: voprosEkstremum(S, 'gb', 'min'), otvetZadachnika: '1' },
  /* Сентябрь по сравнению с августом; октябрь по сравнению с сентябрём. */
  { nomer: '11', zadanie: 4, vopros: voprosProcentMesyacy(S, 'gb', 7), otvetZadachnika: '20' },
  { nomer: '12', zadanie: 4, vopros: voprosProcentMesyacy(S, 'minuty', 8), otvetZadachnika: '75' },
  {
    nomer: '13',
    zadanie: 4,
    vopros: voprosAbonplata(S, { vid: 'povysilas', p: 20 }),
    otvetZadachnika: '432',
  },
  {
    nomer: '14',
    zadanie: 4,
    vopros: voprosAbonplata(S, { vid: 'proshlyy', p: 20, rost: true }),
    otvetZadachnika: '300',
  },
  {
    nomer: '15',
    zadanie: 4,
    vopros: voprosAbonplata(S, { vid: 'proshlyy', p: 10, rost: false }),
    otvetZadachnika: '400',
  },
  {
    nomer: '16',
    zadanie: 4,
    vopros: voprosAbonplata(S, { vid: 'stala', x: 486 }),
    otvetZadachnika: '35',
  },
  { nomer: '17', zadanie: 5, vopros: voprosPerekhod(S, 420), otvetZadachnika: '420' },
  { nomer: '18', zadanie: 5, vopros: voprosSalony(SALONY_FIPI), otvetZadachnika: '18780' },
  { nomer: '19', zadanie: 5, vopros: voprosOmega(OMEGA_FIPI), otvetZadachnika: '860' },
  { nomer: '20', zadanie: 5, vopros: voprosBanki(BANKI_FIPI), otvetZadachnika: '20000' },
];
