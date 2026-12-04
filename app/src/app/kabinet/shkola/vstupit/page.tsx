import type { Metadata } from 'next';
import { AuthDisabled } from '@/components/auth/AuthDisabled';
import { AuthShell } from '@/components/auth/AuthShell';
import { VstupitScreen } from '@/components/shkoly/VstupitScreen';
import { VSTUPIT } from '@/content/shkoly';
import { AUTH_ENABLED } from '@/lib/auth/config';
import { SHKOLY_VKL } from '@/lib/shkoly/config';

export const metadata: Metadata = {
  title: VSTUPIT.title,
  robots: { index: false },
};

/** Ссылка из письма-приглашения в школьный кабинет: код — в ?k=. */
export default function Page() {
  if (!AUTH_ENABLED || !SHKOLY_VKL) return <AuthDisabled />;
  return (
    <AuthShell>
      <VstupitScreen />
    </AuthShell>
  );
}
