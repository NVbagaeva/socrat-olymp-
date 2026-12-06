import type { Metadata } from 'next';
import { Teoriya20 } from '@/components/zadanie20/Teoriya20';
import { ZADANIE20, zadanie20Title } from '@/content/zadanie20';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';

const VKLADKA = ZADANIE20.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';

export const metadata: Metadata = metaRazdela(zadanie20Title(VKLADKA));

/** Вкладка «Теория»: первая глава, содержание рядом ведёт на остальные. */
export default function Teoriya20Tab() {
  return <Teoriya20 vkladka={VKLADKA} base={razdelBase(ZADANIE20.slug)} />;
}
