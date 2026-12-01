import type { Metadata } from 'next';
import { Posadochnaya } from '@/components/seo/Posadochnaya';
import { VARIANTY, VARIANTY_HREF, VARIANTY_ONLAYN as T } from '@/content/seo/varianty';

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
};

/**
 * «Решать варианты ЕГЭ по математике онлайн» — посадочная кластера A4
 * (SEO-SEMANTIC.md). Сам старт решения — /variant/onlayn/: туда ведёт
 * кнопка, а эта страница объясняет режимы, баллы и отвечает на вопросы.
 */
export default function VariantyOnlaynPage() {
  return (
    <Posadochnaya
      d={T}
      crumbs={[
        { label: 'Главная', href: '/' },
        { label: VARIANTY.crumb, href: VARIANTY_HREF },
        { label: T.crumb },
      ]}
      active="variant"
      id="vrt-onl"
    />
  );
}
