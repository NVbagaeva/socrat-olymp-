import type { Metadata } from 'next';
import { OZadanii16 } from '@/components/zadanie16/OZadanii16';
import { ZADANIE16, zadanie16Title } from '@/content/zadanie16';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';
import { TekstRazdela } from '@/components/seo/TekstRazdela';

export const metadata: Metadata = metaRazdela(zadanie16Title('О задании'));

/** Вкладка «О задании» живёт на адресе самого раздела, как у №11. */
export default function OZadanii16Tab() {
  return (
    <>
      <OZadanii16 base={`${razdelBase(ZADANIE16.slug)}`} />
      <TekstRazdela kod="neravenstvo" />
    </>
  );
}
