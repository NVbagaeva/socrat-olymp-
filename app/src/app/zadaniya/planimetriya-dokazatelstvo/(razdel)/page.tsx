import type { Metadata } from 'next';
import { OZadanii18 } from '@/components/zadanie18/OZadanii18';
import { vkladka18, zadanie18Title } from '@/content/zadanie18';
import { metaRazdela } from '@/lib/seoOpisanie';
import { TekstRazdela } from '@/components/seo/TekstRazdela';

export const metadata: Metadata = metaRazdela(zadanie18Title(vkladka18('o-zadanii')));

/** Вкладка «О задании» живёт на адресе самого раздела, как у №16 и №19. */
export default function OZadanii18Tab() {
  return (
    <>
      <OZadanii18 />
      <TekstRazdela kod="planimetriya-dokazatelstvo" />
    </>
  );
}
