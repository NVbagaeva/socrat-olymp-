'use client';

import dynamic from 'next/dynamic';

/** Отчёт собирается только в браузере: на сервере измерять нечего. */
const Diagnostika = dynamic(() => import('./Diagnostika').then((m) => m.Diagnostika), {
  ssr: false,
  loading: () => <p>Собираю отчёт…</p>,
});

export function DiagnostikaLoader() {
  return <Diagnostika />;
}
