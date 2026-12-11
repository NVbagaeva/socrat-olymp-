import type { Metadata } from 'next';
import { ProverkaTeorii } from '@/components/kartochki/ProverkaTeorii';
import { TeoriyaStereo } from '@/components/stereo/TeoriyaStereo';
import { GLAVY_3 } from '@/content/stereo/glavy';
import { kolodaNomera } from '@/content/kartochki';
import { razdelBase } from '@/lib/paths';
import '@/components/stereo/teoriya3-steklo.css';
import { stereoTitle, vkladkaStereo } from '@/content/stereo/zadaniya';
import { metaRazdela } from '@/lib/seoOpisanie';

const VKLADKA = vkladkaStereo('teoriya');

export const metadata: Metadata = metaRazdela(stereoTitle('3', VKLADKA));

/**
 * Вкладка «Теория» №3: первая глава, остальные — /teoriya/<глава>/
 * (lib/stereo/teoriyaHref.ts); «Содержание» рядом. Формулы — KaTeX на сборке.
 */
export default function Page() {
  return (
    <>
      <div className="z3-teo">
        <ProverkaTeorii
          task={3}
          href={`${razdelBase(3)}/kartochki/`}
          ids={kolodaNomera(3).kartochki.map((k) => k.id)}
        />
      </div>
      <TeoriyaStereo no="3" vkladka={VKLADKA} glava={GLAVY_3[0]?.id ?? ''} />
    </>
  );
}
