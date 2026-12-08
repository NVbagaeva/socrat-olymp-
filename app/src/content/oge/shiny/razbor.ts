/**
 * Разбор сюжета «Шины» на задаче ФИПИ: те же семь вопросов, что в
 * задачнике (примеры решений: задания 1–5 и два дополнительных из
 * демоверсии), собранные генератором вопросов. otvetZadachnika — ответ
 * из задачника: pnpm test:oge-shiny сверяет его с генератором.
 */

import {
  voprosDiametr,
  voprosProcent,
  voprosRaznicaDiametrov,
  voprosRaznicaRadiusov,
  voprosShirina,
  voprosVysota,
  type Vopros,
} from '@/lib/oge/shiny/zadachi';
import { MODEL_FIPI as M } from './modeli';

export interface PunktRazbora {
  /** Какое задание ОГЭ (1–5) этот вопрос. */
  zadanie: 1 | 2 | 3 | 4 | 5;
  vopros: Vopros;
  otvetZadachnika: string;
  /** Из демоверсии — дополнительное задание задачника. */
  demo?: boolean;
}

export const RAZBOR: readonly PunktRazbora[] = [
  { zadanie: 1, vopros: voprosShirina(M, 17, 'naimenshaya'), otvetZadachnika: '185' },
  { zadanie: 2, vopros: voprosVysota({ b: 210, p: 55, d: 17 }), otvetZadachnika: '115,5' },
  { zadanie: 3, vopros: voprosDiametr(M), otvetZadachnika: '640,4' },
  {
    zadanie: 4,
    vopros: voprosRaznicaDiametrov(M, { b: 205, p: 50, d: 17 }),
    otvetZadachnika: '3,6',
  },
  { zadanie: 5, vopros: voprosProcent(M, { b: 215, p: 45, d: 18 }), otvetZadachnika: '1,6' },
  { zadanie: 1, vopros: voprosShirina(M, 18, 'naibolshaya'), otvetZadachnika: '215', demo: true },
  {
    zadanie: 4,
    vopros: voprosRaznicaRadiusov({ b: 185, p: 65, d: 16 }, { b: 215, p: 55, d: 16 }),
    otvetZadachnika: '2',
    demo: true,
  },
];
