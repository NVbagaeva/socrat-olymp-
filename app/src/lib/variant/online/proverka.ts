/**
 * Проверка ответов онлайн-варианта — отдельно от экрана.
 *
 * Экран знает только интерфейс `Proverka`. На этапе 1 у него одна
 * реализация — в браузере (`localProverka`): верные ответы приходят из
 * собранного по коду варианта. На этапе 2 появится вторая — функции
 * базы через RPC (`check_answer`, `submit_work`): верные ответы не
 * покидают сервер до завершения работы, экран не меняется.
 *
 * Подсчёт баллов (`scoreWork`) — чистая функция: её зовут и экран
 * результатов, и страница «Проверить результат ученика», и статистика.
 */

import { BALLY } from '@/content/variantOnline/bally';
import { TESTOVYJ } from '@/content/variantOnline/shkala';
import { proverit, type Klyuch } from '@/lib/otvet/tipy';
import { vsyaChast1 } from '../struktura';
import { type EgeNo, type HintStep } from '../types';
import { normalizeAnswer, sameAnswer, type FormatProblem } from './normalize';

/** Что ответить ученику на один ответ. */
export type Verdict =
  | { kind: 'right' }
  /* Проверка на сервере присылает с первой ошибкой подсказки-вопросы: у
     задачи на экране их нет — до завершения ключ и подсказки в браузер
     не попадают. */
  | { kind: 'wrong'; hints?: HintStep[] }
  | { kind: 'format'; problem: FormatProblem };

/** Задание работы с верным ответом — только для локальной проверки. */
export interface KeyItem {
  egeNumber: EgeNo;
  /** Ответ в записи бланка: «−2,25». */
  answer: string;
  /** Ответ с типом (база): номера в любом порядке, любой из нескольких. */
  klyuch?: Klyuch;
}

/** Итог проверки работы целиком. */
export interface WorkCheck {
  right: boolean[];
  /** Верные ответы — открываются только после завершения. */
  answers: string[];
}

/** Что ещё уходит на сервер при завершении: время и подсказки по заданиям. */
export interface FinishExtra {
  seconds: readonly number[];
  /** Номера заданий (с 0), где открывали подсказку. */
  hinted: readonly number[];
}

export interface Proverka {
  /** Тренировка: проверить ответ на задание `index` сразу. */
  checkOne(index: number, input: string): Promise<Verdict>;
  /** Завершение работы: все ответы (первые попытки) → верно/неверно и ключ. */
  finish(answers: readonly string[], extra?: FinishExtra): Promise<WorkCheck>;
}

/** Один ответ против верного: формат, потом число. */
export function verdictOf(input: string, correct: string, klyuch?: Klyuch): Verdict {
  if (klyuch !== undefined && klyuch.tip !== 'chislo') {
    const p = proverit(input, klyuch, 'blank');
    if (p.kind === 'format') {
      return { kind: 'format', problem: input.trim() === '' ? 'empty' : 'other' };
    }
    return p.kind === 'right' ? { kind: 'right' } : { kind: 'wrong' };
  }
  const n = normalizeAnswer(input);
  if (!n.ok) return { kind: 'format', problem: n.problem };
  return sameAnswer(input, correct) ? { kind: 'right' } : { kind: 'wrong' };
}

/** Проверка в браузере (этап 1): ключ — из варианта, собранного по коду. */
export function localProverka(key: readonly KeyItem[]): Proverka {
  return {
    checkOne(index, input) {
      const item = key[index];
      return Promise.resolve(
        item === undefined ? { kind: 'wrong' } : verdictOf(input, item.answer, item.klyuch),
      );
    },
    finish(answers) {
      return Promise.resolve({
        right: key.map(
          (item, i) => verdictOf(answers[i] ?? '', item.answer, item.klyuch).kind === 'right',
        ),
        answers: key.map((item) => item.answer),
      });
    },
  };
}

/* ── Баллы ──────────────────────────────────────────────────────── */

export interface Score {
  primary: number;
  max: number;
  /** Процент от максимума, целый. */
  percent: number;
  /**
   * Тестовый балл по шкале (ориентировочно). null — в варианте не все
   * задания 1–13: тогда показываются первичный балл и процент.
   */
  test: number | null;
}

/**
 * Вся ли первая часть экзамена в варианте: задача каждого её раздела,
 * каждая по разу (по действующей структуре — lib/variant/struktura.ts).
 */
export function fullPartOne(numbers: readonly EgeNo[]): boolean {
  return vsyaChast1(numbers);
}

/** Первичный балл → тестовый по шкале; за краем шкалы — 100. */
export function testScore(primary: number): number {
  const row = TESTOVYJ[Math.max(0, Math.round(primary))];
  return row ?? 100;
}

/**
 * Баллы работы. baza — вариант базы: задание стоит 1 балл, тестовой
 * шкалы у базы нет (отметка — по первичному баллу).
 */
export function scoreWork(
  numbers: readonly EgeNo[],
  right: readonly boolean[],
  baza = false,
): Score {
  let primary = 0;
  let max = 0;
  numbers.forEach((n, i) => {
    const w = baza ? 1 : BALLY[n];
    max += w;
    if (right[i] === true) primary += w;
  });
  return {
    primary,
    max,
    percent: max === 0 ? 0 : Math.round((primary / max) * 100),
    test: !baza && fullPartOne(numbers) ? testScore(primary) : null,
  };
}
