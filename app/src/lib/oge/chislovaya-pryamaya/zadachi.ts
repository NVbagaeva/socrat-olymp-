/**
 * Задание 7 «Числа, координатная прямая»: реестр типов и вариант
 * тренажёра.
 *
 * Каждый тип — пара функций: sobrat (данные → задача с ответом и
 * разбором) и sluchaynye (случайность с зерном → данные). Примеры
 * задачника на странице собраны теми же sobrat по данным задачника
 * (content/oge/chislovaya-pryamaya/primery.ts), тренажёр — по случайным
 * данным: один код, одни ответы.
 */

import { sluchay, type Sluchay } from '@/lib/oge/chisla';
import * as B from './bukvy';
import * as P from './promezhutki';
import * as T from './tochki';
import { KATALOG } from './katalog';
import type { KodTipa, Zadacha } from './tipy';

/** Данные каждого типа. */
export interface DannyePoTipu {
  'chislo-a': B.DannyeChisloA;
  'dva-chisla': B.DannyeDvaChisla;
  moduli: B.DannyeModuli;
  raznosti: B.DannyeRaznosti;
  stepeni: B.DannyeStepeni;
  obratnye: B.DannyeObratnye;
  'sravnenie-drobey': B.DannyeSravnenieDrobey;
  svoystva: B.DannyeSvoystva;
  'tochka-drob': T.DannyeTochkaDrob;
  'tochka-koren': T.DannyeTochkaKoren;
  'chislo-tochki-drob': T.DannyeChisloTochkiDrob;
  'chislo-tochki-koren': T.DannyeChisloTochkiKoren;
  'poryadok-desyatichnyh': T.DannyePoryadokDesyatichnyh;
  'poryadok-drobey': T.DannyePoryadokDrobey;
  'tochka-smeshannye': T.DannyeTochkaSmeshannye;
  'shkala-drobey': T.DannyeShkalaDrobey;
  'mezhdu-celymi-drob': P.DannyeMezhduCelymiDrob;
  'mezhdu-celymi-koren': P.DannyeMezhduCelymiKoren;
  'promezhutok-drob': P.DannyePromezhutokDrob;
  'promezhutok-koren': P.DannyePromezhutokKoren;
  'mezhdu-drobyami': P.DannyeMezhduDrobyami;
  'otrezok-drob': P.DannyeOtrezokDrob;
  'otrezok-koren': P.DannyeOtrezokKoren;
  'celye-mezhdu-kornyami': P.DannyeCelyeMezhduKornyami;
}

interface Generator<K extends KodTipa> {
  sobrat: (d: DannyePoTipu[K]) => Zadacha;
  sluchaynye: (r: Sluchay) => DannyePoTipu[K];
}

export const GENERATORY: { [K in KodTipa]: Generator<K> } = {
  'chislo-a': { sobrat: B.sobratChisloA, sluchaynye: B.sluchaynoeChisloA },
  'dva-chisla': { sobrat: B.sobratDvaChisla, sluchaynye: B.sluchaynyeDvaChisla },
  moduli: { sobrat: B.sobratModuli, sluchaynye: B.sluchaynyeModuli },
  raznosti: { sobrat: B.sobratRaznosti, sluchaynye: B.sluchaynyeRaznosti },
  stepeni: { sobrat: B.sobratStepeni, sluchaynye: B.sluchaynyeStepeni },
  obratnye: { sobrat: B.sobratObratnye, sluchaynye: B.sluchaynyeObratnye },
  'sravnenie-drobey': { sobrat: B.sobratSravnenieDrobey, sluchaynye: B.sluchaynyeSravnenieDrobey },
  svoystva: { sobrat: B.sobratSvoystva, sluchaynye: B.sluchaynyeSvoystva },
  'tochka-drob': { sobrat: T.sobratTochkaDrob, sluchaynye: T.sluchaynyeTochkaDrob },
  'tochka-koren': { sobrat: T.sobratTochkaKoren, sluchaynye: T.sluchaynyeTochkaKoren },
  'chislo-tochki-drob': {
    sobrat: T.sobratChisloTochkiDrob,
    sluchaynye: T.sluchaynyeChisloTochkiDrob,
  },
  'chislo-tochki-koren': {
    sobrat: T.sobratChisloTochkiKoren,
    sluchaynye: T.sluchaynyeChisloTochkiKoren,
  },
  'poryadok-desyatichnyh': {
    sobrat: T.sobratPoryadokDesyatichnyh,
    sluchaynye: T.sluchaynyePoryadokDesyatichnyh,
  },
  'poryadok-drobey': { sobrat: T.sobratPoryadokDrobey, sluchaynye: T.sluchaynyePoryadokDrobey },
  'tochka-smeshannye': {
    sobrat: T.sobratTochkaSmeshannye,
    sluchaynye: T.sluchaynyeTochkaSmeshannye,
  },
  'shkala-drobey': { sobrat: T.sobratShkalaDrobey, sluchaynye: T.sluchaynyeShkalaDrobey },
  'mezhdu-celymi-drob': {
    sobrat: P.sobratMezhduCelymiDrob,
    sluchaynye: P.sluchaynyeMezhduCelymiDrob,
  },
  'mezhdu-celymi-koren': {
    sobrat: P.sobratMezhduCelymiKoren,
    sluchaynye: P.sluchaynyeMezhduCelymiKoren,
  },
  'promezhutok-drob': { sobrat: P.sobratPromezhutokDrob, sluchaynye: P.sluchaynyePromezhutokDrob },
  'promezhutok-koren': {
    sobrat: P.sobratPromezhutokKoren,
    sluchaynye: P.sluchaynyePromezhutokKoren,
  },
  'mezhdu-drobyami': { sobrat: P.sobratMezhduDrobyami, sluchaynye: P.sluchaynyeMezhduDrobyami },
  'otrezok-drob': { sobrat: P.sobratOtrezokDrob, sluchaynye: P.sluchaynyeOtrezokDrob },
  'otrezok-koren': { sobrat: P.sobratOtrezokKoren, sluchaynye: P.sluchaynyeOtrezokKoren },
  'celye-mezhdu-kornyami': {
    sobrat: P.sobratCelyeMezhduKornyami,
    sluchaynye: P.sluchaynyeCelyeMezhduKornyami,
  },
};

export const KODY: readonly KodTipa[] = KATALOG.map((t) => t.kod);

/** Задача по данным: тот же код, что у тренажёра. */
export function sobrat<K extends KodTipa>(kod: K, d: DannyePoTipu[K]): Zadacha {
  return GENERATORY[kod].sobrat(d);
}

/** Случайные данные типа. */
export function sluchaynye<K extends KodTipa>(kod: K, r: Sluchay): DannyePoTipu[K] {
  return GENERATORY[kod].sluchaynye(r);
}

/**
 * Задача тренажёра: тип выбран или случайный (kod не задан), зерно →
 * задача. Одно зерно — одна задача, на сервере и в браузере.
 */
export function zadachaTrenazhera(zerno: number, kod?: KodTipa): Zadacha {
  const r = sluchay(zerno);
  const k = kod ?? r.iz(KODY);
  return GENERATORY[k].sobrat(GENERATORY[k].sluchaynye(r) as never);
}
