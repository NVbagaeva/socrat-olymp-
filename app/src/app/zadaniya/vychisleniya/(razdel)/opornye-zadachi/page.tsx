import type { Metadata } from 'next';
import { Podgotovka8List } from '@/components/tasks/vychisleniya/Podgotovka8List';
import { Podgotovka8Shell } from '@/components/tasks/vychisleniya/Podgotovka8Shell';
import { OPORNYE } from '@/content/opornye';
import { vychisleniyaTitle } from '@/content/vychisleniya';
import { prepPool } from '@/lib/vychisleniya/prep/pool';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(vychisleniyaTitle(OPORNYE.title));

/** Список блоков подготовки задания №8. */
export default function Podgotovka8Page() {
  const base = `${razdelBase(8)}`;
  return (
    <Podgotovka8Shell base={base} active="all">
      <Podgotovka8List blocks={prepPool()} listHref={`${base}/${OPORNYE.tail}`} />
    </Podgotovka8Shell>
  );
}
