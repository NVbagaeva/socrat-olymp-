import { METRIKA_ID, METRIKA_OPTIONS } from '@/content/legal/metrika';

/*
 * Загрузка Яндекс Метрики и отправка просмотров. Отдельный кусок кода:
 * components/YandexMetrika.tsx подтягивает его только после согласия
 * посетителя, в первую загрузку страниц он не входит.
 */

type Ym = ((id: number, method: string, ...args: unknown[]) => void) & {
  a?: unknown[];
  l?: number;
};

declare global {
  interface Window {
    ym?: Ym;
  }
}

const TAG = `https://mc.yandex.ru/metrika/tag.js?id=${METRIKA_ID}`;
let proshlyy: string | null = null;

/** Заглушка ym и тег Метрики — как в коде счётчика, но без блокировки страницы. */
function zagruzit(): Ym {
  if (window.ym !== undefined) return window.ym;
  const ym: Ym = (...args: unknown[]) => {
    (ym.a ??= []).push(args);
  };
  ym.l = Date.now();
  window.ym = ym;
  const s = document.createElement('script');
  s.async = true;
  s.src = TAG;
  document.head.appendChild(s);
  /* defer: true — просмотры отправляем сами, и первый тоже: переходы
     внутри сайта идут без перезагрузки страницы (App Router). */
  ym(METRIKA_ID, 'init', { ...METRIKA_OPTIONS, defer: true });
  return ym;
}

/** Просмотр текущего адреса (повтор того же адреса не считается). */
export function prosmotr(): void {
  const ym = zagruzit();
  const url = window.location.href;
  if (proshlyy === url) return;
  ym(METRIKA_ID, 'hit', url, { referer: proshlyy ?? document.referrer, title: document.title });
  proshlyy = url;
}
