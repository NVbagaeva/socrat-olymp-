'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';

/**
 * Водяной знак бесплатных листов (lib/tarify/config.ts, VODYANOY).
 *
 * Стоит в корневом макете, но работает только на печатных страницах
 * (сегмент «pechat» в адресе): там подгружается проверка доступа, и без
 * тарифа на <html> ставится data-vodyanoy="1" — знак рисует
 * lib/sheet/vodyanoy.css на каждой странице листа. Кабинет (ДЗ и
 * прогресс учителя) и служебные страницы знака не получают.
 */
const ZnakNaListe = dynamic(() => import('./ZnakNaListe').then((m) => m.ZnakNaListe), {
  ssr: false,
});

export function pechatnayaStranica(path: string): boolean {
  const chasti = path.split('/').filter(Boolean);
  if (!chasti.includes('pechat')) return false;
  return !['kabinet', 'styleguide', 'dev'].includes(chasti[0] ?? '');
}

export function VodyanoyZnak() {
  const path = usePathname() ?? '';
  return pechatnayaStranica(path) ? <ZnakNaListe /> : null;
}
