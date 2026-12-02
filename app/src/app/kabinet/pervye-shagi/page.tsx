import type { Metadata } from 'next';
import { AuthDisabled } from '@/components/auth/AuthDisabled';
import { SiteFooter, SiteHeader } from '@/components/layout';
import { PervyeShagi } from '@/components/pervyeShagi/PervyeShagi';
import { PERVYE_SHAGI } from '@/content/pervyeShagi';
import { AUTH_ENABLED } from '@/lib/auth/config';

export const metadata: Metadata = {
  title: `${PERVYE_SHAGI.title} — Будет на ЕГЭ`,
  robots: { index: false },
};

/** Сразу после регистрации: три карточки «что делать первым». */
export default function Page() {
  if (!AUTH_ENABLED) return <AuthDisabled />;
  return (
    <>
      <SiteHeader />
      <main>
        <PervyeShagi />
      </main>
      <SiteFooter />
    </>
  );
}
