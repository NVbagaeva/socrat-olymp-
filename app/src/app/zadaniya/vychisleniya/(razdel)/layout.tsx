import type { Metadata } from 'next';
import { ogRazdela } from '@/lib/og';
import { VychisleniyaShell } from '@/components/tasks/vychisleniya/VychisleniyaShell';
import 'katex/dist/katex.min.css';
import '../../zadaniya.css';
import '../../[task]/section.css';
/* Лента с кнопкой «Для репетиторов», конфигуратор, экраны тренажёра и
   подготовки — стили тех же маршрутов, что у заданий №4 и №12:
   подключаются без правок. */
import '../../grafiki-funkciy/[type]/topic.css';
import '../../grafiki-funkciy/[type]/configurator.css';
import '../../komplekt.css';
import '../../grafiki-funkciy/[type]/trainer.css';
import '../../grafiki-funkciy/[type]/prep.css';
import '../zadanie8.css';

/* Превью ссылки на вкладки раздела (lib/og.ts). */
export const metadata: Metadata = { openGraph: ogRazdela('vychisleniya') };

/**
 * Оболочка задания №8: крошки, заголовок и лента вкладок.
 * Группа маршрутов (razdel) — все вкладки раздела.
 */
export default function Vychisleniya8Layout({ children }: { children: React.ReactNode }) {
  return <VychisleniyaShell>{children}</VychisleniyaShell>;
}
