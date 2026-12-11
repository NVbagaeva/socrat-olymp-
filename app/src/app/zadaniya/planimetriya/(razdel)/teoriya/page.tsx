import type { Metadata } from 'next';
import { RAZDELY_SPRAVOCHNIKA_1 } from '@/content/spravochnik1';
import { ZADANIE1 } from '@/content/zadanie1';
import { zadanie1Zagolovok } from '@/lib/seo-razdely';
import { metaRazdela } from '@/lib/seoOpisanie';
import { Teoriya1 } from './Teoriya1';

const VKLADKA = ZADANIE1.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';

export const metadata: Metadata = metaRazdela(zadanie1Zagolovok(VKLADKA));

/** Вкладка «Теория» №1: первый раздел справочника, остальные — /teoriya/<раздел>/. */
export default function Teoriya1Tab() {
  return <Teoriya1 glava={RAZDELY_SPRAVOCHNIKA_1[0]?.id ?? ''} />;
}
