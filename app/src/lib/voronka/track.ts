/**
 * События воронки — лёгкая заглушка для всех страниц
 * (docs/voronka-analitika.md). Сама отправка, cookie посетителя и метки
 * UTM — в lib/voronka/otpravka.ts: тот кусок подгружается при первом
 * событии и в первую загрузку страниц не входит
 * (scripts/check-first-load.mjs). События до его загрузки ждут в
 * очереди и уходят по порядку.
 */

import type * as OtpravkaModul from './otpravka';

export type Sobytie =
  | 'page_view'
  | 'pricing_view'
  | 'lead_magnet_open'
  | 'lead_telegram'
  | 'signup_start'
  | 'login'
  | 'generator_open'
  | 'generation_trial_used'
  | 'generation_done'
  | 'task_solved'
  | 'paywall_shown'
  | 'payment_fail'
  | 'school_form_open'
  | 'referral_visit'
  | 'referral_link_copy';

export type Svoystva = Record<string, string | number | boolean>;

type Otpravka = typeof OtpravkaModul;

let modul: Promise<Otpravka> | null = null;

/** Записать событие. Ошибки глотаются: аналитика не должна ломать сайт. */
export function track(sobytie: Sobytie, svoystva: Svoystva = {}): void {
  if (typeof window === 'undefined') return;
  modul ??= import('./otpravka');
  modul.then((m) => m.track(sobytie, svoystva)).catch(() => {});
}

const odinRaz = new Set<string>();

/** То же, но не чаще раза на загрузку страницы для одного ключа. */
export function trackOdinRaz(klyuch: string, sobytie: Sobytie, svoystva: Svoystva = {}): void {
  if (odinRaz.has(klyuch)) return;
  odinRaz.add(klyuch);
  track(sobytie, svoystva);
}
