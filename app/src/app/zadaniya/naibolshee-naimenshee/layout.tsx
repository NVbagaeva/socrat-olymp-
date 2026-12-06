import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { StrazhRazdela, metadataRazdela } from '@/components/tasks/skrytye/StrazhRazdela';
import { ogRazdela } from '@/lib/og';

/* Все страницы раздела под одной обёрткой: пока раздела нет в
   действующей структуре экзамена (content/struktura.js), посетителям
   он закрыт, администратору — открыт с плашкой. */
export const metadata: Metadata = {
  ...metadataRazdela('naibolshee-naimenshee'),
  /* Превью ссылки на любую страницу раздела (lib/og.ts). */
  openGraph: ogRazdela('naibolshee-naimenshee'),
};

export default function Razdel21Layout({ children }: { children: ReactNode }) {
  return <StrazhRazdela kod="naibolshee-naimenshee">{children}</StrazhRazdela>;
}
