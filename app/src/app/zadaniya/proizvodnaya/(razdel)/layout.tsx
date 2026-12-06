import type { Metadata } from 'next';
import { ogRazdela } from '@/lib/og';
import { ProizvodnayaShell } from '@/components/tasks/proizvodnaya/ProizvodnayaShell';
import 'katex/dist/katex.min.css';
import '../../zadaniya.css';
import '../../[task]/section.css';
/* Лента вкладок, конфигуратор, экраны тренажёра и подготовки, карточки
   теории — стили тех же маршрутов, что у заданий №2, №4, №8 и №12:
   подключаются без правок. */
import '../../grafiki-funkciy/[type]/topic.css';
import '../../grafiki-funkciy/[type]/configurator.css';
import '../../komplekt.css';
import '../../grafiki-funkciy/[type]/trainer.css';
import '../../grafiki-funkciy/[type]/prep.css';
import '../../veroyatnost.css';
import '../zadanie9.css';
import '../site9.css';
import '@/components/tasks/proizvodnaya/steklo9.css';

/* Превью ссылки на вкладки раздела (lib/og.ts). */
export const metadata: Metadata = { openGraph: ogRazdela('proizvodnaya') };

/**
 * Оболочка задания №9: крошки, заголовок и лента вкладок. Группа
 * маршрутов (razdel) — все вкладки раздела.
 */
export default function Proizvodnaya9Layout({ children }: { children: React.ReactNode }) {
  return <ProizvodnayaShell>{children}</ProizvodnayaShell>;
}
