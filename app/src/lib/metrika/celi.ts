/**
 * Цели Яндекс Метрики (JavaScript-события). Вызов ничего не загружает и
 * ничего не делает без согласия на аналитику: счётчик (window.ym)
 * появляется только после «Хорошо» в баннере cookie (components/YandexMetrika.tsx).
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
  /** Счёт создан, человек уходит в Робокассу (/oplata/). */
  nachaloOplaty: 'nachalo_oplaty',
  /** Оплата подтверждена (/oplata/uspeh/). */
  oplata: 'oplata_uspeh',
} as const;

export type Cel = (typeof CELI)[keyof typeof CELI];

/*
 * Кроме целей выше, в Метрику уходят события воронки под своими
 * именами (lib/voronka/track.ts): pricing_view, signup_start, login,
 * generator_open, generation_trial_used, generation_done, task_solved,
 * paywall_shown, payment_fail.
 * Список целей для кабинета Метрики — docs/voronka-analitika.md.
 */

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

const KUPLENO_KEY = 'budetege:metrika:pokupki';

/**
 * Электронная коммерция Метрики: покупка на странице «Оплата прошла».
 * Один платёж — одна покупка (номер запоминается в браузере: страницу
 * можно обновить). Без согласия на аналитику ничего не уходит: записи
 * в dataLayer Метрика читает только после загрузки счётчика, а он
 * загружается по согласию.
 */
export function pokupka(inv: number, p: { tarif: string; srok: string; summa: number }): void {
  if (typeof window === 'undefined') return;
  const ym = (window as { ym?: unknown }).ym;
  if (typeof ym !== 'function') return;
  try {
    const byli = JSON.parse(window.localStorage.getItem(KUPLENO_KEY) ?? '[]') as number[];
    if (byli.includes(inv)) return;
    window.localStorage.setItem(KUPLENO_KEY, JSON.stringify([...byli, inv].slice(-20)));
  } catch {
    /* Хранилище закрыто — покупка уйдёт без защиты от повтора. */
  }
  const w = window as { dataLayer?: unknown[] };
  (w.dataLayer ??= []).push({
    ecommerce: {
      currencyCode: 'RUB',
      purchase: {
        actionField: { id: String(inv), revenue: p.summa },
        products: [
          {
            id: `${p.tarif}-${p.srok}`,
            name: `Доступ: ${p.tarif}, ${p.srok}`,
            price: p.summa,
            quantity: 1,
          },
        ],
      },
    },
  });
}
