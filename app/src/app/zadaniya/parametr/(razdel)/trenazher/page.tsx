import type { Metadata } from 'next';
import { Trenazher19 } from '@/components/zadanie19/Trenazher19';
import { ZADANIE19, zadanie19Title } from '@/content/zadanie19';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';

const VKLADKA = ZADANIE19.tabs.find((tab) => tab.id === 'trenazher')?.label ?? '';

export const metadata: Metadata = metaRazdela(zadanie19Title(VKLADKA));

/** Вкладка «Тренажёр» №19: тренировка на общей сессии: выбор метода, уровня и числа заданий. */
export default function Trenazher19Tab() {
  return <Trenazher19 vkladka={VKLADKA} base={`${razdelBase(ZADANIE19.slug)}`} />;
}
