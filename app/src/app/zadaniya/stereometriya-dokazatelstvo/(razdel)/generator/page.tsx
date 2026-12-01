import type { Metadata } from 'next';
import { ZaglushkaStereo } from '@/components/stereo/ZaglushkaStereo';
import { stereoTitle, vkladkaStereo } from '@/content/stereo/zadaniya';
import { metaRazdela } from '@/lib/seoOpisanie';

const VKLADKA = vkladkaStereo('generator');

export const metadata: Metadata = metaRazdela(stereoTitle('15', VKLADKA));

/** Генератор №15 — этап 5 плана; пока честная заглушка. */
export default function Page() {
  return <ZaglushkaStereo no="15" vkladka={VKLADKA} />;
}
