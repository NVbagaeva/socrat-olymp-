import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Teoriya13 } from '@/components/tasks/zadanie13/Teoriya13';
import { nomerRazdela } from '@/content/struktura';
import { GLAVY_13 } from '@/content/teoriya13';
import { ZADANIE13 } from '@/content/zadanie13';
import { razdelBase } from '@/lib/paths';
import { glavySoStranicey, metaGlavyTeorii } from '@/lib/teoriya/glavy';

const VKLADKA = ZADANIE13.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';
const TEORIYA = `${razdelBase(ZADANIE13.slug)}/teoriya/`;

export function generateStaticParams() {
  return glavySoStranicey(GLAVY_13);
}
export const dynamicParams = false;

type Params = Promise<{ glava: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { glava } = await params;
  return metaGlavyTeorii({
    teoriya: TEORIYA,
    glavy: GLAVY_13,
    glava,
    nomer: nomerRazdela('ekonomika'),
    tema: 'экономическая задача',
  });
}

/** Глава теории своей страницей (первая — на вкладке «Теория»). */
export default async function GlavaTeoriiPage({ params }: { params: Params }) {
  const { glava } = await params;
  if (!glavySoStranicey(GLAVY_13).some((g) => g.glava === glava)) notFound();
  return <Teoriya13 vkladka={VKLADKA} glava={glava} />;
}
