import type { Metadata } from 'next';
import { Generator2 } from '@/components/tasks/vektory/Generator2';
import { vektoryTitle } from '@/content/vektory';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/generator/dannyeGeneratorov';

export const metadata: Metadata = metaRazdela(vektoryTitle('Генератор'));

/** Вкладка «Генератор» задания №2: общий генератор листов. */
export default function Generator2Page() {
  return (
    <>
      <VariantFromSection />
      <Generator2 {...dannyeGeneratorov.p2()} />
    </>
  );
}
