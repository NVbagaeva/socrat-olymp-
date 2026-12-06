/**
 * Номер раздела в хранении (task_no в базе) → номер задания ЕГЭ, как на
 * сайте (app/src/lib/zhurnal/vid.ts, nomerEgeRazdela). Здесь — только
 * отличающиеся; совпадение с сайтом проверяет
 * app/scripts/check-uvedomleniya.mjs.
 */
export const NOMER_EGE = { 7: 6, 8: 7, 9: 8, 10: 9, 11: 10, 12: 11, 13: 16, 14: 13, 15: 14, 16: 15, 17: 16, 18: 17, 19: 18, 20: 19, 21: 12 };

export const nomerEge = (n) => NOMER_EGE[n] ?? n;
