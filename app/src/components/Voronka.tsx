'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { TARIFY_HREF } from '@/lib/tarify/href';
import { track } from '@/lib/voronka/track';

/**
 * Просмотры страниц для своей воронки (lib/voronka/track.ts): событие
 * page_view на каждый адрес, в том числе после переходов без
 * перезагрузки; на странице тарифов — ещё и pricing_view. Пишется всем
 * посетителям: данные остаются на своём сервере.
 */
export function Voronka() {
  const pathname = usePathname();
  useEffect(() => {
    track('page_view');
    if (pathname === TARIFY_HREF) track('pricing_view');
  }, [pathname]);
  return null;
}
