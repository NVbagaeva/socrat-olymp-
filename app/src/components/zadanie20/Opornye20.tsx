'use client';

import type { ReactNode } from 'react';
import {
  OpornyeBanka,
  OpornyeSpisokBanka,
  type MikroZadachaBrauzera,
  type NavykKartochki,
} from '@/components/tasks/opornye/OpornyeBanka';
import { OPORNYE20 } from '@/content/zadanie20';
import { opornye20 } from '@/lib/zadanie20/progress';
import { openText } from '@/lib/zadanie20/secret';
import { readSealed20 } from '@/lib/zadanie20/otvet20';

/** Список блоков опорных задач на общих карточках (components/tasks/opornye). */
export function Opornye20Spisok({ navyki }: { navyki: NavykKartochki[] }) {
  return <OpornyeSpisokBanka navyki={navyki} store={opornye20} labels={OPORNYE20.spisok} />;
}

/** Экран блока: общий экран блока с проверкой ответа раздела. */
export function Opornye20({
  blok,
  nazvanie,
  zapomni,
  zadachi,
}: {
  blok: string;
  nazvanie: string;
  zapomni: ReactNode;
  zadachi: MikroZadachaBrauzera[];
}) {
  return (
    <OpornyeBanka
      taskNo={20}
      nazvanie={nazvanie}
      blok={blok}
      zapomni={zapomni}
      zadachi={zadachi}
      store={opornye20}
      proverit={readSealed20}
      raskryt={openText}
      piPodskazka={OPORNYE20.piPodskazka}
      labels={OPORNYE20.zadacha}
    />
  );
}
