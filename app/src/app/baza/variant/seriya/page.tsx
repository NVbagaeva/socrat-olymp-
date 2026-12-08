import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ShapkaRazdela } from '@/components/tasks/ShapkaRazdela';
import { SeriyaPage } from '@/components/variant/online/SeriyaPage';
import '@/components/variant/sectionStyles';
import '@/components/tasks/card/problem-card.css';
import '@/components/variant/variant.css';
import '@/components/variant/online/online.css';
import '@/components/baza/generatorBazy.css';
import '@/components/baza/sootvetstvie.css';
import { VARIANT_BAZY } from '@/content/baza/variant';
import { VARIANT_SCREEN } from '@/content/variant';
import { ONLINE_TEXT as T } from '@/content/variantOnline/text';
import { levelInfo } from '@/lib/level';

export const metadata: Metadata = {
  title: `${T.seriya.title} — Будет на ЕГЭ`,
  robots: { index: false },
};

/** Серия вариантов базы для ученика: тот же экран, что у профиля, меню и крошки — базы. */
export default function Page() {
  const base = levelInfo('base');
  return (
    <AppShell active="variant" level="base">
      <main className="app-main">
        <ShapkaRazdela
          crumbs={[
            { label: VARIANT_SCREEN.crumbs.home, href: base.home },
            { label: VARIANT_BAZY.title, href: base.variant },
            { label: T.seriya.title },
          ]}
          title={T.seriya.title}
        />
        <Suspense fallback={null}>
          <SeriyaPage />
        </Suspense>
      </main>
    </AppShell>
  );
}
