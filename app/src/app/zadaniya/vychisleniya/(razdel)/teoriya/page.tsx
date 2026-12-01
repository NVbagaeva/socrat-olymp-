import type { Metadata } from 'next';
import { Teoriya8 } from '@/components/tasks/vychisleniya/Teoriya8';
import { VYCHISLENIYA, vychisleniyaTitle } from '@/content/vychisleniya';
import '../../../veroyatnost.css';
import './teoriya8.css';
import { metaRazdela } from '@/lib/seoOpisanie';

const VKLADKA = VYCHISLENIYA.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';

export const metadata: Metadata = metaRazdela(vychisleniyaTitle(VKLADKA));

/**
 * Вкладка «Теория» задания №8: откуда берутся тригонометрические
 * формулы. Страница серверная — формулы набираются на сборке.
 */
export default function Teoriya8Tab() {
  return <Teoriya8 vkladka={VKLADKA} />;
}
