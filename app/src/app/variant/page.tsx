import type { Metadata } from 'next';
import { VariantStranitsa } from '@/components/variant/VariantStranitsa';

/* Title — под запрос «генератор вариантов» (SEO-SEMANTIC.md, A3); общий
   запрос «варианты ЕГЭ» — у хаба /varianty/. H1 на странице прежний. */
export const metadata: Metadata = {
  title: 'Генератор вариантов ЕГЭ по математике — Будет на ЕГЭ',
  description:
    'Генератор вариантов ЕГЭ по профильной математике: до 10 вариантов из банка ФИПИ и авторских задач, ответы и решения для учителя, печать в PDF.',
};

export default function VariantPage() {
  return <VariantStranitsa level="profile" />;
}
