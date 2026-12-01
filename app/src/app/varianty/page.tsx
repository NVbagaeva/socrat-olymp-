import type { Metadata } from 'next';
import { Posadochnaya } from '@/components/seo/Posadochnaya';
import { VARIANTY as T } from '@/content/seo/varianty';

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
};

/**
 * «Варианты ЕГЭ по профильной математике 2027» — текстовый хаб всех
 * вариантов (SEO-SEMANTIC.md, A1). Инструменты живут отдельно:
 * генератор — /variant/, решение онлайн — /variant/onlayn/; здесь —
 * что это, чем отличается, как выглядят листы и ответы на вопросы.
 */
export default function VariantyPage() {
  return (
    <Posadochnaya
      d={T}
      crumbs={[{ label: 'Главная', href: '/' }, { label: T.crumb }]}
      active="variant"
      id="vrt"
    />
  );
}
