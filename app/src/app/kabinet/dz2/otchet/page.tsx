import type { Metadata } from 'next';
import { Dz2Stranitsa } from '@/components/dz2/Dz2Stranitsa';
import { OtchetDz } from '@/components/dz2/OtchetDz';

export const metadata: Metadata = {
  title: 'Подробный отчёт по ДЗ — Будет на ЕГЭ',
  robots: { index: false },
};

/** Учитель: всё, что ученик делал в ДЗ, — ?id=…&uchenik=… (lib/dz2/links.ts). */
export default function Page() {
  return (
    <Dz2Stranitsa>
      <OtchetDz rol="uchitel" />
    </Dz2Stranitsa>
  );
}
