'use client';

/**
 * Журнал попыток тренажёра №16 (lib/progressLog), как у №19.
 * Тип попытки (kind) — глава теории («g9» — девятая глава), задача — её
 * идентификатор в работе главы. Со входом журнал живёт в аккаунте
 * (lib/progressImport/registry.ts). Ответов здесь нет.
 */

import { createLogStore } from '@/lib/progressLog';

export const PROGRESS16_KEY = 'budetege:zadanie-16:log:v1';
export const log16 = createLogStore(PROGRESS16_KEY);

/** Тип попытки по номеру главы. */
export function kind16(glava: number): string {
  return `g${glava}`;
}
