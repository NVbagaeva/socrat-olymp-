import type { Metadata } from 'next';
import { Trenazher8Tab } from '@/components/tasks/vychisleniya/Trenazher8Tab';
import { vychisleniyaTitle } from '@/content/vychisleniya';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(vychisleniyaTitle('Тренажёр'));

/** Вкладка «Тренажёр» задания №8: конфигуратор, сессия собирается в браузере. */
export default function Trenazher8Page() {
  return <Trenazher8Tab base={`${razdelBase(8)}/trenazher/`} />;
}
