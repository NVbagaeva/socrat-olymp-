import type { Metadata } from 'next';
import { Repetitory10 } from '@/components/tasks/zadanie10/Repetitory10';
import { ZADANIE10, zadanie10Title } from '@/content/zadanie10';
import { kodNaSayte, PROTOTYPES } from '@/lib/zadanie10/prototypes';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(zadanie10Title('Для репетиторов'));

export default function Repetitory10Tab() {
  const nazvaniya = Object.fromEntries(
    PROTOTYPES.map((p) => [p.id, `${kodNaSayte(p.id)} ${p.title}`]),
  );
  return <Repetitory10 base={`${razdelBase(ZADANIE10.slug)}`} nazvaniya={nazvaniya} />;
}
