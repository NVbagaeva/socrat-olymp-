import type { Metadata } from 'next';
import { AuthDisabled } from '@/components/auth/AuthDisabled';
import { SiteFooter, SiteHeader } from '@/components/layout';
import { MasterVarianta } from '@/components/pervyeShagi/MasterVarianta';
import { MASTER } from '@/content/pervyyShag';
import { AUTH_ENABLED } from '@/lib/auth/config';

export const metadata: Metadata = {
  title: `${MASTER.title} — Будет на ЕГЭ`,
  robots: { index: false },
};

/** Учитель сразу после регистрации: мастер в три шага (docs/pervye-minuty.md). */
export default function Page() {
  if (!AUTH_ENABLED) return <AuthDisabled />;
  return (
    <>
      <SiteHeader />
      <main>
        <MasterVarianta />
      </main>
      <SiteFooter />
    </>
  );
}
