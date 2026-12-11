import type { Metadata } from 'next';

/* Витрины дизайн-системы — служебные: robots.txt закрывает /styleguide/
   от обхода, а по внешней ссылке страница всё равно могла попасть в
   индекс. noindex — на всех вложенных страницах сразу. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function StyleguideLayout({ children }: { children: React.ReactNode }) {
  return children;
}
