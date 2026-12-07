import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SheetPage20 } from '@/components/zadanie20/SheetPage20';
import { generatorPage } from '@/content/generator';
import { zadanie20Title } from '@/content/zadanie20';
import 'katex/dist/katex.min.css';
import '@/lib/sheet/theme.css';
import '@/lib/sheet/sheet.css';
import '../pechat20.css';

export const metadata: Metadata = {
  title: `${generatorPage.teacher} · ${zadanie20Title('Генератор')}`,
  robots: { index: false },
};

/** Лист учителя: те же задачи с полным оформлением и ответами. Параметры — в адресе. */
export default function Pechat20Page() {
  return (
    <Suspense fallback={null}>
      <SheetPage20 vid="uchitel" />
    </Suspense>
  );
}
