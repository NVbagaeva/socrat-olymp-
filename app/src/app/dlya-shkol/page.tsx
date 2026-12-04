import type { Metadata } from 'next';
import { DlyaShkol } from '@/components/shkoly/DlyaShkol';
import { DLYA_SHKOL as T } from '@/content/shkoly';
import { SHKOLY_HREF } from '@/lib/shkoly/links';
import { ogStranicy } from '@/lib/og';

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: SHKOLY_HREF.dlyaShkol },
};

/** «Для школ и учебных центров» (docs/shkoly.md). Тексты — content/shkoly.ts. */
export default function Page() {
  return <DlyaShkol />;
}
