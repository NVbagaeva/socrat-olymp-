import type { Metadata } from 'next';
import { Shapka } from '@/components/layout/Shapka';
import { labHref } from '@/lab/paths';
import { LabLoader } from '@/lab/ui/LabLoader';
import { LAB_META } from '@/lab/meta';
import './lab-page.css';

export const metadata: Metadata = LAB_META.lab;

/**
 * Математическая лаборатория. Страница — только оболочка: весь код
 * холста грузится отдельным чанком на клиенте (LabLoader, next/dynamic),
 * остальные страницы сайта его не тянут.
 */
export default function LabPage() {
  return (
    <div className="lab-page">
      <Shapka currentHref={labHref()} />
      <h1 className="lab-sr">Математическая лаборатория</h1>
      <LabLoader />
    </div>
  );
}
