import type { Metadata } from 'next';
import { VoronkaScreen } from '@/components/admin/VoronkaScreen';
import { VORONKA } from '@/content/voronka';

export const metadata: Metadata = {
  title: `${VORONKA.title} — Будет на ЕГЭ`,
  robots: { index: false, follow: false },
};

/**
 * Воронка продаж для владельца (docs/voronka-analitika.md). Страница
 * статическая и пустая: цифры отдаёт база и только администратору.
 */
export default function Page() {
  return (
    <main>
      <VoronkaScreen />
    </main>
  );
}
