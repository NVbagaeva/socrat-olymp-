import type { Metadata } from 'next';
import { KlyuchevyeMetody } from '@/components/tasks/veroyatnost/KlyuchevyeMetody';
import { veroyatnostTitle, vkladka } from '@/content/veroyatnost';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(veroyatnostTitle('5', vkladka('5', 'metody')));

/**
 * Вкладка «Ключевые методы решения» задания №5: десять методов автора
 * карточками, каждая открывает модалку метода. Тот же компонент, что у
 * задания №4, — с составом методов задания №5.
 */
export default function Metody5Tab() {
  return <KlyuchevyeMetody zadanie={5} />;
}
