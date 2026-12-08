/**
 * Индекс банка базы для «Собрать вариант» (tipy.ts): только задания, у
 * которых в банке есть задачи. Собирается на сервере.
 */

import { tasksOf } from '@/content/tasks';
import { razdelBazy } from '@/lib/baza/razdely';
import type { IndeksBazy } from './tipy';

export function indeksBazy(): IndeksBazy {
  const zadaniya = tasksOf('base').flatMap((task) => {
    const r = razdelBazy(task.slug);
    const prototipy = r?.prototipy ?? [];
    if (r === undefined || prototipy.length === 0) return [];
    const gruppy = (r.gruppy ?? []).filter((g) => prototipy.some((p) => p.gruppa === g.id));
    return [
      {
        no: Number(task.no),
        slug: task.slug,
        nazvanie: task.name,
        korotko: task.shortTitle ?? task.name,
        gruppy: gruppy.map((g) => ({ id: g.id, nazvanie: g.nazvanie, znak: g.znak, ton: g.ton })),
        prototipy: prototipy.map((p) => ({ id: p.id, gruppa: p.gruppa, zadach: p.zadach })),
      },
    ];
  });
  return { zadaniya };
}
