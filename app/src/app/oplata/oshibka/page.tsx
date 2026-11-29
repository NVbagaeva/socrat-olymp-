import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/AuthShell';
import { OplataNeudacha } from '@/components/tarify/Oplata';
import { OPLATA } from '@/content/oplata';

export const metadata: Metadata = { title: OPLATA.meta.title, robots: { index: false } };

/** Возврат из Robokassa, если оплата не прошла или её отменили. */
export default function Page() {
  return (
    <AuthShell>
      <OplataNeudacha />
    </AuthShell>
  );
}
