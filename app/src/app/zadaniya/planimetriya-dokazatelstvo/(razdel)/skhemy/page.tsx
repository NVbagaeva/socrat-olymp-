import type { Metadata } from 'next';
import { SkhemyVkladka18 } from '@/components/zadanie18/SkhemyVkladka18';
import { vkladka18, zadanie18Title } from '@/content/zadanie18';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(zadanie18Title(vkladka18('skhemy')));

/** Вкладка «Ключевые схемы»: вводная плашка и список схем. Страницы схем — skhemy/[skhema]/. */
export default function Skhemy18Tab() {
  return <SkhemyVkladka18 />;
}
