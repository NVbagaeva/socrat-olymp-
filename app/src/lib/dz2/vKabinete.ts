/**
 * Страница банка внутри мастера выдачи ДЗ: мастер показывает разделы
 * сайта во фрейме (components/dz2/VyborVKabinete.tsx), чтобы учитель
 * собирал домашку, не уходя из кабинета. Скрипт в <head> до первой
 * отрисовки ставит на <html> класс — стили прячут шапку, меню, подвал
 * и баннеры (styles/components.css, «Внутри кабинета»).
 */
export const V_KABINETE_KLASS = 'dz2-v-kabinete';

export const V_KABINETE_SCRIPT = `try{if(window.top!==window.self&&window.top.location.pathname.indexOf('/kabinet/dz2/vydat')===0)document.documentElement.classList.add('${V_KABINETE_KLASS}')}catch(e){}`;
