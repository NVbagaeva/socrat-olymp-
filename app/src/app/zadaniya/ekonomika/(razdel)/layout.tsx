import type { Metadata } from 'next';
import { ogRazdela } from '@/lib/og';
import { Shell13 } from '@/components/tasks/zadanie13/Shell13';
import 'katex/dist/katex.min.css';
import '../../zadaniya.css';
import '../../[task]/section.css';
/* Оболочка теории с содержанием рядом (vteor, vtab, topic-*) — общие
   слои, как у №2 и №11: подключаются без правок. */
import '../../grafiki-funkciy/[type]/topic.css';
import '../../grafiki-funkciy/[type]/trainer.css';
import '../../grafiki-funkciy/[type]/prep.css';
import '../../veroyatnost.css';
import '../zadanie13.css';
import '../reshenie13.css';
import '@/components/tasks/zadanie13/zadanie13-steklo.css';
import '../../komplekt.css';

/* Превью ссылки на вкладки раздела (lib/og.ts). */
export const metadata: Metadata = { openGraph: ogRazdela('ekonomika') };

/**
 * Оболочка задания №13: крошки, заголовок и лента вкладок. Группа
 * маршрутов (razdel) — все вкладки раздела.
 */
export default function Zadanie13Layout({ children }: { children: React.ReactNode }) {
  return <Shell13>{children}</Shell13>;
}
