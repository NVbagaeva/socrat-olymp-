import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Nabor20 } from '@/components/zadanie20/Nabor20';
import { NABOR_20, zadanie20Title } from '@/content/zadanie20';
import '@/components/chast2/chast2.css';

export const metadata: Metadata = {
  title: zadanie20Title(NABOR_20.title),
  robots: { index: false },
};

/** Онлайн-решение набора из генератора: адрес набора — в строке запроса. */
export default function Nabor20Page() {
  return (
    <Suspense fallback={null}>
      <Nabor20 />
    </Suspense>
  );
}
