import type { Metadata } from 'next';
import { OZadanii2 } from '@/components/tasks/vektory/OZadanii2';
import { O_ZADANII, vektoryTitle } from '@/content/vektory';
import { metaRazdela } from '@/lib/seoOpisanie';
import { TekstRazdela } from '@/components/seo/TekstRazdela';

export const metadata: Metadata = metaRazdela(vektoryTitle(O_ZADANII.title));

/** Вкладка «О задании» живёт на адресе самого раздела, как у №4, №8 и №12. */
export default function OZadanii2Tab() {
  return (
    <>
      <OZadanii2 />
      <TekstRazdela kod="vektory" />
    </>
  );
}
