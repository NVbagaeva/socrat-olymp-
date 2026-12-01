import type { Metadata } from 'next';
import { Generator2 } from '@/components/tasks/vektory/Generator2';
import { VEKTORY, vektoryTitle } from '@/content/vektory';
import { razdelBase } from '@/lib/paths';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(vektoryTitle('Генератор'));

/** Вкладка «Генератор» задания №2: общий генератор листов. */
export default function Generator2Page() {
  return (
    <>
      <VariantFromSection />
      <Generator2 base={`${razdelBase(VEKTORY.slug)}`} />
    </>
  );
}
