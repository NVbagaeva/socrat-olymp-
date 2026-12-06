import type { Metadata } from 'next';
import { OZadanii7 } from '@/components/tasks/zadanie7/OZadanii7';
import { ZADANIE7, zadanie7Title } from '@/content/zadanie7';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';
import { TekstRazdela } from '@/components/seo/TekstRazdela';

export const metadata: Metadata = metaRazdela(zadanie7Title('О задании'));

/** Вкладка «О задании» задания №7. */
export default function OZadanii7Tab() {
  return (
    <>
      <OZadanii7 base={`${razdelBase(ZADANIE7.slug)}`} />
      <TekstRazdela kod="uravneniya" />
    </>
  );
}
