import type { Metadata } from 'next';
import { Uchitelyu } from '@/components/uchitelyu/Uchitelyu';
import { UCHITELYU as T } from '@/content/seo/uchitelyu';
import { ogStranicy } from '@/lib/og';

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: '/dlya-uchitelya/' },
};

/**
 * «Для учителя» — главный продающий и поисковый вход (шаг 5 плана
 * воронки, docs/dlya-uchitelya.md): боль, решение, настоящие снимки,
 * три шага, тарифы, вариант в PDF, автор. Тексты — content/seo/uchitelyu.ts.
 */
export default function Page() {
  return <Uchitelyu />;
}
