import type { Metadata } from 'next';
import { Generator45 } from '@/components/tasks/veroyatnost/Generator45';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { veroyatnostTitle, vkladka } from '@/content/veroyatnost';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/generator/dannyeGeneratorov';

export const metadata: Metadata = metaRazdela(veroyatnostTitle('4', vkladka('4', 'generator')));

/**
 * Вкладка «Генератор» задания №4 на общем компоненте: темы — методы
 * автора, подтипы — сюжеты банка. Листы ученика и учителя — из одного
 * набора, код комплекта в адресе.
 */
export default function Generator4Tab() {
  return (
    <>
      {/* Название вкладки — H2 панели; у экрана генератора свой заголовок ниже. */}
      <h2 className="t-h2 vtab__title">{vkladka('4', 'generator')}</h2>
      <VariantFromSection />
      <Generator45 {...dannyeGeneratorov.p4()} />
    </>
  );
}
