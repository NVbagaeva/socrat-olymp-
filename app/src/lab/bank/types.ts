import type { Level, SourceId } from '@/lib/generator/obshchiy/types';

/**
 * Банк задач на доске. Источник тот же, что у генератора листов:
 * данные с /lab/bank/<id>.json (src/app/lab/bank/), конфиг и движок
 * номера — lab/bank/istochniki.ts.
 */

export type UrovenBanka = 'profil' | 'baza';

/** Номер в окне выбора (плитка). */
export interface NomerBanka {
  /** p<номер хранения> или b-<slug базы>: имя файла данных. */
  id: string;
  uroven: UrovenBanka;
  /** Номер задания ЕГЭ для подписи. */
  nomer: string;
  nazvanie: string;
  /** Область доступа генератора (KitScope): '1'…'21', 'baza-…'. */
  scope: string;
  /** Генератора у номера пока нет: плитка приглушена, «появится позже». */
  pozzhe?: true;
}

/**
 * Ссылка на задачу — всё, что лежит на доске. По ней каждый участник
 * сам собирает ту же задачу тем же движком: числа совпадают, а ответа
 * и решения в данных доски нет, пока учитель их не открыл.
 */
export interface SsylkaZadachi {
  /** NomerBanka.id */
  n: string;
  /** Подтип / прототип (GenSubtype.id). */
  t: string;
  /** Источник генератора. */
  s: SourceId;
  /** Сложность (пусто — все уровни подтипа). */
  l: Level[];
  /** Фильтр генератора, если у номера он есть. */
  f?: string;
  /** Код листа (seed генератора). */
  seed: string;
  /** Номер задачи в списке (позиция k) — разные задачи одного листа. */
  k: number;
  /** Сколько раз заменяли — «такая же с другими числами». */
  z: number;
}

/** Собранная задача — для показа; на доске не хранится. */
export interface SobrannayaZadacha {
  questionHtml: string;
  answerHtml: string;
  solutionHtml: string;
  figureSvg: string | null;
  figureZhivoy: string | null;
  /** Шаги решения (решение по шагам). */
  shagi: string[];
  /** Собственная подсказка раздела; пусто — кнопки «Подсказка» нет. Кусок решения подсказкой не бывает. */
  podskazka: string;
  /** Текст условия без разметки — для поиска. */
  tekst: string;
}
