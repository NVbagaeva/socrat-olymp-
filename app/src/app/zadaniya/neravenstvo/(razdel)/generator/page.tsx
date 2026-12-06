import type { Metadata } from 'next';
import { Generator16 } from '@/components/zadanie16/Generator16';
import { ZADANIE16, zadanie16Title } from '@/content/zadanie16';
import { dannyeGeneratorov } from '@/lib/dannyeGeneratorov';
import { metaRazdela } from '@/lib/seoOpisanie';

const VKLADKA = ZADANIE16.tabs.find((tab) => tab.id === 'generator')?.label ?? '';

export const metadata: Metadata = metaRazdela(zadanie16Title(VKLADKA));

/** Вкладка «Генератор» №16: листы ученика и учителя из одного набора, код комплекта в адресе. */
export default function Generator16Tab() {
  return <Generator16 {...dannyeGeneratorov.p16()} />;
}
