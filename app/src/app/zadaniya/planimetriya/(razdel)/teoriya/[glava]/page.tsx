import type { Metadata } from 'next';
import { nomerRazdela } from '@/content/struktura';
import { notFound } from 'next/navigation';
import { RAZDELY_SPRAVOCHNIKA_1 } from '@/content/spravochnik1';
import { glava1Href, glavy1sostranicey } from '@/lib/planimetriya/teoriyaHref';
import { ogStranicy } from '@/lib/og';
import { Teoriya1 } from '../Teoriya1';

export function generateStaticParams() {
  return glavy1sostranicey();
}
export const dynamicParams = false;

type Params = Promise<{ glava: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { glava } = await params;
  const r = RAZDELY_SPRAVOCHNIKA_1.find((x) => x.id === glava);
  if (r === undefined) return {};
  const title = `${r.title} — справочник по планиметрии к заданию ${nomerRazdela('planimetriya')} ЕГЭ — Будет на ЕГЭ`;
  /* Только названия без формул: в описании формулу KaTeX не набрать, а
     «углы A и B» простым текстом ловит test:math-markup. */
  const bezFormul = r.temy.filter((t) => !t.title.includes('$'));
  const temy = bezFormul.slice(0, 4).map((t) => t.title.toLowerCase());
  const description = `Справочник к заданию №${nomerRazdela('planimetriya')} ЕГЭ профиль, раздел «${r.title}»: ${temy.join(', ')}${
    r.temy.length > temy.length ? ' и другое' : ''
  }. Определения, свойства, формулы и разборы задач.`;
  return {
    title,
    description,
    alternates: { canonical: glava1Href(r.id) },
    openGraph: ogStranicy(title, description),
  };
}

/** Раздел «Справочника по планиметрии» своей страницей (первый — на вкладке «Теория»). */
export default async function Glava1Page({ params }: { params: Params }) {
  const glava = (await params).glava;
  if (!RAZDELY_SPRAVOCHNIKA_1.some((r) => r.id === glava)) notFound();
  return <Teoriya1 glava={glava} />;
}
