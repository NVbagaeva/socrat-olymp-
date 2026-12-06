'use client';

import { useEffect } from 'react';
import { usePolnyyDostup } from '@/lib/tarify/dostup';
import '@/lib/sheet/vodyanoy.css';

/**
 * Без тарифа — знак на листе. Пока доступ проверяется, знак стоит:
 * чистый лист появляется, как только подтвердится подписка.
 */
export function ZnakNaListe() {
  const polnyy = usePolnyyDostup();
  useEffect(() => {
    const html = document.documentElement;
    if (polnyy) delete html.dataset.vodyanoy;
    else html.dataset.vodyanoy = '1';
    return () => {
      delete html.dataset.vodyanoy;
    };
  }, [polnyy]);
  return null;
}
