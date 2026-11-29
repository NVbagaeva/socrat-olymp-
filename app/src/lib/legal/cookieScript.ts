import { cookieNotice } from '@/content/legal/cookies';
import { COOKIE_NOTICE_KEY } from './cookies';

/**
 * Баннер о cookie рисуется прямо в HTML страницы (components/CookieNotice.tsx),
 * а не после загрузки скриптов. Раньше он появлялся только после
 * гидрации и на телефоне становился самым крупным текстом первого
 * экрана — метрика LCP ждала весь JS страницы (на слабой сети 4–5 с).
 *
 * Тем, кто уже ответил на баннер, этот скрипт в <head> до первой
 * отрисовки ставит <html data-cookie="ok">, и CSS прячет баннер
 * (styles/site.css) — он не мелькает. Логика ответа — та же, что у
 * needsCookieNotice (lib/legal/cookies.ts): «seen», а при включённой
 * аналитике — ещё и ответ про неё. Ошибка чтения хранилища — баннер
 * виден, как и раньше.
 */
export const COOKIE_NOTICE_SCRIPT = `(function(){try{var c=JSON.parse(localStorage.getItem(${JSON.stringify(
  COOKIE_NOTICE_KEY,
)})||'null');if(c&&c.seen${
  cookieNotice.analytics.enabled ? "&&typeof c.analytics==='boolean'" : ''
})document.documentElement.setAttribute('data-cookie','ok')}catch(e){}})();`;
