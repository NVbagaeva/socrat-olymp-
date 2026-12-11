import type { Metadata } from 'next';
import { glavaStereoHref } from '@/lib/stereo/teoriyaHref';
import { notFound } from 'next/navigation';
import { Chertezh3d } from '@/components/stereo/Chertezh3d';
import { OpornyeStereoScreen } from '@/components/stereo/opornye/OpornyeStereoScreen';
import { OpornyeStereoShell } from '@/components/stereo/opornye/OpornyeStereoShell';
import { GLAVY_3 } from '@/content/stereo/glavy';
import { BLOKI3_NAZVANIYA } from '@/content/zadanie3/navyki';
import { STEREO, stereoTitle } from '@/content/stereo/zadaniya';
import { BLOKI_3, blokBySlug, zadachiBloka } from '@/lib/stereo/opornye3/bloki';
import { sealZadacha } from '@/lib/stereo/opornye3/seal';
import { sealText } from '@/lib/stereo/opornye3/secret';
import { renderSolid } from '@/lib/solid/render';
import { razdelBase } from '@/lib/paths';
import '../../../../grafiki-funkciy/[type]/prep.css';
import '@/components/tasks/zadanie3/zadanie3.css';
import '@/components/tasks/steklo/steklo.css';
import { metaRazdela } from '@/lib/seoOpisanie';

/* Статический экспорт: страницы только у написанных блоков. */
export function generateStaticParams() {
  return BLOKI_3.filter((b) => b.gotov).map((b) => ({ blok: b.slug }));
}
export const dynamicParams = false;

type Params = Promise<{ blok: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { blok } = await params;
  const found = blokBySlug(blok);
  return metaRazdela(
    stereoTitle(
      '3',
      found === undefined ? 'Опорные задачи' : (BLOKI3_NAZVANIYA[found.slug] ?? found.nazvanie),
    ),
  );
}

/**
 * Блок опорных задач №3: десять задач в закрытом виде — условие и
 * чертёж открыто, ответ отпечатком, подсказки и разбор закрыты.
 */
export default async function Page({ params }: { params: Params }) {
  const { blok } = await params;
  const found = blokBySlug(blok);
  if (found === undefined || !found.gotov) {
    notFound();
  }
  const base = `${razdelBase(STEREO['3'].slug)}`;
  const zadachi = zadachiBloka(found.id);
  return (
    <OpornyeStereoShell
      title={BLOKI3_NAZVANIYA[found.slug] ?? found.nazvanie}
      listHref={`${base}/opornye-zadachi/`}
      vBloke
    >
      <OpornyeStereoScreen
        blokId={found.id}
        no={found.no}
        title={BLOKI3_NAZVANIYA[found.slug] ?? found.nazvanie}
        tasks={zadachi.map((z, i) => ({
          ...sealZadacha(z, i + 1),
          /* Ответ для «В домашку» учителя (этап 4д): закрыт ключом задачи, как разбор. */
          ...(z.vid === 'chislo' ? { otvet: sealText(z.otvet, `${z.id}|otvet`) } : {}),
        }))}
        risunki={zadachi.map((z) =>
          z.vid === 'nazhmi' ? null : <Chertezh3d key={z.id} model={z.model} tema="ekran" />,
        )}
        miniatyury={zadachi.map((z) => renderSolid(z.model, { tema: 'ekran', bezPodpisey: true }))}
        listHref={`${base}/opornye-zadachi/`}
        teoriyaHref={glavaStereoHref('3', found.glava)}
        glava={GLAVY_3.find((g) => g.id === found.glava)?.title ?? ''}
        trenazherHref={`${base}/trenazher/`}
      />
    </OpornyeStereoShell>
  );
}
