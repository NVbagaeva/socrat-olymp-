import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SheetPage20 } from '@/components/zadanie20/SheetPage20';
import { SHEET_20 } from '@/content/zadanie20';
import { zadanie20Title } from '@/content/zadanie20';
import 'katex/dist/katex.min.css';
import '@/lib/sheet/theme.css';
import '@/lib/sheet/sheet.css';
import '../pechat20.css';

export const metadata: Metadata = {
  title: `${SHEET_20.vse} · ${zadanie20Title('Генератор')}`,
  robots: { index: false },
};

/** Всё одним файлом: листы ученика, затем листы учителя. Параметры — в адресе. */
export default function Pechat20Page() {
  return (
    <Suspense fallback={null}>
      <SheetPage20 vid="vse" />
    </Suspense>
  );
}
