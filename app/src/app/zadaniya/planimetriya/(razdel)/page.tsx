import type { Metadata } from 'next';
import { OZadanii1 } from '@/components/tasks/planimetriya/OZadanii1';
import { zadanie1Zagolovok } from '@/lib/seo-razdely';
import { metaRazdela } from '@/lib/seoOpisanie';
import { TekstRazdela } from '@/components/seo/TekstRazdela';

export const metadata: Metadata = metaRazdela(zadanie1Zagolovok('О задании'));

/** Вкладка «О задании» живёт на адресе самого раздела. */
export default function OZadanii1Tab() {
  return (
    <>
      <OZadanii1 />
      <TekstRazdela kod="planimetriya" />
    </>
  );
}
