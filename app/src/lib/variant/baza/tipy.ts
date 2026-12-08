/**
 * «Собрать вариант» базы: что сборщику нужно знать о банке базы.
 *
 * Индекс — названия, группы и прототипы 21 задания с числом задач в
 * каждом. Ключи задач банка детерминированы («P01-03», lib/baza/bank.ts),
 * поэтому список самих задач не нужен: задача n прототипа p — это
 * klyuchZadachi(p, n, zadach). Индекс собирается на сервере (indeks.ts)
 * и приходит в браузер JSON-ом (/baza/variant/dannye/indeks.json/).
 */

import type { GruppaBazy } from '@/lib/baza/types';

export interface GruppaIndeksa {
  id: string;
  nazvanie: string;
  znak: string;
  ton: GruppaBazy['ton'];
}

export interface PrototipIndeksa {
  id: string;
  gruppa: string;
  zadach: number;
}

export interface ZadanieIndeksa {
  /** Номер задания базы: 1…21. */
  no: number;
  /** Адрес раздела: «8». */
  slug: string;
  nazvanie: string;
  korotko: string;
  gruppy: GruppaIndeksa[];
  prototipy: PrototipIndeksa[];
}

export interface IndeksBazy {
  zadaniya: ZadanieIndeksa[];
}
