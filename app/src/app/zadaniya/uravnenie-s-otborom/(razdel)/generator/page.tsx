import type { Metadata } from 'next';
import { Generator14 } from '@/components/zadanie14/Generator14';
import { zadanie14Title } from '@/content/zadanie14';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/generator/dannyeGeneratorov';

export const metadata: Metadata = metaRazdela(zadanie14Title('Генератор'));

/** Вкладка «Генератор» №14: листы ученика и учителя из одного набора, код комплекта в адресе. */
export default function Generator14Tab() {
  return <Generator14 {...dannyeGeneratorov.p14()} />;
}
