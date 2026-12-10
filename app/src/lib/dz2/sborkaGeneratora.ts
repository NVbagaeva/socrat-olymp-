'use client';

/**
 * Лист генератора при выдаче — в браузере учителя: движок раздела тот же,
 * что у вкладки «Генератор», из данных сборки (lab/bank/istochniki.ts).
 * Сама пересборка — lib/dz2/generator.ts (zadachiElementaGeneratora).
 */

import type { GenEngine } from '@/lib/generator/obshchiy/types';
import { specGeneratora, zadachiElementaGeneratora } from './generator';
import type { ElementKorziny, ZadachiElementa } from './model';

export async function sobratGenerator(
  e: ElementKorziny,
  individual: boolean,
  ucheniki: readonly string[],
): Promise<ZadachiElementa> {
  const spec = specGeneratora(e.spec);
  let engine: GenEngine | null = null;
  if (spec !== null) {
    try {
      const { istochnik } = await import('@/lab/bank/istochniki');
      engine = (await istochnik(spec.generator)).engine;
    } catch {
      engine = null;
    }
  }
  return zadachiElementaGeneratora(e, engine, individual, ucheniki);
}
