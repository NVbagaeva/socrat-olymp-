/**
 * Лид-магнит: авторский вариант профильного ЕГЭ в PDF (docs/lid-magnit.md).
 * Форма — components/lid/LidForma.tsx, база — миграция …_lidy.sql,
 * письмо — infra/lite/notifier (pismoLid), файл собирает
 * scripts/build-lid-pdf.mjs.
 */

/** Код партии «Собрать вариант», из которой собран PDF. */
export const LID_KOD = 'PR7T-407ZZ-R5';

/** Файл на сайте. Тот же путь — LID_PDF в infra/lite/notifier/pisma.mjs. */
export const LID_PDF = '/files/variant-ege-bagaeva.pdf';

/** Telegram-канал, где ещё два варианта. */
export const LID_TELEGRAM = 'https://t.me/budet_na_ege_math';

/** Якорь формы на /dlya-uchitelya/: туда ведёт страница «Ссылка устарела». */
export const LID_YAKOR = 'variant-pdf';
