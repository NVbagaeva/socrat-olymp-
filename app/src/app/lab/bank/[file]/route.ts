import { tasks, tasksOf } from '@/content/tasks';
import { scopeBazy } from '@/lib/baza/generatorBazy';
import {
  dannyeGeneratoraBazy,
  dannyeGeneratorov,
  slugiBazySGeneratorom,
  type IdProfilya,
} from '@/lib/dannyeGeneratorov';
import type { NomerBanka } from '@/lab/bank/types';

export const dynamic = 'force-static';
export const dynamicParams = false;

/**
 * Банк задач для онлайн-доски — те же данные, что у вкладок
 * «Генератор» (lib/dannyeGeneratorov.ts):
 *   /lab/bank/katalog.json — номера профиля и базы с генератором и номера
 *                            профиля без него (pozzhe: «появится позже»);
 *   /lab/bank/<id>.json    — данные одного номера; доска качает файл,
 *                            только когда номер открыли в окне выбора.
 */

const ID_PROFILYA = Object.keys(dannyeGeneratorov) as IdProfilya[];

const estGenerator = (hranenie: number) => ID_PROFILYA.includes(`p${hranenie}` as IdProfilya);

function katalog(): NomerBanka[] {
  /* Номера без генератора — тоже в каталоге, приглушёнными: иначе в окне
     выбора выглядит как дыра (docs/math-lab/BANK-NA-DOSKE.md, п. 7). */
  const profil = tasks.map<NomerBanka>((t) => ({
    id: `p${t.hranenie}`,
    uroven: 'profil',
    nomer: String(Number(t.no)),
    nazvanie: t.name,
    scope: String(t.hranenie),
    ...(estGenerator(t.hranenie) ? {} : { pozzhe: true as const }),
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
  return ['katalog', ...katalog().filter((n) => !n.pozzhe).map((n) => n.id)].map((id) => ({
    file: `${id}.json`,
  }));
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
