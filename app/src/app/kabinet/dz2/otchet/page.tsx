import type { Metadata } from 'next';
import { Dz2Stranitsa } from '@/components/dz2/Dz2Stranitsa';
import { Otchet } from '@/components/dz2/Otchet';

export const metadata: Metadata = {
  title: 'Подробно по ДЗ — Будет на ЕГЭ',
  robots: { index: false },
};

/** Учитель: всё, что ученик делал в ДЗ, ?id=…&u=… (components/dz2/Otchet.tsx). */
export default function Page() {
  return (
    <Dz2Stranitsa>
      <Otchet kto="uchitel" />
    </Dz2Stranitsa>
  );
}
