import type { Metadata } from 'next';
import { OZadanii14 } from '@/components/zadanie14/OZadanii14';
import { ZADANIE14, zadanie14Title } from '@/content/zadanie14';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';
import { TekstRazdela } from '@/components/seo/TekstRazdela';

export const metadata: Metadata = metaRazdela(zadanie14Title('О задании'));

/** Вкладка «О задании» живёт на адресе самого раздела. */
export default function OZadanii14Tab() {
  return (
    <>
      <OZadanii14 base={`${razdelBase(ZADANIE14.slug)}`} />
      <TekstRazdela kod="uravnenie-s-otborom" />
    </>
  );
}
