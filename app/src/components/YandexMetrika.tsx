'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { METRIKA_ID, METRIKA_OPTIONS } from '@/content/legal/metrika';
import { hasAnalyticsConsent, subscribeCookieChoice } from '@/lib/legal/cookies';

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

/** Заглушка ym и тег Метрики — как в коде счётчика, но по согласию и без блокировки. */
function zagruzit(): void {
  if (window.ym !== undefined) return;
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
}

/** После загрузки страницы и в свободное время — счётчик не мешает первой отрисовке. */
function potom(cb: () => void): () => void {
  let idle = 0;
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  const go = () => {
    idle =
      w.requestIdleCallback !== undefined
        ? w.requestIdleCallback(cb, { timeout: 3000 })
        : window.setTimeout(cb, 1500);
  };
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
  return () => {
    window.removeEventListener('load', go);
    if (idle !== 0) {
      if (w.cancelIdleCallback !== undefined) w.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    }
  };
}

/**
 * Яндекс Метрика — только с согласия посетителя (кнопка «Разрешить
 * аналитику» в баннере cookie, lib/legal/cookies.ts). Без согласия код
 * счётчика не загружается вовсе. Просмотр отправляется на каждый адрес,
 * в том числе после переходов без перезагрузки.
 */
export function YandexMetrika() {
  const soglasie = useSyncExternalStore(subscribeCookieChoice, hasAnalyticsConsent, () => false);
  const pathname = usePathname();
  const proshlyy = useRef<string | null>(null);

  useEffect(() => {
    if (!soglasie) return undefined;
    return potom(() => {
      zagruzit();
      const url = window.location.href;
      if (proshlyy.current === url) return;
      window.ym?.(METRIKA_ID, 'hit', url, {
        referer: proshlyy.current ?? document.referrer,
        title: document.title,
      });
      proshlyy.current = url;
    });
  }, [soglasie, pathname]);

  return null;
}
