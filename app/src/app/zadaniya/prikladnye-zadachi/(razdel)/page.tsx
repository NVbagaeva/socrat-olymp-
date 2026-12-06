import type { Metadata } from 'next';
import { OZadanii10 } from '@/components/tasks/zadanie10/OZadanii10';
import { zadanie10Title } from '@/content/zadanie10';
import { metaRazdela } from '@/lib/seoOpisanie';
import { TekstRazdela } from '@/components/seo/TekstRazdela';

export const metadata: Metadata = metaRazdela(zadanie10Title('О задании'));

/** Вкладка «О задании» задания №10. */
export default function OZadanii10Tab() {
  return (
    <>
      <OZadanii10 />
      <TekstRazdela kod="prikladnye-zadachi" />
    </>
  );
}
