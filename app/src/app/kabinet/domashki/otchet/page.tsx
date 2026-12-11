import type { Metadata } from 'next';
import { Dz2Stranitsa } from '@/components/dz2/Dz2Stranitsa';
import { Otchet } from '@/components/dz2/Otchet';

export const metadata: Metadata = {
  title: 'Мои ответы по ДЗ — Будет на ЕГЭ',
  robots: { index: false },
};

/** Ученик: свои ответы по сданной ДЗ, ?id=… (components/dz2/Otchet.tsx). */
export default function Page() {
  return (
    <Dz2Stranitsa>
      <Otchet kto="uchenik" />
    </Dz2Stranitsa>
  );
}
