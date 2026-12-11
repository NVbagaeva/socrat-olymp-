import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Teoriya11 } from '@/components/tasks/zadanie11/Teoriya11';
import { nomerRazdela } from '@/content/struktura';
import { RAZDELY_TEORII_11 } from '@/content/teoriya11';
import { ZADANIE11 } from '@/content/zadanie11';
import { razdelBase } from '@/lib/paths';
import { glavySoStranicey, metaGlavyTeorii } from '@/lib/teoriya/glavy';

const VKLADKA = ZADANIE11.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';
const TEORIYA = `${razdelBase(ZADANIE11.slug)}/teoriya/`;

export function generateStaticParams() {
  return glavySoStranicey(RAZDELY_TEORII_11);
}
export const dynamicParams = false;

type Params = Promise<{ glava: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { glava } = await params;
  return metaGlavyTeorii({
    teoriya: TEORIYA,
    glavy: RAZDELY_TEORII_11,
    glava,
    nomer: nomerRazdela('tekstovye-zadachi'),
    tema: 'текстовые задачи',
  });
}

/** Глава теории своей страницей (первая — на вкладке «Теория»). */
export default async function GlavaTeoriiPage({ params }: { params: Params }) {
  const { glava } = await params;
  if (!glavySoStranicey(RAZDELY_TEORII_11).some((g) => g.glava === glava)) notFound();
  return <Teoriya11 vkladka={VKLADKA} base={razdelBase(ZADANIE11.slug)} glava={glava} />;
}
