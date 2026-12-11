import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Teoriya7 } from '@/components/tasks/zadanie7/Teoriya7';
import { nomerRazdela } from '@/content/struktura';
import { RAZDELY_TEORII_7 } from '@/content/teoriya7';
import { ZADANIE7 } from '@/content/zadanie7';
import { razdelBase } from '@/lib/paths';
import { glavySoStranicey, metaGlavyTeorii } from '@/lib/teoriya/glavy';

const VKLADKA = ZADANIE7.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';
const TEORIYA = `${razdelBase(ZADANIE7.slug)}/teoriya/`;

export function generateStaticParams() {
  return glavySoStranicey(RAZDELY_TEORII_7);
}
export const dynamicParams = false;

type Params = Promise<{ glava: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { glava } = await params;
  return metaGlavyTeorii({
    teoriya: TEORIYA,
    glavy: RAZDELY_TEORII_7,
    glava,
    nomer: nomerRazdela('uravneniya'),
    tema: 'уравнения',
  });
}

/** Глава теории своей страницей (первая — на вкладке «Теория»). */
export default async function GlavaTeoriiPage({ params }: { params: Params }) {
  const { glava } = await params;
  if (!glavySoStranicey(RAZDELY_TEORII_7).some((g) => g.glava === glava)) notFound();
  return <Teoriya7 vkladka={VKLADKA} base={razdelBase(ZADANIE7.slug)} glava={glava} />;
}
