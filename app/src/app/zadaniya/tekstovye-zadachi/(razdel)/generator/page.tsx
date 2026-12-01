import type { Metadata } from 'next';
import { Generator11 } from '@/components/tasks/zadanie11/Generator11';
import { ZADANIE11, zadanie11Title } from '@/content/zadanie11';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/generator/dannyeGeneratorov';

const VKLADKA = ZADANIE11.tabs.find((tab) => tab.id === 'generator')?.label ?? 'Генератор';

export const metadata: Metadata = metaRazdela(zadanie11Title(VKLADKA));

/**
 * Вкладка «Генератор» задания №11 (макет generator.png): лист
 * ученика и лист учителя, варианты, PDF. Разделы и условия банка
 * без ответов собираются на сборке, лист — в браузере.
 */
export default function Generator11Tab() {
  return (
    <>
      <VariantFromSection />
      <Generator11 {...dannyeGeneratorov.p11()} />
    </>
  );
}
