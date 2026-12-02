/**
 * Сезон для наряда попугайчика (components/landing/Popugaj.tsx).
 * Сайт статический, поэтому сезон считает браузер посетителя по своей
 * дате — скрипт в <head> до первой отрисовки ставит <html data-sezon>:
 * zima (дек–фев), vesna (мар–май), leto (июн–авг), osen (сен–ноя).
 * Без скрипта наряда нет — просто хохолок.
 */
export const SEZON_SCRIPT = `(function(){try{var m=new Date().getMonth();document.documentElement.setAttribute('data-sezon',m<2||m===11?'zima':m<5?'vesna':m<8?'leto':'osen')}catch(e){}})();`;
