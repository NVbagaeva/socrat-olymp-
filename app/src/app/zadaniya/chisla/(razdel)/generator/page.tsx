import type { Metadata } from 'next';
import { Generator20 } from '@/components/zadanie20/Generator20';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { zadanie20Title } from '@/content/zadanie20';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/dannyeGeneratorov';

export const metadata: Metadata = metaRazdela(zadanie20Title('Генератор'));

/** Вкладка «Генератор»: варианты задания по выбранным методам, листы ученика и учителя. */
export default function Generator20Page() {
  return (
    <>
      <VariantFromSection />
      <Generator20 {...dannyeGeneratorov.p20()} />
    </>
  );
}
