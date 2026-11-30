/**
 * Адрес страницы тарифов — отдельным модулем: шапка сайта и меню
 * приложения (content/site.ts, content/appNav.ts) есть на каждой
 * странице, и импорт из config.ts тянул бы в первую загрузку весь
 * конфиг тарифов ради одной строки.
 */
export const TARIFY_HREF = '/tarify/';

/** Страницы оплаты (docs/tarify-oplata.md). Успех и ошибку указывают в настройках магазина Robokassa. */
export const OPLATA_HREF = {
  oplata: '/oplata/',
  uspeh: '/oplata/uspeh/',
  oshibka: '/oplata/oshibka/',
} as const;
