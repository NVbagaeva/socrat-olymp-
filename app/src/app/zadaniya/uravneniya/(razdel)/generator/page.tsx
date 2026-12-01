import type { Metadata } from 'next';
import { Generator7 } from '@/components/tasks/zadanie7/Generator7';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { zadanie7Title } from '@/content/zadanie7';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/generator/dannyeGeneratorov';

export const metadata: Metadata = metaRazdela(zadanie7Title('Генератор'));

/** Вкладка «Генератор» №7: листы ученика и учителя из одного набора, код комплекта в адресе. */
export default function Generator7Tab() {
  return (
    <>
      <VariantFromSection />
      <Generator7 {...dannyeGeneratorov.p7()} />
    </>
  );
}
