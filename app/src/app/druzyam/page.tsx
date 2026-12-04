import type { Metadata } from 'next';
import { Druzyam } from '@/components/referaly/Druzyam';
import { DRUZYAM as T } from '@/content/referaly';
import { REFERALY_HREF } from '@/lib/referaly/links';
import { ogStranicy } from '@/lib/og';

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: REFERALY_HREF.druzyam },
  /* Страница для тех, кто пришёл по личной ссылке, — не для поиска. */
  robots: { index: false, follow: true },
};

/** Приглашение по личной ссылке (docs/referaly.md). Тексты — content/referaly.ts. */
export default function Page() {
  return <Druzyam />;
}
