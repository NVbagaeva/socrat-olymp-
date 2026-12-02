import type { Metadata } from 'next';
import { Posadochnaya } from '@/components/seo/Posadochnaya';
import { UCHITELYU as T } from '@/content/seo/uchitelyu';

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
};

/**
 * «Материалы для учителя математики к ЕГЭ» — посадочная кластера A6
 * (SEO-SEMANTIC.md), главная для платящей аудитории. Раньше здесь была
 * заглушка «Раздел в разработке» под noindex.
 */
export default function Page() {
  return (
    <Posadochnaya
      d={T}
      crumbs={[{ label: 'Главная', href: '/' }, { label: T.crumb }]}
      active="teacher"
      id="uch"
      lid="dlya-uchitelya"
    />
  );
}
