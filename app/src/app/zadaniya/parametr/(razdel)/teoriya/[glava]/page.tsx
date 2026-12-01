import type { Metadata } from 'next';
import { glavy19sostranicey, nazvanieGlavy19, Teoriya19 } from '@/components/zadanie19/Teoriya19';
import { ZADANIE19, zadanie19Title } from '@/content/zadanie19';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';

const VKLADKA = ZADANIE19.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';

export function generateStaticParams() {
  return glavy19sostranicey();
}
export const dynamicParams = false;

type Params = Promise<{ glava: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const title = nazvanieGlavy19((await params).glava);
  return metaRazdela(zadanie19Title(title === undefined ? VKLADKA : `${VKLADKA}: ${title}`));
}

/** Глава теории №19 своей страницей (первая — на самой вкладке «Теория»). */
export default async function Glava19Page({ params }: { params: Params }) {
  return (
    <Teoriya19 vkladka={VKLADKA} base={razdelBase(ZADANIE19.slug)} glava={(await params).glava} />
  );
}
