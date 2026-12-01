import type { Metadata } from 'next';
import { Zaglushka19 } from '@/components/zadanie19/Zaglushka19';
import { ZADANIE19, zadanie19Title } from '@/content/zadanie19';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';

const VKLADKA = ZADANIE19.tabs.find((tab) => tab.id === 'generator')?.label ?? '';

export const metadata: Metadata = metaRazdela(zadanie19Title(VKLADKA));

/** Генератор №19 появится, когда банк наполнится всеми методами. */
export default function Generator19Tab() {
  return <Zaglushka19 vkladka={VKLADKA} base={`${razdelBase(ZADANIE19.slug)}`} />;
}
