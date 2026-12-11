import '@/components/stereo/teoriya3-steklo.css';
import type { Metadata } from 'next';
import { nomerRazdela } from '@/content/struktura';
import { notFound } from 'next/navigation';
import { TeoriyaStereo } from '@/components/stereo/TeoriyaStereo';
import { GLAVY_3 } from '@/content/stereo/glavy';
import { vkladkaStereo } from '@/content/stereo/zadaniya';
import { ogStranicy } from '@/lib/og';
import { glavaStereoHref, glavy3sostranicey } from '@/lib/stereo/teoriyaHref';

const VKLADKA = vkladkaStereo('teoriya');

export function generateStaticParams() {
  return glavy3sostranicey();
}
export const dynamicParams = false;

type Params = Promise<{ glava: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { glava } = await params;
  const g = GLAVY_3.find((x) => x.id === glava);
  if (g === undefined) return {};
  const title = `${g.title} — теория к заданию ${nomerRazdela('stereometriya')} ЕГЭ — Будет на ЕГЭ`;
  const podglavy = g.podglavy.slice(0, 3).map((p) => p.charAt(0).toLowerCase() + p.slice(1));
  const description = `Теория стереометрии к заданию №${nomerRazdela('stereometriya')} ЕГЭ профиль, глава «${g.title}»: ${podglavy.join('; ')}. Чертежи, формулы и разобранные задачи.`;
  return {
    title,
    description,
    alternates: { canonical: glavaStereoHref('3', g.id) },
    openGraph: ogStranicy(title, description),
  };
}

/** Глава теории №3 своей страницей (первая — на вкладке «Теория»). */
export default async function Glava3Page({ params }: { params: Params }) {
  const { glava } = await params;
  if (!GLAVY_3.some((g) => g.id === glava)) notFound();
  return <TeoriyaStereo no="3" vkladka={VKLADKA} glava={glava} />;
}
