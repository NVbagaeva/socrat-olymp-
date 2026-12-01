import type { Metadata } from 'next';
import { Generator8 } from '@/components/tasks/vychisleniya/Generator8';
import { vychisleniyaTitle } from '@/content/vychisleniya';
import { razdelBase } from '@/lib/paths';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(vychisleniyaTitle('Генератор'));

/** Вкладка «Генератор» задания №8: общий генератор листов. */
export default function Generator8Page() {
  return (
    <>
      <VariantFromSection />
      <Generator8 base={`${razdelBase(8)}`} />
    </>
  );
}
