'use client';

import { useMemo } from 'react';
import { Generator } from '@/components/generator/Generator';
import { config20, engine20 } from '@/lib/zadanie20/generator20';

/**
 * Вкладка «Генератор»: общий генератор (components/generator/) с конфигом
 * раздела. Задачи — проверенные вариации семейств (lib/zadanie20).
 */
export function Generator20({ base }: { base: string }) {
  const config = useMemo(() => config20(base), [base]);
  const engine = useMemo(() => engine20(config, base), [config, base]);
  return <Generator config={config} engine={engine} icons={{}} />;
}
