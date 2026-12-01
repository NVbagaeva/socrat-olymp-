import type { Metadata } from 'next';
import { StubPage } from '@/components/layout/StubPage';
import { ZAGLUSHKA_ROBOTS } from '@/lib/seo';

const TITLE = 'Мои задания';

export const metadata: Metadata = {
  title: `${TITLE} — Будет на ЕГЭ`,
  robots: ZAGLUSHKA_ROBOTS,
};

export default function Page() {
  return <StubPage title={TITLE} active="my-tasks" />;
}
