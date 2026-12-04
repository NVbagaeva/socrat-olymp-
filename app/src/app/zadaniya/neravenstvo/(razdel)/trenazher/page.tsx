import type { Metadata } from 'next';
import { Praktika16 } from '@/components/zadanie16/Teoriya16';
import { ZADANIE16, zadanie16Title } from '@/content/zadanie16';
import { metaRazdela } from '@/lib/seoOpisanie';

const VKLADKA = ZADANIE16.tabs.find((tab) => tab.id === 'trenazher')?.label ?? '';

export const metadata: Metadata = metaRazdela(zadanie16Title(VKLADKA));

/** Практика из общих данных курса неравенств. */
export default function Zadanie16Tab() {
  return <Praktika16 vkladka={VKLADKA} vid="raboty" />;
}
