import type { Metadata } from 'next';
import { BesplatnyyVariant } from '@/components/lid/BesplatnyyVariant';
import { LID_STRANICA as T } from '@/content/lidStranica';
import { LID_STRANICA_HREF } from '@/lib/lid/href';
import { ogStranicy } from '@/lib/og';

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: LID_STRANICA_HREF },
};

/**
 * «Бесплатный вариант с ответами и решениями» — лид-магнит отдельной
 * страницей (этап 2 воронки, docs/lid-magnit.md): превью листа, почта
 * или подписка на Telegram — и сразу PDF.
 */
export default function Page() {
  return <BesplatnyyVariant />;
}
