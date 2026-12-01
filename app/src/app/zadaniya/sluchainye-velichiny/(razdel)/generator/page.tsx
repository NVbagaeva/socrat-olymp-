import type { Metadata } from 'next';
import { Generator6 } from '@/components/tasks/zadanie6/Generator6';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { zadanie6Title } from '@/content/zadanie6';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/generator/dannyeGeneratorov';

export const metadata: Metadata = metaRazdela(zadanie6Title('Генератор'));

/** Вкладка «Генератор» №6: листы ученика и учителя из одного набора, код комплекта в адресе. */
export default function Generator6Tab() {
  return (
    <>
      <VariantFromSection />
      <Generator6 {...dannyeGeneratorov.p6()} />
    </>
  );
}
