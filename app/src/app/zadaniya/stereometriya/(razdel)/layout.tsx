import type { Metadata } from 'next';
import { ogRazdela } from '@/lib/og';
import { ShellStereo } from '@/components/stereo/ShellStereo';
import 'katex/dist/katex.min.css';
import '../../zadaniya.css';
import '../../[task]/section.css';
/* Оболочка теории с содержанием рядом (vteor, vtab, topic-*) — общие
   слои, как у №11 и №16. */
import '../../grafiki-funkciy/[type]/topic.css';
import '../../veroyatnost.css';
import '@/lib/solid/solid.css';
import '../trenazher3.css';

/* Превью ссылки на вкладки раздела (lib/og.ts). */
export const metadata: Metadata = { openGraph: ogRazdela('stereometriya') };

/**
 * Оболочка задания №3: крошки, заголовок, лента вкладок с плашкой
 * «Задание №… ▾». Шаблон один на №3 и №15 (components/stereo).
 */
export default function Zadanie3Layout({ children }: { children: React.ReactNode }) {
  return <ShellStereo no="3">{children}</ShellStereo>;
}
