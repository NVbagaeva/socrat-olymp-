/**
 * Яндекс Метрика: счётчик «Budetege». Загружается только с согласия
 * посетителя (components/YandexMetrika.tsx). Опции — как в коде
 * счётчика из кабинета Метрики; Вебвизор и карта кликов включены там же
 * («Опции» счётчика). Выключить Вебвизор — webvisor: false здесь и
 * галочка в настройках счётчика. Домены Метрики разрешены в CSP
 * (public/.htaccess).
 */
export const METRIKA_ID = 114758978;

export const METRIKA_OPTIONS = {
  webvisor: true,
  clickmap: true,
  accurateTrackBounce: true,
  trackLinks: true,
  /* Электронная коммерция: покупки из window.dataLayer (lib/metrika/celi.ts → pokupka). */
  ecommerce: 'dataLayer',
} as const;
