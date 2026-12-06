/**
 * Тренажёр №16 на общей сессии (docs/trenazher-sessiya.md), как у №19:
 * в записи сессии — только id заданий банка. Задание, которого больше
 * нет в банке (сайт обновился), делает запись негодной — тренировка
 * сбрасывается.
 */

import {
  asBool,
  asNumber,
  asOneOf,
  asString,
  isRecord,
  normalizeBase,
} from '@/lib/trainerSession/restore';
import type { BaseUi } from '@/lib/trainerSession/types';

export interface Payload16 {
  ids: string[];
}

export function isPayload16(value: unknown, known: ReadonlySet<string>): value is Payload16 {
  return (
    isRecord(value) &&
    Array.isArray(value['ids']) &&
    value['ids'].length > 0 &&
    value['ids'].every((id) => typeof id === 'string' && known.has(id))
  );
}

const CHECKED = ['right', 'wrong'] as const;

/** Состояние экрана: общая часть и то, что ученик успел сделать в задании. */
export interface Ui16 extends BaseUi {
  value: string;
  checked: 'right' | 'wrong' | null;
  /** Подсказка открыта: зачёт не снимает. */
  hintOpen: boolean;
  /** Ответ показан: до верного ответа задача не засчитывается. */
  answerOpen: boolean;
  failed: boolean;
  misses: number;
}

export function readUi16(raw: BaseUi, poolSize: number): Ui16 {
  const base = normalizeBase(raw, poolSize);
  const r = raw as unknown as Record<string, unknown>;
  return {
    ...base,
    value: asString(r['value']),
    checked: asOneOf(r['checked'], CHECKED),
    hintOpen: asBool(r['hintOpen']),
    answerOpen: asBool(r['answerOpen']),
    failed: asBool(r['failed']),
    misses: asNumber(r['misses']),
  };
}
