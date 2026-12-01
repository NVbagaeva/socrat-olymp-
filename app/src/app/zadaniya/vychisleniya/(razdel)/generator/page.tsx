import type { Metadata } from 'next';
import { Generator8 } from '@/components/tasks/vychisleniya/Generator8';
import { vychisleniyaTitle } from '@/content/vychisleniya';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/generator/dannyeGeneratorov';

export const metadata: Metadata = metaRazdela(vychisleniyaTitle('Генератор'));

/** Вкладка «Генератор» задания №8: общий генератор листов. */
export default function Generator8Page() {
  return (
    <>
      <VariantFromSection />
      <Generator8 {...dannyeGeneratorov.p8()} />
    </>
  );
}
