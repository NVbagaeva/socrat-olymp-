import type { Metadata } from 'next';
import { AuthDisabled } from '@/components/auth/AuthDisabled';
import { AuthShell } from '@/components/auth/AuthShell';
import { Oplata } from '@/components/tarify/Oplata';
import { OPLATA } from '@/content/oplata';
import { AUTH_ENABLED } from '@/lib/auth/config';

export const metadata: Metadata = { title: OPLATA.meta.title, robots: { index: false } };

/** Оплата тарифа: /oplata/?srok=d30|ege (docs/tarify-oplata.md). */
export default function Page() {
  if (!AUTH_ENABLED) return <AuthDisabled />;
  return (
    <AuthShell>
      <Oplata />
    </AuthShell>
  );
}
