import type { Metadata } from 'next';
import { Trenazher20 } from '@/components/zadanie20/Trenazher20';
import { zadanie20Title } from '@/content/zadanie20';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(zadanie20Title('Тренажёр'));

/** Вкладка «Тренажёр»: задачи а-б-в с проверкой по пунктам. */
export default function Trenazher20Tab() {
  return <Trenazher20 />;
}
