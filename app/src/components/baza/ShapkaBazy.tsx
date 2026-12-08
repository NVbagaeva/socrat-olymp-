import { Breadcrumbs } from '@/components/ui';
import { EtoZheV } from '@/components/level/EtoZheV';
import { KoltsoVid } from '@/components/tasks/shapka/KoltsoProgressa';
import { ShapkaKarkas } from '@/components/tasks/shapka/ShapkaKarkas';
import { ZhivayaKartinka } from '@/components/tasks/shapka/ZhivayaKartinka';
import { ZvezdaIkonka } from '@/components/tasks/stsena';
import { BAZA_TEXT, pasport } from '@/content/baza/razdely';
import { SHAPKA_BAZY_TEKSTY as TB, shapkaBazy } from '@/content/baza/shapki';
import { SHAPKA_TEKSTY as T } from '@/content/shapki';
import { bankPageOf, type ExamTask } from '@/content/tasks';
import { withVersion } from '@/lib/assetUrl';
import { razdelBazy } from '@/lib/baza/razdely';
import { levelInfo } from '@/lib/level';
import { KoltsoBazy } from './KoltsoBazy';
import '@/components/tasks/steklo/steklo.css';
import '@/components/tasks/shapka/shapka.css';

/* Картинки шапок — в своей таблице версий, как у SectionHeader. */
let versii: Record<string, string> | null = null;
function sVersiey(src: string): string {
  versii ??= JSON.parse(process.env.SHAPKI_ASSET_VERSIONS ?? '{}') as Record<string, string>;
  return withVersion(src, versii);
}

/**
 * Шапка задания базы — та же, что у разделов профиля (SectionHeader):
 * крошки, «Задание №N. Название», чипы, описание, «Это же в профиле»;
 * справа стеклянная плашка задания в кольце прогресса. По первому
 * касанию картинка оживает: где у профиля есть чертёж той же
 * композиции — он, иначе картинка поворачивается и покачивается
 * (content/baza/shapki.ts).
 */
export function ShapkaBazy({ task }: { task: ExamTask }) {
  const nomer = Number(task.no);
  const s = shapkaBazy(task.no, task.name);
  const title = T.zagolovok(nomer, task.name);
  const korotko =
    task.shortTitle === undefined || task.name.length <= 24
      ? null
      : T.zagolovok(nomer, task.shortTitle);
  const razdel = razdelBazy(task.slug);
  const tipy = (razdel?.prototipy ?? []).map((p) => p.id);
  const opornye = (razdel?.opornye ?? []).flatMap((n) =>
    n.bloki.flatMap((b) => b.zadachi.map((z) => z.id)),
  );
  const kartinka = (
    <ZhivayaKartinka
      {...(s.kod === undefined ? {} : { kod: s.kod })}
      src560={sVersiey(s.src560)}
      src280={sVersiey(s.src280)}
      alt={`${title}: стеклянная иллюстрация`}
      label={s.opisanie}
      podskazka={s.podskazka}
      vid={s.vid}
      obyomnaya={s.obyomnaya}
    />
  );
  const soon = task.status !== 'ready';

  return (
    <>
      <Breadcrumbs
        className="shapka-crumbs"
        items={[
          { label: T.krohi.glavnaya, href: levelInfo('base').home },
          { label: T.krohi.bank, href: bankPageOf('base').href },
          { label: `№${nomer}`, poisk: T.krohaPoisk(nomer, task.name) },
        ]}
      />
      <ShapkaKarkas
        razdel={`baza-${task.slug}`}
        title={title}
        korotko={korotko}
        media={
          razdel?.prototipy === undefined ? (
            <KoltsoVid op={null} tr={null} videl={`budetege:shapka:proyden:baza-${task.slug}`}>
              {kartinka}
            </KoltsoVid>
          ) : (
            <KoltsoBazy slug={task.slug} tipy={tipy} opornye={opornye}>
              {kartinka}
            </KoltsoBazy>
          )
        }
      >
        <ul className="shapka__chipy">
          <li className="shapka__chip shapka__chip--uroven">{TB.uroven}</li>
          <li className="shapka__chip shapka__chip--warm">
            <span className="shapka__chip-ik" aria-hidden="true">
              <ZvezdaIkonka />
            </span>
            {TB.ball}
          </li>
          {soon ? <li className="shapka__chip">{BAZA_TEXT.badgeSoon}</li> : null}
        </ul>
        <p className="shapka__lead">{pasport(task.slug).lead}</p>
        <EtoZheV level="base" slug={task.slug} />
      </ShapkaKarkas>
    </>
  );
}
