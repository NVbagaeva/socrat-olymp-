import type { Metadata } from 'next';
import { OZadanii20 } from '@/components/zadanie20/OZadanii20';
import { TekstRazdela } from '@/components/seo/TekstRazdela';
import { ZADANIE20, zadanie20Title } from '@/content/zadanie20';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(zadanie20Title('О задании'));

/** Вкладка «О задании» — на адресе самого раздела. */
export default function OZadanii20Tab() {
  return (
    <>
      <OZadanii20 base={razdelBase(ZADANIE20.slug)} />
      <TekstRazdela kod="chisla" />
    </>
  );
}
