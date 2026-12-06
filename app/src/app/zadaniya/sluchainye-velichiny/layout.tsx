import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { StrazhRazdela, metadataRazdela } from '@/components/tasks/skrytye/StrazhRazdela';
import { ogRazdela } from '@/lib/og';

/* Все страницы раздела — вкладки, печать, шпаргалка — под одной
   обёрткой: когда раздела нет в структуре экзамена
   (content/struktura.js), посетителям он закрыт. */
export const metadata: Metadata = {
  ...metadataRazdela('sluchainye-velichiny'),
  /* Превью ссылки на любую страницу раздела (lib/og.ts). */
  openGraph: ogRazdela('sluchainye-velichiny'),
};

export default function Razdel6Layout({ children }: { children: ReactNode }) {
  return <StrazhRazdela kod="sluchainye-velichiny">{children}</StrazhRazdela>;
}
