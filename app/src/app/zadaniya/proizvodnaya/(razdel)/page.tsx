import type { Metadata } from 'next';
import { OZadanii9 } from '@/components/tasks/proizvodnaya/OZadanii9';
import { O_ZADANII_9 } from '@/content/proizvodnaya';
import { proizvodnayaZagolovok } from '@/lib/seo-razdely';
import { metaRazdela } from '@/lib/seoOpisanie';
import { TekstRazdela } from '@/components/seo/TekstRazdela';

export const metadata: Metadata = metaRazdela(proizvodnayaZagolovok(O_ZADANII_9.title));

/** Вкладка «О задании» живёт на адресе самого раздела, как у №2, №8 и №12. */
export default function OZadanii9Tab() {
  return (
    <>
      <OZadanii9 />
      <TekstRazdela kod="proizvodnaya" />
    </>
  );
}
