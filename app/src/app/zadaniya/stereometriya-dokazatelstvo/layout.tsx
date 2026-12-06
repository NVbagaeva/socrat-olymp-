import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ogRazdela } from '@/lib/og';

/* Превью ссылки на любую страницу раздела — вкладки, печать, витрину,
   шпаргалки, подготовку (lib/og.ts). Страницы раздела своего openGraph
   не задают и наследуют этот; заголовок мессенджер берёт из <title>. */
export const metadata: Metadata = { openGraph: ogRazdela('stereometriya-dokazatelstvo') };

export default function RazdelOgLayout({ children }: { children: ReactNode }) {
  return children;
}
