import type { Metadata } from 'next';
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

/** Название карточки без TeX: «$30^\circ$» → «30°». */
const bezTex = (s: string) =>
  s.replace(/\$([^$]*)\$/g, (_, f: string) => f.replace(/\^\\circ/g, '°').replace(/\\/g, ''));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { glava } = await params;
  const r = RAZDELY_SPRAVOCHNIKA_1.find((x) => x.id === glava);
  if (r === undefined) return {};
  const title = `${r.title} — справочник по планиметрии к заданию 1 ЕГЭ — Будет на ЕГЭ`;
  const temy = r.temy.slice(0, 4).map((t) => bezTex(t.title).toLowerCase());
  const description = `Справочник к заданию №1 ЕГЭ профиль, раздел «${r.title}»: ${temy.join(', ')}${
    r.temy.length > 4 ? ' и другое' : ''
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
