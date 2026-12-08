/**
 * ОГЭ, задание 7 «Числа, координатная прямая»: модель задачи.
 *
 * Задача собирается из данных (Dannye каждого типа, zadachi.ts): условие
 * до рисунка, рисунок — координатная прямая, вопрос после рисунка,
 * варианты «1) … 2) …» и ключ. Почти везде ответ — номер верного
 * варианта (одна цифра, Klyuch tip 'cifry'); в задаче «сколько целых
 * чисел между…» и в задаче «какому числу соответствует точка» без
 * вариантов — число ('chislo').
 *
 * Формулы в строках — TeX между долларами: «$a-3<0$», «$\frac{37}{7}$».
 * Знаки «<» и «>» пишутся только внутри долларов: текст вне формул идёт
 * в HTML как есть (components/oge/Razbor.tsx → Tekst).
 */

import type { Klyuch } from '@/lib/otvet/tipy';

/** Подпись штриха: число («0», «0,1», «−1») или дробь (1/9). */
export type Podpis = { vid: 'chislo'; s: string } | { vid: 'drob'; p: number; q: number };

export interface Shtrikh {
  /** Положение на оси — для рисунка. */
  x: number;
  podpis?: Podpis;
}

/**
 * Точка на прямой. Буквы-числа (a, m, n) — курсивом, как переменные;
 * точки A, B, C, D — прямым шрифтом, как у ФИПИ. Подпись — над точкой
 * или под ней (под осью подписаны штрихи).
 */
export interface Tochka {
  x: number;
  imya: string;
  kursiv: boolean;
  gde: 'verh' | 'niz';
}

/** Координатная прямая рисунка: видимый отрезок оси, штрихи, точки. */
export interface Pryamaya {
  ot: number;
  do: number;
  shtrikhi: readonly Shtrikh[];
  tochki: readonly Tochka[];
  /** Подпись для чтения с экрана. */
  opisanie: string;
}

export interface Zadacha {
  tip: KodTipa;
  /** Условие до рисунка. */
  tekst: string;
  risunok?: Pryamaya;
  /** Вопрос после рисунка. */
  vopros?: string;
  /** Варианты ответа по порядку: «1) …», «2) …» — TeX в долларах. */
  varianty?: readonly string[];
  klyuch: Klyuch;
  /** Разбор по шагам, как в «примерах решений» задачника. */
  reshenie: readonly string[];
}

export type KodTipa =
  | 'chislo-a'
  | 'dva-chisla'
  | 'moduli'
  | 'raznosti'
  | 'stepeni'
  | 'obratnye'
  | 'sravnenie-drobey'
  | 'svoystva'
  | 'tochka-drob'
  | 'tochka-koren'
  | 'chislo-tochki-drob'
  | 'chislo-tochki-koren'
  | 'poryadok-desyatichnyh'
  | 'poryadok-drobey'
  | 'tochka-smeshannye'
  | 'shkala-drobey'
  | 'mezhdu-celymi-drob'
  | 'mezhdu-celymi-koren'
  | 'promezhutok-drob'
  | 'promezhutok-koren'
  | 'mezhdu-drobyami'
  | 'otrezok-drob'
  | 'otrezok-koren'
  | 'celye-mezhdu-kornyami';

export type KodGruppy = 'bukvy' | 'neravenstva' | 'tochki' | 'promezhutki';
