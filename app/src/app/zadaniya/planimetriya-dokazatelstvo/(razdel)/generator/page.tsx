import type { Metadata } from 'next';
import { Generator18Lazy } from '@/components/zadanie18/Lazy18';
import { vkladka18, zadanie18Title } from '@/content/zadanie18';
import { metaRazdela } from '@/lib/seoOpisanie';
import { dannyeGeneratorov } from '@/lib/dannyeGeneratorov';

const VKLADKA = vkladka18('generator');

export const metadata: Metadata = metaRazdela(zadanie18Title(VKLADKA));

/**
 * Вкладка «Генератор» задания №18: листы ученика и учителя из одного
 * набора, варианты, PDF. Темы — группы ключевых схем, типы задач — из
 * тренажёра. Банк собирается здесь, на сборке: условия в KaTeX, ответы
 * и решения закрыты; в браузер не уходят открытые ответы.
 */
export default function Generator18Tab() {
  /* Банк — файлом bank-18.json (Generator18Lazy), в HTML его нет. */
  const { bank: _bank, ...bezBanka } = dannyeGeneratorov.p18();
  return (
    <>
      <h2 className="t-h2 vtab__title">{VKLADKA}</h2>
      <Generator18Lazy {...bezBanka} />
    </>
  );
}
