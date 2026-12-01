import type { Metadata } from 'next';
import { Generator18 } from '@/components/zadanie18/Generator18';
import { vkladka18, zadanie18Title } from '@/content/zadanie18';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/generator/dannyeGeneratorov';

const VKLADKA = vkladka18('generator');

export const metadata: Metadata = metaRazdela(zadanie18Title(VKLADKA));

/**
 * Вкладка «Генератор» задания №18: листы ученика и учителя из одного
 * набора, варианты, PDF. Темы — группы ключевых схем, типы задач — из
 * тренажёра. Банк собирается здесь, на сборке: условия в KaTeX, ответы
 * и решения закрыты; в браузер не уходят открытые ответы.
 */
export default function Generator18Tab() {
  return (
    <>
      <h2 className="t-h2 vtab__title">{VKLADKA}</h2>
      <Generator18 {...dannyeGeneratorov.p18()} />
    </>
  );
}
