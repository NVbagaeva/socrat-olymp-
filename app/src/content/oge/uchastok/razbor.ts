/**
 * Разбор сюжета «Участок» на планах ФИПИ: все вопросы примеров решений
 * задачника, собранные генератором вопросов. otvetZadachnika — ответ из
 * задачника: pnpm test:oge-uchastok сверяет его с генератором.
 */

import {
  KRASKA_FIPI,
  OTOPLENIE_FIPI,
  zadachaKraski,
  zadachaOtopleniya,
} from '@/lib/oge/uchastok/tablicy';
import {
  nomeraFipi,
  voprosDolya,
  voprosGrunt,
  voprosPerimetr,
  voprosPlitka,
  voprosPlitkaM2,
  voprosProcent,
  voprosRasstoyanie,
  voprosTablica,
  voprosVybor,
  type Vopros,
} from '@/lib/oge/uchastok/zadachi';
import { PLAN_FIPI, PLAN_FIPI_2 } from './plany';

export const NOMERA_FIPI = nomeraFipi(PLAN_FIPI);
export const NOMERA_FIPI_2 = nomeraFipi(PLAN_FIPI_2);
const P = PLAN_FIPI;
const N = NOMERA_FIPI;

export interface PunktRazbora {
  /** Какое задание ОГЭ (1–5) этот вопрос. */
  zadanie: 1 | 2 | 3 | 4 | 5;
  vopros: Vopros;
  otvetZadachnika: string;
  /** Показать в разборе план с подсветкой и отрезком. */
  risunok?: boolean;
}

/** Задание 1 примеров решений: п. Синицыно, одиннадцать вопросов. */
export const RAZBOR: readonly PunktRazbora[] = [
  {
    zadanie: 1,
    vopros: voprosTablica(P, N, ['teplica', 'banya', 'saray', 'yabloni']),
    otvetZadachnika: '3475',
  },
  {
    zadanie: 2,
    vopros: voprosRasstoyanie(P, N, 'garazh', 'banya'),
    otvetZadachnika: '16',
    risunok: true,
  },
  { zadanie: 2, vopros: voprosPerimetr(P, N), otvetZadachnika: '36', risunok: true },
  { zadanie: 3, vopros: voprosGrunt(P, N), otvetZadachnika: '104' },
  { zadanie: 3, vopros: voprosPlitka(P, 'dorozhki', 8, true), otvetZadachnika: '4' },
  { zadanie: 3, vopros: voprosPlitkaM2(P, { ploshchadka: 'mezhdu' }, 3.5), otvetZadachnika: '12' },
  { zadanie: 4, vopros: voprosDolya(P, N, 'banya'), otvetZadachnika: '6' },
  { zadanie: 4, vopros: voprosProcent(P, N, 'saray', 'garazh'), otvetZadachnika: '25' },
  { zadanie: 4, vopros: voprosProcent(P, N, 'banya', 'teplica'), otvetZadachnika: '125' },
  { zadanie: 5, vopros: voprosVybor(zadachaOtopleniya(OTOPLENIE_FIPI)), otvetZadachnika: '450' },
  { zadanie: 5, vopros: voprosVybor(zadachaKraski(KRASKA_FIPI)), otvetZadachnika: '55800' },
];

/** Задание 2 примеров решений: с. Ласточкино, расстояние по теореме Пифагора. */
export const RAZBOR_2: readonly PunktRazbora[] = [
  {
    zadanie: 2,
    vopros: voprosRasstoyanie(PLAN_FIPI_2, NOMERA_FIPI_2, 'teplica', 'banya'),
    otvetZadachnika: '20',
    risunok: true,
  },
];
