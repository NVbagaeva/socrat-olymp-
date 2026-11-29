import { Callout } from '@/components/ui';
import { Tex } from '@/components/ui/Tex';
import { TeoriyaShell } from '@/components/tasks/teoriya/TeoriyaShell';
import { TEORIYA_8, type Blok8, type Primer8, type Razdel8 } from '@/content/teoriya8';
import { katex } from '@/lib/graph/katex';

function display(tex: string): string {
  return katex.renderToString(tex, { throwOnError: true, displayMode: true });
}

function PrimerView({ p }: { p: Primer8 }) {
  return (
    <div className="t8-primer flow">
      <p>
        <Tex text={p.uslovie} />
      </p>
      <ol className="t8-shagi">
        {p.shagi.map((sh, i) => (
          <li key={i}>
            <Tex text={sh} />
          </li>
        ))}
      </ol>
      <p className="t8-otvet">
        <b>Ответ: </b>
        <Tex text={p.otvet} />
      </p>
    </div>
  );
}

function Blok({ b }: { b: Blok8 }) {
  switch (b.vid) {
    case 'p':
      return (
        <p>
          <Tex text={b.text} />
        </p>
      );
    case 'formula':
      return <div className="t8-formula" dangerouslySetInnerHTML={{ __html: display(b.tex) }} />;
    case 'shagi':
      return (
        <ol className="t8-shagi">
          {b.punkty.map((t, i) => (
            <li key={i}>
              <Tex text={t} />
            </li>
          ))}
        </ol>
      );
    case 'ramka': {
      const label = b.metka === undefined ? {} : { label: b.metka };
      return b.ton === 'vazhno' ? (
        <Callout tone="vazhno" {...label} primer={<PrimerView p={b.primer} />}>
          <Tex text={b.text} />
        </Callout>
      ) : (
        <Callout tone={b.ton} {...label}>
          <Tex text={b.text} />
        </Callout>
      );
    }
    case 'primer':
      return (
        <section className="t8-razbor">
          <h4 className="t8-razbor__title">{b.title ?? 'Пример'}</h4>
          <PrimerView p={b.primer} />
        </section>
      );
  }
}

function Telo({ r }: { r: Razdel8 }) {
  return (
    <div className="t8-razdel flow">
      {r.lead === undefined ? null : (
        <p className="t8-razdel__lead">
          <Tex text={r.lead} />
        </p>
      )}
      {r.bloki.map((b, i) => (
        <Blok b={b} key={i} />
      ))}
    </div>
  );
}

/**
 * Вкладка «Теория» №8: вывод тригонометрических формул по цепочке —
 * косинус разности, формулы сложения, двойной угол, суммы функций.
 * Тексты — content/teoriya8.ts.
 */
export function Teoriya8({ vkladka }: { vkladka: string }) {
  return (
    <TeoriyaShell
      vkladka={vkladka}
      razdely={TEORIYA_8.map((r) => ({ id: r.id, title: r.title.replace(/\$[^$]*\$/g, '…') }))}
      tela={Object.fromEntries(TEORIYA_8.map((r) => [r.id, <Telo r={r} key={r.id} />]))}
      dekor={{
        kartinka: (
          <div
            className="t8-dekor"
            dangerouslySetInnerHTML={{
              __html: display('\\cos(\\alpha - \\beta)'),
            }}
          />
        ),
        note: 'Всё — из одной формулы',
      }}
    />
  );
}
