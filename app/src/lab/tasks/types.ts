import type { Board, Item } from '../core/types';

/**
 * Интерактивное задание. Проверка декларативная — задание собирается
 * без программирования: JSON с типом проверки и её параметрами.
 */
export type Check =
  | { kind: 'all'; of: Check[] }
  | { kind: 'any'; of: Check[] }
  /** Ответ в поле: число (с допуском) или множество «(-∞;-2]∪(1;3)». */
  | { kind: 'answer'; number?: number; tolerance?: number; intervals?: string; text?: string[] }
  /** На доске есть тело, сечение которого — n-угольник (и/или тип «пятиугольник»). */
  | { kind: 'section'; sides?: number; type?: string }
  /** Весы решены: x = value. */
  | { kind: 'balance'; x: number }
  /** На числовой прямой отмечен ответ. */
  | { kind: 'numberLine'; answer: string }
  /** Построен серединный перпендикуляр к отрезку с id (прямая линией или пером по линейке). */
  | { kind: 'perpBisector'; segment: string }
  /** Объектов данного типа не меньше min (например, проведено ≥ 2 дуг). */
  | { kind: 'count'; type: string; min: number; message?: string }
  /** Свойство объекта: props[key] ≥ min (например, симуляция ≥ 1000 испытаний). */
  | { kind: 'prop'; type: string; key: string; min?: number; equals?: unknown; message?: string };

export interface Task {
  id: string;
  title: string;
  topic: string;
  /** Номер задания ЕГЭ, к которому относится. */
  ege?: string;
  statement: string;
  /** Подсказка к полю ответа (если ответ вводится). */
  answerLabel?: string;
  board: Pick<Board, 'title' | 'settings'> & { items: (Partial<Item> & { type: string })[]; viewport?: Board['viewport'] };
  check: Check;
  hints: string[];
  solution: string;
}

export interface CheckResult {
  ok: boolean;
  /** Что не так — по-человечески. */
  message: string;
}
