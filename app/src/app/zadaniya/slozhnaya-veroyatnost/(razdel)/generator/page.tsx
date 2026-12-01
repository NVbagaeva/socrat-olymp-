import type { Metadata } from 'next';
import { Generator45 } from '@/components/tasks/veroyatnost/Generator45';
import { VariantFromSection } from '@/components/variant/VariantEntry';
import { veroyatnostTitle, vkladka } from '@/content/veroyatnost';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/generator/dannyeGeneratorov';

export const metadata: Metadata = metaRazdela(veroyatnostTitle('5', vkladka('5', 'generator')));

/**
 * Вкладка «Генератор» задания №5 на общем компоненте: темы — методы
 * автора, подтипы — сюжеты банка. Листы ученика и учителя — из одного
 * набора, код комплекта в адресе.
 */
export default function Generator5Tab() {
  return (
    <>
      {/* Название вкладки — H2 панели; у экрана генератора свой заголовок ниже. */}
      <h2 className="t-h2 vtab__title">{vkladka('5', 'generator')}</h2>
      <VariantFromSection />
      <Generator45 {...dannyeGeneratorov.p5()} />
    </>
  );
}
