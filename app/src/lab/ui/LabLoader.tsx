'use client';

import dynamic from 'next/dynamic';
import type { LabAppProps } from './LabApp';

/** Весь код лаборатории — отдельным чанком, только в браузере. */
const LabApp = dynamic(() => import('./LabApp'), {
  ssr: false,
  loading: () => <div className="lab-loading">Открываю лабораторию…</div>,
});

export function LabLoader(props: LabAppProps) {
  return <LabApp {...props} />;
}
