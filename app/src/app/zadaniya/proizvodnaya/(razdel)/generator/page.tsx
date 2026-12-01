import type { Metadata } from 'next';
import { Generator9 } from '@/components/tasks/proizvodnaya/Generator9';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { proizvodnayaZagolovok } from '@/lib/seo-razdely';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/generator/dannyeGeneratorov';

export const metadata: Metadata = metaRazdela(proizvodnayaZagolovok('Генератор'));

/** Вкладка «Генератор» задания №9: общий генератор листов. */
export default function Generator9Page() {
  return (
    <>
      <VariantFromSection />
      <Generator9 {...dannyeGeneratorov.p9()} />
    </>
  );
}
