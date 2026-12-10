import type { Metadata } from 'next';
import { Dz2Stranitsa } from '@/components/dz2/Dz2Stranitsa';
import { OtchetDz } from '@/components/dz2/OtchetDz';

export const metadata: Metadata = {
  title: 'Мои ответы по ДЗ — Будет на ЕГЭ',
  robots: { index: false },
};

/** Ученик: свои ответы по сданному ДЗ подробно — ?id=… (lib/dz2/links.ts). */
export default function Page() {
  return (
    <Dz2Stranitsa>
      <OtchetDz rol="uchenik" />
    </Dz2Stranitsa>
  );
}
