import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/AuthShell';
import { AdminShkoly } from '@/components/shkoly/AdminShkoly';
import { ADMIN_SHKOLY } from '@/content/shkoly';

export const metadata: Metadata = {
  title: `${ADMIN_SHKOLY.title} — Будет на ЕГЭ`,
  robots: { index: false, follow: false },
};

/** Заявки школ для владельца (docs/shkoly.md). Данные отдаёт база и только администратору. */
export default function Page() {
  return (
    <AuthShell wide>
      <AdminShkoly />
    </AuthShell>
  );
}
