import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/AuthShell';
import { AdminPolzovateli } from '@/components/admin/polzovateli/AdminPolzovateli';
import { POLZOVATELI } from '@/content/polzovateli';

export const metadata: Metadata = {
  title: `${POLZOVATELI.title} — Будет на ЕГЭ`,
  robots: { index: false, follow: false },
};

/** Все зарегистрированные и их последний заход. Данные отдаёт база и только администратору. */
export default function Page() {
  return (
    <AuthShell wide>
      <AdminPolzovateli />
    </AuthShell>
  );
}
