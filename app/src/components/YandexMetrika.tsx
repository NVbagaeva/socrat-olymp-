'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { hasAnalyticsConsent, subscribeCookieChoice } from '@/lib/legal/cookies';

/**
 * Яндекс Метрика — только с согласия посетителя (кнопка «Разрешить
 * аналитику» в баннере cookie, lib/legal/cookies.ts). Здесь только
 * сторож согласия: код счётчика (lib/metrika/zagruzka.ts) — отдельный
 * кусок, без согласия он не загружается вовсе и в первую загрузку
 * страниц не входит (бюджет — scripts/check-first-load.mjs). Тег
 * подгружается после загрузки страницы, в свободное время браузера;
 * просмотр отправляется на каждый адрес, в том числе после переходов
 * без перезагрузки.
 */
export function YandexMetrika() {
  const soglasie = useSyncExternalStore(subscribeCookieChoice, hasAnalyticsConsent, () => false);
  const pathname = usePathname();

  useEffect(() => {
    if (!soglasie) return undefined;
    let idle = 0;
    const go = () => {
      idle = window.setTimeout(
        () => void import('@/lib/metrika/zagruzka').then((m) => m.prosmotr()),
        1000,
      );
    };
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
    return () => {
      window.removeEventListener('load', go);
      window.clearTimeout(idle);
    };
  }, [soglasie, pathname]);

  return null;
}
