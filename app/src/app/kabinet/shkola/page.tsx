import type { Metadata } from 'next';
import { AuthDisabled } from '@/components/auth/AuthDisabled';
import { AuthShell } from '@/components/auth/AuthShell';
import { ShkolaScreen } from '@/components/shkoly/ShkolaScreen';
import { SHKOLA } from '@/content/shkoly';
import { AUTH_ENABLED } from '@/lib/auth/config';
import { SHKOLY_VKL } from '@/lib/shkoly/config';

export const metadata: Metadata = {
  title: SHKOLA.title,
  robots: { index: false },
};

/** Школьный кабинет (docs/shkoly.md). */
export default function Page() {
  if (!AUTH_ENABLED || !SHKOLY_VKL) return <AuthDisabled />;
  return (
    <AuthShell wide>
      <ShkolaScreen />
    </AuthShell>
  );
}
