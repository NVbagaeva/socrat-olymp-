import type { Metadata } from 'next';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { SeoTekstBlok } from '@/components/seo/SeoTekst';
import '@/components/seo/seo-tekst.css';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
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
    <AppShell active="variant">
      <main className="app-main">
        <Breadcrumbs
          items={[
            { label: 'Главная', href: '/' },
            { label: VARIANTY.crumb, href: VARIANTY_HREF },
            { label: T.crumb },
          ]}
        />
        <header>
          <h1 className="t-h1">{T.h1}</h1>
          <p className="vrt-geroy__lead">{T.lead}</p>
          <div className="vrt-knopki">
            <Link className="btn btn--primary" href={T.knopka.href}>
              {T.knopka.label}
            </Link>
          </div>
        </header>
        <SeoTekstBlok tekst={T.tekst} id="vrt-onl" />
      </main>
    </AppShell>
  );
}
