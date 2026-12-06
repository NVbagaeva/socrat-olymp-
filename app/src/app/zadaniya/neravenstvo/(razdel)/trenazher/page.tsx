import type { Metadata } from 'next';
import { Trenazher16 } from '@/components/zadanie16/Trenazher16';
import { ZADANIE16, zadanie16Title } from '@/content/zadanie16';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';

const VKLADKA = ZADANIE16.tabs.find((tab) => tab.id === 'trenazher')?.label ?? '';

export const metadata: Metadata = metaRazdela(zadanie16Title(VKLADKA));

/** Вкладка «Тренажёр» №16: тренировка на общей сессии — выбор главы и числа заданий. */
export default function Zadanie16Tab() {
  return <Trenazher16 vkladka={VKLADKA} base={`${razdelBase(ZADANIE16.slug)}`} />;
}
