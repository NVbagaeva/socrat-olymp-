import type { Metadata } from 'next';
import { Generator21 } from '@/components/tasks/zadanie21/Generator21';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { zadanie21Title } from '@/content/zadanie21';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(zadanie21Title('Генератор'));

/** Вкладка «Генератор»: общий генератор листов. */
export default function Generator21Page() {
  return (
    <>
      <VariantFromSection />
      <Generator21 base={`${razdelBase(21)}`} />
    </>
  );
}
