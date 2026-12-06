'use client';

import { useMemo } from 'react';
import { Generator } from '@/components/generator/Generator';
import type { GenConfig } from '@/lib/generator/obshchiy/types';
import { engine16 } from '@/lib/zadanie16/generator16';

/**
 * Генератор листов №16 на общем компоненте: фильтры по главам, живой
 * предпросмотр, клетка или без, лист ученика и лист учителя из одного
 * набора. Конфиг — lib/zadanie16/generator16.ts.
 */
export function Generator16({ config }: { config: GenConfig }) {
  const engine = useMemo(() => engine16(config), [config]);
  return <Generator config={config} engine={engine} />;
}
