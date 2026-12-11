/**
 * Теория по главам: первая открытая глава — на самой вкладке
 * «Теория» (/teoriya/), остальные — /teoriya/<глава>/. Одной страницей
 * теория весила больше 2 МБ, а поисковик читает только первые 2 МБ.
 */

import type { Metadata } from 'next';
import KARTA_YAKOREY from '@/content/teoriya-yakorya-glav.json';
import { ogStranicy } from '@/lib/og';

/* Якорь пункта → его глава: старые ссылки /teoriya/#<пункт> оболочка
   переводит на страницу главы. Карту собирает scripts/yakorya-glav.mjs. */
const YAKORYA: Record<string, Record<string, string>> = KARTA_YAKOREY;

export type GlavaTeorii = { id: string; title: string; skoro?: boolean };

/** Открытые главы (у «Скоро» своей страницы нет). */
function otkrytye(glavy: readonly GlavaTeorii[]): GlavaTeorii[] {
  return glavy.filter((g) => !g.skoro);
}

/** Адрес главы; teoriya — адрес вкладки «Теория» со слэшем на конце. */
export function glavaHref(teoriya: string, glavy: readonly GlavaTeorii[], id: string): string {
  return id === otkrytye(glavy)[0]?.id ? teoriya : `${teoriya}${id}/`;
}

/** Главы со своей страницей — для generateStaticParams. */
export function glavySoStranicey(glavy: readonly GlavaTeorii[]): { glava: string }[] {
  return otkrytye(glavy)
    .slice(1)
    .map((g) => ({ glava: g.id }));
}

/** Режим «по главам» оболочки TeoriyaShell для главы glava (нет — первая). */
export function poGlavamTeorii(
  teoriya: string,
  glavy: readonly GlavaTeorii[],
  glava?: string,
  yakorya?: Record<string, string>,
) {
  const tekushchaya = glava ?? otkrytye(glavy)[0]?.id ?? '';
  const hrefs = Object.fromEntries(
    otkrytye(glavy).map((g) => [g.id, glavaHref(teoriya, glavy, g.id)]),
  );
  const vse = { ...YAKORYA[teoriya], ...yakorya };
  return { tekushchaya, hrefs, ...(Object.keys(vse).length === 0 ? {} : { yakorya: vse }) };
}

/** Тела только текущей главы: оболочка клиентская, пропсы уходят в страницу. */
export function telaGlavy<T>(tela: Record<string, T>, tekushchaya: string): Record<string, T> {
  return tekushchaya in tela ? { [tekushchaya]: tela[tekushchaya] as T } : {};
}

/** Заголовок и описание страницы главы (без формул: TeX в тексте не пишем). */
export function metaGlavyTeorii(opts: {
  teoriya: string;
  glavy: readonly GlavaTeorii[];
  glava: string;
  nomer: number;
  tema: string;
}): Metadata {
  const spisok = otkrytye(opts.glavy);
  const i = spisok.findIndex((g) => g.id === opts.glava);
  const g = spisok[i];
  if (g === undefined) return {};
  const imya = g.title.includes('$') ? `Глава ${i + 1}` : g.title.replace(/\s+/g, ' ').trim();
  const title = `${imya} — теория к заданию ${opts.nomer} ЕГЭ — Будет на ЕГЭ`;
  const description = `Теория к заданию №${opts.nomer} ЕГЭ профиль (${opts.tema}), глава ${i + 1} из ${spisok.length}: «${imya}». Правила, формулы и разобранные примеры по шагам.`;
  return {
    title,
    description,
    alternates: { canonical: glavaHref(opts.teoriya, opts.glavy, g.id) },
    openGraph: ogStranicy(title, description),
  };
}
