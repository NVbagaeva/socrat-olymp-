'use client';

/**
 * Кнопка «Пока не готовы платить?» — по нажатию на её месте форма
 * лид-магнита. Для окна ограничения генератора: не спорит с кнопками
 * оплаты за внимание, а сама форма подгружается только по нажатию и в
 * первую загрузку генератора не входит.
 */

import { useState, type ComponentType } from 'react';
import { LID_TEXT as T } from '@/content/lidMagnit';
import { LID_VKL, type LidMesto } from '@/lib/lid/config';
import type { LidForma as LidFormaTip } from './LidForma';

export function LidRaskryt({ mesto }: { mesto: LidMesto }) {
  const [Forma, setForma] = useState<ComponentType<Parameters<typeof LidFormaTip>[0]> | null>(null);
  if (!LID_VKL) return null;
  if (Forma !== null) return <Forma mesto={mesto} zagolovok={false} vlozhennaya />;
  return (
    <button
      type="button"
      className="lid-raskryt"
      onClick={() => {
        void import('./LidForma').then((m) => setForma(() => m.LidForma));
      }}
      data-testid="lid-raskryt"
    >
      {T.kompaktKnopka}
    </button>
  );
}
