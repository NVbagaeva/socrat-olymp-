import type { Metadata } from 'next';
import { ogRazdela } from '@/lib/og';
import { Shell11 } from '@/components/tasks/zadanie11/Shell11';
import 'katex/dist/katex.min.css';
import '../../zadaniya.css';
import '../../[task]/section.css';
/* Оболочка теории с содержанием рядом (vteor, vtab, topic-*) — слои
   заданий №4 и №12, как у №2: подключаются без правок. */
import '../../grafiki-funkciy/[type]/topic.css';
import '../../grafiki-funkciy/[type]/prep.css';
import '../../veroyatnost.css';
import '../zadanie11.css';
import '../../komplekt.css';
import '../procenty.css';
/* «Стеклянная сцена» №11: своё поверх общих компонентов (karta, trening, opornye). */
import '@/components/tasks/zadanie11/z11-steklo.css';

/* Превью ссылки на вкладки раздела (lib/og.ts). */
export const metadata: Metadata = { openGraph: ogRazdela('tekstovye-zadachi') };

/**
 * Оболочка задания №11: крошки, заголовок, кольцо прогресса и лента
 * вкладок. Группа маршрутов (razdel) — все вкладки раздела.
 */
export default function Zadanie11Layout({ children }: { children: React.ReactNode }) {
  return <Shell11>{children}</Shell11>;
}
