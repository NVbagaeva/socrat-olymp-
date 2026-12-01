import type { Metadata } from 'next';
import { Generator10 } from '@/components/tasks/zadanie10/Generator10';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { zadanie10Title } from '@/content/zadanie10';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/generator/dannyeGeneratorov';

export const metadata: Metadata = metaRazdela(zadanie10Title('Генератор'));

/** Вкладка «Генератор» №10: листы ученика и учителя из одного набора, код комплекта в адресе. */
export default function Generator10Tab() {
  return (
    <>
      <VariantFromSection />
      <Generator10 {...dannyeGeneratorov.p10()} />
    </>
  );
}
