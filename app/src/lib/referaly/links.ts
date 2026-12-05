/**
 * Адреса рекомендаций (docs/referaly.md). Ссылка из письма пригласившему
 * (infra/lite/notifier/pisma.mjs, REFERALY_ADRESA) повторяет kabinet —
 * сверку делает infra/lite/notifier/check.mjs.
 */
export const REFERALY_HREF = {
  /** Страница, куда ведёт личная ссылка: ?k=<код>. */
  druzyam: '/druzyam/',
  /** Кабинет: карточка «Пригласить друга». */
  kabinet: '/kabinet/',
} as const;

/** Личная ссылка целиком: https://budetege.ru/druzyam/?k=<код>. */
export function lichnayaSsylka(origin: string, kod: string): string {
  return `${origin.replace(/\/$/, '')}${REFERALY_HREF.druzyam}?k=${encodeURIComponent(kod)}`;
}
