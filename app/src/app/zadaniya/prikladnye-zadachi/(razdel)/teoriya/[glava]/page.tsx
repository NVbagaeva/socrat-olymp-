import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Teoriya10 } from '@/components/tasks/zadanie10/Teoriya10';
import { nomerRazdela } from '@/content/struktura';
import { RAZDELY_TEORII_10 } from '@/content/teoriya10';
import { ZADANIE10 } from '@/content/zadanie10';
import { razdelBase } from '@/lib/paths';
import { glavySoStranicey, metaGlavyTeorii } from '@/lib/teoriya/glavy';

const VKLADKA = ZADANIE10.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';
const TEORIYA = `${razdelBase(ZADANIE10.slug)}/teoriya/`;

export function generateStaticParams() {
  return glavySoStranicey(RAZDELY_TEORII_10);
}
export const dynamicParams = false;

type Params = Promise<{ glava: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { glava } = await params;
  return metaGlavyTeorii({
    teoriya: TEORIYA,
    glavy: RAZDELY_TEORII_10,
    glava,
    nomer: nomerRazdela('prikladnye-zadachi'),
    tema: 'прикладные задачи',
  });
}

/** Глава теории своей страницей (первая — на вкладке «Теория»). */
export default async function GlavaTeoriiPage({ params }: { params: Params }) {
  const { glava } = await params;
  if (!glavySoStranicey(RAZDELY_TEORII_10).some((g) => g.glava === glava)) notFound();
  return <Teoriya10 vkladka={VKLADKA} base={razdelBase(ZADANIE10.slug)} glava={glava} />;
}
