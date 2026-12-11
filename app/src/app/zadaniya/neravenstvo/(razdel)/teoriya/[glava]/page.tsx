import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Teoriya16 } from '@/components/zadanie16/Teoriya16';
import { nomerRazdela } from '@/content/struktura';
import { GLAVY_16 } from '@/content/teoriya16';
import { ZADANIE16 } from '@/content/zadanie16';
import { razdelBase } from '@/lib/paths';
import { glavySoStranicey, metaGlavyTeorii } from '@/lib/teoriya/glavy';

const VKLADKA = ZADANIE16.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';
const TEORIYA = `${razdelBase(ZADANIE16.slug)}/teoriya/`;

export function generateStaticParams() {
  return glavySoStranicey(GLAVY_16);
}
export const dynamicParams = false;

type Params = Promise<{ glava: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { glava } = await params;
  return metaGlavyTeorii({
    teoriya: TEORIYA,
    glavy: GLAVY_16,
    glava,
    nomer: nomerRazdela('neravenstvo'),
    tema: 'неравенства',
  });
}

/** Глава теории своей страницей (первая — на вкладке «Теория»). */
export default async function GlavaTeoriiPage({ params }: { params: Params }) {
  const { glava } = await params;
  if (!glavySoStranicey(GLAVY_16).some((g) => g.glava === glava)) notFound();
  return <Teoriya16 vkladka={VKLADKA} glava={glava} />;
}
