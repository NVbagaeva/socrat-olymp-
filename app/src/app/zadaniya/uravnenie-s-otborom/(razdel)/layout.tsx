import type { Metadata } from 'next';
import { ogRazdela } from '@/lib/og';
import { Shell14 } from '@/components/zadanie14/Shell14';
import 'katex/dist/katex.min.css';
import '../../zadaniya.css';
import '../../[task]/section.css';
/* Оболочка теории с содержанием рядом (vteor, vtab, topic-*) — общие
   слои, как у №11 и №16. */
import '../../grafiki-funkciy/[type]/topic.css';
import '../../veroyatnost.css';
import '../krug14.css';
import '../zadanie14.css';

/* Превью ссылки на вкладки раздела (lib/og.ts). */
export const metadata: Metadata = { openGraph: ogRazdela('uravnenie-s-otborom') };

/**
 * Оболочка задания №14: крошки, заголовок и лента вкладок. Группа
 * маршрутов (razdel) — все вкладки раздела.
 */
export default function Zadanie14Layout({ children }: { children: React.ReactNode }) {
  return <Shell14>{children}</Shell14>;
}
