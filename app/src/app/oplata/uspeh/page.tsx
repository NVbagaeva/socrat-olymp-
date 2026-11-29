import type { Metadata } from 'next';
import { AuthDisabled } from '@/components/auth/AuthDisabled';
import { AuthShell } from '@/components/auth/AuthShell';
import { OplataUspeh } from '@/components/tarify/Oplata';
import { OPLATA } from '@/content/oplata';
import { AUTH_ENABLED } from '@/lib/auth/config';

export const metadata: Metadata = { title: OPLATA.meta.title, robots: { index: false } };

/** Возврат из Robokassa после оплаты: /oplata/uspeh/?InvId=… */
export default function Page() {
  if (!AUTH_ENABLED) return <AuthDisabled />;
  return (
    <AuthShell>
      <OplataUspeh />
    </AuthShell>
  );
}
