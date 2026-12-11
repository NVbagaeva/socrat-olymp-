import '@/components/tasks/teoriya/teoriya-steklo.css';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Teoriya9 } from '@/components/tasks/proizvodnaya/Teoriya9';
import { nomerRazdela } from '@/content/struktura';
import { RAZDELY_TEORII_9 } from '@/content/theoryProizvodnaya';
import { PROIZVODNAYA } from '@/content/proizvodnaya';
import { razdelBase } from '@/lib/paths';
import { glavySoStranicey, metaGlavyTeorii } from '@/lib/teoriya/glavy';

const VKLADKA = PROIZVODNAYA.tabs.find((tab) => tab.id === 'teoriya')?.label ?? 'Теория';
const TEORIYA = `${razdelBase(PROIZVODNAYA.slug)}/teoriya/`;

export function generateStaticParams() {
  return glavySoStranicey(RAZDELY_TEORII_9);
}
export const dynamicParams = false;

type Params = Promise<{ glava: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { glava } = await params;
  return metaGlavyTeorii({
    teoriya: TEORIYA,
    glavy: RAZDELY_TEORII_9,
    glava,
    nomer: nomerRazdela('proizvodnaya'),
    tema: 'производная и первообразная',
  });
}

/** Глава теории своей страницей (первая — на вкладке «Теория»). */
export default async function GlavaTeoriiPage({ params }: { params: Params }) {
  const { glava } = await params;
  if (!glavySoStranicey(RAZDELY_TEORII_9).some((g) => g.glava === glava)) notFound();
  return (
    <div className="teor-steklo z9-teor-steklo">
      <Teoriya9 vkladka={VKLADKA} glava={glava} />
    </div>
  );
}
