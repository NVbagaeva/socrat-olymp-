/**
 * Цели Яндекс Метрики (JavaScript-события). Вызов ничего не загружает и
 * ничего не делает без согласия на аналитику: счётчик (window.ym)
 * появляется только после «Разрешить аналитику» (components/YandexMetrika.tsx).
 *
 * В Метрике каждая цель заводится руками: «Цели → Добавить цель →
 * JavaScript-событие», идентификатор — строка из CELI. Инструкция —
 * SEO-REPORT.md. Цель «переход на тарифы» кода не требует: в Метрике это
 * цель «Посещение страниц», адрес содержит /tarify/.
 */

import { METRIKA_ID } from '@/content/legal/metrika';

export const CELI = {
  /** Аккаунт создан (форма регистрации прошла). */
  registraciya: 'registraciya',
  /** Генератор собрал вариант («Сформировать» на /variant/). */
  generaciya: 'generaciya_varianta',
  /** Оплата подтверждена (/oplata/uspeh/). */
  oplata: 'oplata_uspeh',
} as const;

export type Cel = (typeof CELI)[keyof typeof CELI];

/** Отметить достижение цели. Без согласия и без счётчика — ничего. */
export function dostignuta(cel: Cel): void {
  if (typeof window === 'undefined') return;
  const ym = (window as { ym?: (...args: unknown[]) => void }).ym;
  if (typeof ym !== 'function') return;
  try {
    ym(METRIKA_ID, 'reachGoal', cel);
  } catch {
    /* Счётчик не должен ломать сайт. */
  }
}
