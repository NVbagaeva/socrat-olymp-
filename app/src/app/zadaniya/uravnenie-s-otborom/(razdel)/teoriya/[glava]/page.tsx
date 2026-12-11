import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Teoriya14 } from '@/components/zadanie14/Teoriya14';
import { nomerRazdela } from '@/content/struktura';
import { GLAVY_14_STRANICY as GLAVY_14 } from '@/lib/zadanie14/glavyStranic';
import { ZADANIE14 } from '@/content/zadanie14';
import { razdelBase } from '@/lib/paths';
import { glavySoStranicey, metaGlavyTeorii } from '@/lib/teoriya/glavy';

const VKLADKA = ZADANIE14.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';
const TEORIYA = `${razdelBase(ZADANIE14.slug)}/teoriya/`;

export function generateStaticParams() {
  return glavySoStranicey(GLAVY_14);
}
export const dynamicParams = false;

type Params = Promise<{ glava: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { glava } = await params;
  return metaGlavyTeorii({
    teoriya: TEORIYA,
    glavy: GLAVY_14,
    glava,
    nomer: nomerRazdela('uravnenie-s-otborom'),
    tema: 'уравнения с отбором корней',
  });
}

/** Глава теории своей страницей (первая — на вкладке «Теория»). */
export default async function GlavaTeoriiPage({ params }: { params: Params }) {
  const { glava } = await params;
  if (!glavySoStranicey(GLAVY_14).some((g) => g.glava === glava)) notFound();
  return <Teoriya14 vkladka={VKLADKA} glava={glava} />;
}
