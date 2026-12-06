import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SheetPage16 } from '@/components/zadanie16/SheetPage16';
import { zadanie16Title } from '@/content/zadanie16';
import 'katex/dist/katex.min.css';
import '@/lib/sheet/theme.css';
import '@/lib/sheet/sheet.css';
import '../../zadanie16.css';
import '../pechat16.css';

export const metadata: Metadata = {
  title: zadanie16Title('Лист учителя'),
  robots: { index: false },
};

/** Лист учителя №16: параметры набора — в адресе, оболочки сайта нет. */
export default function Pechat16Page() {
  return (
    <Suspense fallback={null}>
      <SheetPage16 vid="uchitel" />
    </Suspense>
  );
}
