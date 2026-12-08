/**
 * Разбор сюжета «Печь для бани» на задаче ФИПИ: все четырнадцать
 * вопросов задачника (примеры решений), собранные генератором вопросов.
 * otvetZadachnika — ответ из задачника: pnpm test:oge-pechi сверяет его
 * с генератором.
 */

import {
  voprosArka,
  voprosDeshevle,
  voprosDostavkaSkidka,
  voprosDrovaDostavka,
  voprosElektroDostavka,
  voprosObem,
  voprosPol,
  voprosProshlyyGod,
  voprosSkidka,
  voprosSootvetstvie,
  voprosSteny,
  type Vopros,
} from '@/lib/oge/pechi/zadachi';
import { ARKA_DOP, ARKA_FIPI, NABOR_FIPI } from './nabory';

const N = NABOR_FIPI;

export interface PunktRazbora {
  /** Какое задание ОГЭ (1–5) этот вопрос. */
  zadanie: 1 | 2 | 3 | 4 | 5;
  vopros: Vopros;
  otvetZadachnika: string;
  /** «Дополнительное задание» задачника — не из банка ФИПИ. */
  dop?: boolean;
}

export const RAZBOR: readonly PunktRazbora[] = [
  { zadanie: 1, vopros: voprosSootvetstvie(N, 'massy', [1, 3, 2]), otvetZadachnika: '132' },
  { zadanie: 1, vopros: voprosSootvetstvie(N, 'stoimosti', [3, 1, 2]), otvetZadachnika: '312' },
  { zadanie: 1, vopros: voprosSootvetstvie(N, 'obemMax', [2, 1, 3]), otvetZadachnika: '213' },
  { zadanie: 2, vopros: voprosObem(N), otvetZadachnika: '15,84' },
  { zadanie: 2, vopros: voprosPol(N, 'pol'), otvetZadachnika: '7,2' },
  { zadanie: 2, vopros: voprosSteny(N), otvetZadachnika: '23,38' },
  { zadanie: 3, vopros: voprosDeshevle(N), otvetZadachnika: '500' },
  { zadanie: 3, vopros: voprosDrovaDostavka(N, 1700), otvetZadachnika: '23700' },
  { zadanie: 3, vopros: voprosElektroDostavka(N, 900), otvetZadachnika: '23400' },
  { zadanie: 4, vopros: voprosSkidka(N, 1, 15), otvetZadachnika: '16575' },
  { zadanie: 4, vopros: voprosProshlyyGod(N, [20, 35, 25], 3), otvetZadachnika: '22800' },
  {
    zadanie: 4,
    vopros: voprosDostavkaSkidka(N, 2, {
      dostavka: 1100,
      porog: 20000,
      naTovar: 10,
      naDostavku: 30,
    }),
    otvetZadachnika: '20570',
  },
  { zadanie: 5, vopros: voprosArka(ARKA_FIPI), otvetZadachnika: '68' },
  { zadanie: 5, vopros: voprosArka(ARKA_DOP), otvetZadachnika: '43,3', dop: true },
];
