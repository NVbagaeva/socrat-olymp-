import type { Metadata } from 'next';
import { LabLoader } from '@/lab/ui/LabLoader';
import { LAB_META } from '@/lab/meta';
import '../lab-page.css';

export const metadata: Metadata = LAB_META.embed;

/** Встраивание: /lab/embed/?board=… — чертёж только для просмотра, без шапки. */
export default function LabEmbedPage() {
  return (
    <div className="lab-page lab-page--embed">
      <LabLoader variant="embed" />
    </div>
  );
}
