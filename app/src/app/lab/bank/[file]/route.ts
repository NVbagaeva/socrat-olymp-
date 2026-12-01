import { tasks, tasksOf } from '@/content/tasks';
import { scopeBazy } from '@/lib/baza/generatorBazy';
import {
  dannyeGeneratoraBazy,
  dannyeGeneratorov,
  slugiBazySGeneratorom,
  type IdProfilya,
} from '@/lib/generator/dannyeGeneratorov';
import type { NomerBanka } from '@/lab/bank/types';

export const dynamic = 'force-static';
export const dynamicParams = false;

/**
 * Банк задач для онлайн-доски — те же данные, что у вкладок
 * «Генератор» (lib/generator/dannyeGeneratorov.ts):
 *   /lab/bank/katalog.json — номера профиля и базы с генератором;
 *   /lab/bank/<id>.json    — данные одного номера; доска качает файл,
 *                            только когда номер открыли в окне выбора.
 */

const ID_PROFILYA = Object.keys(dannyeGeneratorov) as IdProfilya[];

function katalog(): NomerBanka[] {
  const profil = tasks
    .filter((t) => ID_PROFILYA.includes(`p${t.hranenie}` as IdProfilya))
    .map<NomerBanka>((t) => ({
      id: `p${t.hranenie}`,
      uroven: 'profil',
      nomer: String(Number(t.no)),
      nazvanie: t.name,
      scope: String(t.hranenie),
    }));
  const slugi = new Set(slugiBazySGeneratorom());
  const baza = tasksOf('base')
    .filter((t) => slugi.has(t.slug))
    .map<NomerBanka>((t) => ({
      id: `b-${t.slug}`,
      uroven: 'baza',
      nomer: String(Number(t.no)),
      nazvanie: t.name,
      scope: scopeBazy(t.slug),
    }));
  const poNomeru = (a: NomerBanka, b: NomerBanka) => Number(a.nomer) - Number(b.nomer);
  return [...profil.sort(poNomeru), ...baza.sort(poNomeru)];
}

export function generateStaticParams() {
  return ['katalog', ...katalog().map((n) => n.id)].map((id) => ({ file: `${id}.json` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const id = (await params).file.replace(/\.json$/, '');
  if (id === 'katalog') return Response.json(katalog());
  if (id.startsWith('b-')) {
    const d = dannyeGeneratoraBazy(id.slice(2));
    return d === null ? new Response('Not found', { status: 404 }) : Response.json(d);
  }
  const f = dannyeGeneratorov[id as IdProfilya];
  return f === undefined ? new Response('Not found', { status: 404 }) : Response.json(f());
}
