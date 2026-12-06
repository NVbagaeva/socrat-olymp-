import type { Metadata } from 'next';
import { VychisleniyaAbout } from '@/components/tasks/vychisleniya/VychisleniyaAbout';
import { vychisleniyaTitle } from '@/content/vychisleniya';
import { metaRazdela } from '@/lib/seoOpisanie';
import { TekstRazdela } from '@/components/seo/TekstRazdela';

export const metadata: Metadata = metaRazdela(vychisleniyaTitle('О задании'));

/** Вкладка «О задании» живёт на адресе самого раздела, как у №4 и №12. */
export default function OZadanii8Tab() {
  return (
    <>
      <VychisleniyaAbout />
      <TekstRazdela kod="vychisleniya" />
    </>
  );
}
