'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState, type ReactNode } from 'react';

const TaskPlayer = dynamic(() => import('./TaskPlayer'), {
  ssr: false,
  loading: () => <div className="lab-loading">Открываю задание…</div>,
});

/** Без параметров — галерея (она в статическом HTML), с ?task=/?t= — задание на холсте. */
export function TaskGate({ header, gallery }: { header: ReactNode; gallery: ReactNode }) {
  const [q, setQ] = useState<{ id?: string; code?: string } | null>(null);
  useEffect(() => {
    const s = new URLSearchParams(location.search);
    const id = s.get('task') ?? undefined;
    const code = s.get('t') ?? undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- адрес известен только в браузере (статическая выгрузка)
    if (id || code) setQ({ id, code });
  }, []);
  if (!q) return <div className="lab-page lab-page--gallery">{header}{gallery}</div>;
  return (
    <div className="lab-page">
      {header}
      <TaskPlayer id={q.id} code={q.code} />
    </div>
  );
}
