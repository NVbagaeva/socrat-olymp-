import { Badge } from '@/components/ui';
import { Tex } from '@/components/ui/Tex';
import { BallPlashka } from '@/components/chast2/BallPlashka';
import { TeoriyaShell } from '@/components/tasks/teoriya/TeoriyaShell';
import { VkladkiGlavy16 } from '@/components/zadanie16/VkladkiGlavy16';
import { Kartochka } from '@/components/zadanie19/Chasti19';
import { GLAVY_20, type Glava20, type Zadacha20 } from '@/content/teoriya20';
import { BLOKI_20, PROGRESS_20, UROVNI_20 } from '@/content/zadanie20';
import { TEORIYA_TAIL } from '@/lib/paths-teoriya';
import { zadachaView20 } from './vid20';
import { SpisokZadach20 } from './SpisokZadach20';

/** Абзацы с формулами. */
function Abzacy({ text, className }: { text: readonly string[]; className?: string }) {
  return (
    <>
      {text.map((t) => (
        <p className={className ?? 'z16-card__text'} key={t}>
          <Tex text={t} />
        </p>
      ))}
    </>
  );
}

/** Вкладка «Теория» главы: идея, как узнать, карточки, типичные ошибки. */
function TeoriyaTelo({ g, nomer }: { g: Glava20; nomer: number }) {
  return (
    <div className="z16-punkty">
      <div className="z16-punkt">
        <h4 className="z16-punkt__title" id={`${g.id}-ideya`}>
          <span className="z16-punkt__no">{`${nomer}.1`}</span>
          {BLOKI_20.ideya}
        </h4>
        <div className="z16-grid">
          <section className="z16-card z19-card z16-card--opredelenie z16-shir--4">
            <Abzacy text={g.ideya} />
          </section>
          <section className="z16-card z19-card z16-card--vazhno z16-shir--2">
            <p className="z16-metka">{BLOKI_20.uznat}</p>
            <ul className="z19-spisok">
              {g.uznat.map((u) => (
                <li key={u}>
                  <Tex text={u} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      {g.teoriya.map((p, i) => (
        <div className="z16-punkt" key={p.id}>
          <h4 className="z16-punkt__title" id={`${g.id}-${p.id}`}>
            <span className="z16-punkt__no">{`${nomer}.${i + 2}`}</span>
            <Tex text={p.title} />
          </h4>
          <div className="z16-grid">
            {p.kartochki.map((k, j) => (
              <Kartochka k={k} key={j} />
            ))}
          </div>
        </div>
      ))}
      {g.oshibki.length === 0 ? null : (
        <div className="z16-punkt">
          <h4 className="z16-punkt__title" id={`${g.id}-oshibki`}>
            <span className="z16-punkt__no">{`${nomer}.${g.teoriya.length + 2}`}</span>
            {BLOKI_20.oshibki}
          </h4>
          <div className="z16-grid">
            {g.oshibki.map((o) => (
              <section
                className="z16-card z19-card z16-card--oshibka z16-shir--6 z20-oshibka"
                key={o.neverno}
              >
                <dl className="z20-oshibka__dl">
                  <dt>{BLOKI_20.neverno}</dt>
                  <dd>
                    <Tex text={o.neverno} />
                  </dd>
                  <dt>{BLOKI_20.pochemu}</dt>
                  <dd>
                    <Tex text={o.pochemu} />
                  </dd>
                  <dt>{BLOKI_20.verno}</dt>
                  <dd>
                    <Tex text={o.verno} />
                  </dd>
                </dl>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Разобранная задача главы: условие и по каждому пункту оба слоя решения — открыто. */
export function Razbor20({ z }: { z: Zadacha20 }) {
  const v = zadachaView20(z);
  return (
    <article className="z20-zadacha z20-razbor" id={z.id}>
      <header className="z20-zadacha__head">
        <BallPlashka n={4} />
        <Badge tone="info">{UROVNI_20[z.uroven]}</Badge>
        <span className="z20-zadacha__metody">{v.metody.join(' · ')}</span>
      </header>
      <div className="z20-zadacha__uslovie">{v.uslovie}</div>
      {v.zagotovka === null ? null : (
        <section className="z20-sloi z20-zagotovka">
          <p className="z16-metka">{BLOKI_20.zagotovka}</p>
          <div className="z20-sloy z20-sloy--dogadatsya">
            <p className="z16-metka">{BLOKI_20.dogadatsya}</p>
            {v.zagotovka.dogadatsya}
          </div>
          <div className="z20-sloy z20-sloy--zapis">
            <p className="z16-metka">{BLOKI_20.zapis}</p>
            {v.zagotovka.zapis}
          </div>
        </section>
      )}
      <ol className="z20-punkty">
        {v.punkty.map((p) => (
          <li className="z20-punkt" key={p.bukva}>
            <p className="z20-punkt__vopros">
              <b className="z20-punkt__bukva">{`${p.bukva})`}</b> {p.vopros}
            </p>
            <div className="z20-sloi">
              <section className="z20-sloy z20-sloy--dogadatsya">
                <p className="z16-metka">{BLOKI_20.dogadatsya}</p>
                {p.dogadatsya}
              </section>
              <section className="z20-sloy z20-sloy--zapis">
                <p className="z16-metka">{BLOKI_20.zapis}</p>
                {p.zapis}
                <p className="z16-otvet">
                  <span className="z16-otvet__label">{BLOKI_20.otvet}:</span> {p.otvetTekst}
                </p>
              </section>
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}

function Telo({ g, nomer }: { g: Glava20; nomer: number }) {
  const lead = (
    <p className="z16-glava__lead">
      <Tex text={g.lead} />
    </p>
  );
  const paneli = [
    { id: 'teoriya', label: BLOKI_20.teoriya, telo: <TeoriyaTelo g={g} nomer={nomer} /> },
    { id: 'razbor', label: BLOKI_20.razbor, telo: <Razbor20 z={g.razbor} /> },
    ...(g.zadachi.length === 0
      ? []
      : [
          {
            id: 'zadachi',
            label: BLOKI_20.zadachi(g.zadachi.length),
            telo: <SpisokZadach20 zadachi={g.zadachi.map(zadachaView20)} />,
          },
        ]),
  ];
  return (
    <div className="z16-glava z20-glava">
      {lead}
      <VkladkiGlavy16 paneli={paneli} />
    </div>
  );
}

/** Заголовок главы: «Метод 3. …» или название главы без метода. */
export function nazvanieGlavy20(id: string): string | undefined {
  const g = GLAVY_20.find((x) => x.id === id);
  if (g === undefined) return undefined;
  return g.metod === undefined ? g.title : `${BLOKI_20.metod(g.metod)}. ${g.title}`;
}

/** Адрес главы: первая — сама вкладка «Теория», остальные — …/teoriya/<глава>/. */
export function glava20Href(base: string, id: string): string {
  return id === GLAVY_20[0]?.id ? `${base}/${TEORIYA_TAIL}/` : `${base}/${TEORIYA_TAIL}/${id}/`;
}

export function glavy20sostranicey(): { glava: string }[] {
  return GLAVY_20.slice(1).map((g) => ({ glava: g.id }));
}

/** Значок колонки содержания: делимость — столбики точек. */
function Dekor() {
  return (
    <svg className="z20-dekor" viewBox="0 0 120 80" aria-hidden="true">
      {[1, 2, 3, 4, 5, 6].map((n) =>
        Array.from({ length: n }, (_, k) => (
          <circle
            key={`${n}-${k}`}
            cx={12 + (n - 1) * 19}
            cy={70 - k * 11}
            r={4}
            className={n % 2 === 0 ? 'z20-dekor__chet' : 'z20-dekor__nechet'}
          />
        )),
      )}
    </svg>
  );
}

/**
 * Вкладка «Теория» задания 19: на странице одна глава, содержание рядом
 * (липкое) ведёт на остальные. У главы три вкладки: «Теория», «Разбор»,
 * «Задачи главы».
 */
export function Teoriya20({
  vkladka,
  base,
  glava = GLAVY_20[0]?.id ?? '',
}: {
  vkladka: string;
  base: string;
  glava?: string;
}) {
  const i = GLAVY_20.findIndex((g) => g.id === glava);
  const g = GLAVY_20[i];
  const tela = g === undefined ? {} : { [g.id]: <Telo g={g} nomer={i + 1} key={g.id} /> };
  return (
    <TeoriyaShell
      taskNo={20}
      vkladka={vkladka}
      razdely={GLAVY_20.map((x) => ({ id: x.id, title: nazvanieGlavy20(x.id) ?? x.title }))}
      tela={tela}
      dekor={{ kartinka: <Dekor />, note: 'Чётные и нечётные столбики' }}
      trackKey={PROGRESS_20.teoriyaKey}
      poGlavam={{
        tekushchaya: glava,
        hrefs: Object.fromEntries(GLAVY_20.map((x) => [x.id, glava20Href(base, x.id)])),
      }}
    />
  );
}
