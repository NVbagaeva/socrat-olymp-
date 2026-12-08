'use client';

import { useSearchParams } from 'next/navigation';
import { ShapkaRazdela } from '@/components/tasks/ShapkaRazdela';
import { VARIANT_HREF, VARIANT_SCREEN } from '@/content/variant';
import { ONLINE_TEXT as T } from '@/content/variantOnline/text';
import { POV_SCREEN } from '@/content/povyshennye';
import { VARIANT_BAZY } from '@/content/baza/variant';
import { levelInfo } from '@/lib/level';
import { naborHref, naborRazdela, naborRazdelTitle, naborVersiya } from '@/lib/povyshennye/razdely';

/** Шапка «Решать онлайн» по умолчанию — раздел «Собрать вариант» (у базы — «Вариант базы»). */
export function ShapkaReshatObshchaya({ baza = false }: { baza?: boolean } = {}) {
  const base = levelInfo('base');
  return (
    <ShapkaRazdela
      crumbs={[
        { label: VARIANT_SCREEN.crumbs.home, href: baza ? base.home : '/' },
        baza
          ? { label: VARIANT_BAZY.title, href: base.variant }
          : { label: VARIANT_SCREEN.title, href: VARIANT_HREF },
        { label: T.panel.title },
      ]}
      title={T.panel.title}
    />
  );
}

/**
 * Шапка страницы решения: у версии раздела повышенной сложности —
 * крошки раздела и «Вариант 7.3», у партии «Собрать вариант» — как было.
 * Код в адресе, страница статическая — шапка решается в браузере.
 */
export function ShapkaReshat() {
  const q = useSearchParams();
  const nabor = naborRazdela(q.get('kod') ?? '');
  const v = Number(q.get('v') ?? '1');
  if (nabor === null || !Number.isInteger(v) || v < 1) return <ShapkaReshatObshchaya />;
  const label = naborVersiya(nabor, v);
  return (
    <ShapkaRazdela
      crumbs={[
        { label: POV_SCREEN.crumbs.home, href: '/' },
        { label: naborRazdelTitle(nabor), href: naborHref(nabor) },
        { label },
      ]}
      title={label}
    />
  );
}
