import type { Metadata } from 'next';
import { glavy20sostranicey, nazvanieGlavy20, Teoriya20 } from '@/components/zadanie20/Teoriya20';
import { ZADANIE20, zadanie20Title } from '@/content/zadanie20';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';

const VKLADKA = ZADANIE20.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';

export function generateStaticParams() {
  return glavy20sostranicey();
}
export const dynamicParams = false;

type Params = Promise<{ glava: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const title = nazvanieGlavy20((await params).glava);
  return metaRazdela(zadanie20Title(title === undefined ? VKLADKA : `${VKLADKA}: ${title}`));
}

/** Глава теории своей страницей (первая — на самой вкладке «Теория»). */
export default async function Glava20Page({ params }: { params: Params }) {
  return (
    <Teoriya20 vkladka={VKLADKA} base={razdelBase(ZADANIE20.slug)} glava={(await params).glava} />
  );
}
