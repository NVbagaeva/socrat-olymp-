'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { normImya } from '../../math/tochki';

export type Instrument =
  | 'tochka'
  | 'seredina'
  | 'otrezok'
  | 'pryamaya'
  | 'luch'
  | 'parallel'
  | 'perp'
  | 'ploskost'
  | 'pl_parallel'
  | 'pl_perp'
  | 'peresech'
  | 'izmerit'
  | null;

/**
 * Инструменты — значками в одну строку (окно фигуры узкое): подпись — во
 * всплывающей подсказке и для экранного диктора, что делать дальше — под
 * фигурой.
 */
const INSTRUMENTY: { i: Exclude<Instrument, null>; title: string; znak: ReactNode }[] = [
  { i: 'tochka', title: 'Точка: на ребре, грани, оси или сетке', znak: <circle cx="12" cy="12" r="4.5" fill="currentColor" /> },
  {
    i: 'seredina',
    title: 'Середина отрезка: нажмите на две точки или вершины',
    znak: (
      <>
        <path d="M3 17L21 7" />
        <circle cx="12" cy="12" r="2.6" fill="currentColor" />
        <path d="M9.6 7.6l1 1.8M14.4 16.4l-1-1.8" />
      </>
    ),
  },
  {
    i: 'otrezok',
    title: 'Отрезок через две точки',
    znak: (
      <>
        <path d="M5 18L19 6" />
        <circle cx="5" cy="18" r="2.2" fill="currentColor" />
        <circle cx="19" cy="6" r="2.2" fill="currentColor" />
      </>
    ),
  },
  {
    i: 'pryamaya',
    title: 'Прямая через две точки',
    znak: (
      <>
        <path d="M2 21L22 3" />
        <circle cx="8" cy="15.6" r="2.2" fill="currentColor" />
        <circle cx="16" cy="8.4" r="2.2" fill="currentColor" />
      </>
    ),
  },
  {
    i: 'luch',
    title: 'Луч: из первой точки через вторую',
    znak: (
      <>
        <path d="M5 18L22 3" />
        <circle cx="5" cy="18" r="2.2" fill="currentColor" />
        <circle cx="13" cy="11" r="2.2" fill="currentColor" />
      </>
    ),
  },
  { i: 'parallel', title: 'Параллельная прямая: точка и прямая, ребро или ось', znak: <path d="M9 3L4 21M20 3l-5 18" /> },
  { i: 'perp', title: 'Перпендикуляр из точки к прямой, ребру или оси', znak: <path d="M4 20h16M12 20V4M12 15h5v5" /> },
  {
    i: 'ploskost',
    title: 'Плоскость: через три точки, прямую и точку или две прямые',
    znak: <path d="M7 6h14l-4 12H3z" />,
  },
  {
    i: 'pl_parallel',
    title: 'Плоскость через точку параллельно плоскости или грани',
    znak: <path d="M7 3h14l-3 7H4zM7 13h14l-3 7H4z" />,
  },
  {
    i: 'pl_perp',
    title: 'Плоскость через точку перпендикулярно прямой, ребру или оси',
    znak: <path d="M6 10h15l-3 8H3zM12 2v20" />,
  },
  {
    i: 'peresech',
    title: 'Пересечение: прямой и плоскости, двух прямых или двух плоскостей',
    znak: (
      <>
        <path d="M4 5l16 14M4 19L20 5" />
        <circle cx="12" cy="12" r="2.6" fill="currentColor" />
      </>
    ),
  },
  {
    i: 'izmerit',
    title: 'Измерить: длину, расстояние или угол между двумя объектами',
    znak: <path d="M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2" />,
  },
];

const VIDY = [
  { v: 'otrezok', t: 'Отрезок' },
  { v: 'pryamaya', t: 'Прямая' },
  { v: 'luch', t: 'Луч' },
] as const;


/** Нажатие внутри панели не уходит ни в доску, ни во вращение фигуры. */
const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation() };

function Knopka({ title, pressed, znak, onClick, children }: { title: string; pressed?: boolean; znak?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className={znak ? 'lab-chip is-znak' : 'lab-chip'}
      title={title}
      aria-label={znak ? title : undefined}
      aria-pressed={pressed}
      {...stop}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {children}
    </button>
  );
}

function Korzina({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <Knopka title={title} znak onClick={onClick}>
      <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
      </svg>
    </Knopka>
  );
}

/**
 * Построения у выделенной 3D-фигуры — вверху слева: точка, середина,
 * прямые и плоскости значками; карточка выбранной точки, прямой, плоскости.
 */
export function StroykaTela({
  instr,
  onInstr,
  tochka,
  zanyato,
  fokus,
  onImya,
  onUdalit,
  liniya,
  onVid,
  ploskost,
  izmerenie,
  onShagi,
  shagi,
  onShag,
  onVyhod,
}: {
  instr: Instrument;
  onInstr: (i: Instrument) => void;
  /** Выбранная точка: имя и описание словами. */
  tochka: { id: string; imya: string; opisanie: string } | null;
  /** Имена, которые уже заняты вершинами и другими точками. */
  zanyato: readonly string[];
  /** Растёт при двойном нажатии на точку — поле имени получает фокус. */
  fokus: number;
  onImya: (imya: string) => void;
  onUdalit: () => void;
  /** Выбранная прямая: описание и вид (у построенной по двум точкам). */
  liniya: { id: string; opisanie: string; vid: string } | null;
  onVid: (vid: 'otrezok' | 'pryamaya' | 'luch') => void;
  /** Выбранная плоскость: описание словами (сечение — под фигурой). */
  ploskost: { opisanie: string } | null;
  /** Выбранное измерение: запись с числом. */
  izmerenie: { opisanie: string } | null;
  /** Сечение выбранной плоскости по шагам (у многогранника). */
  onShagi?: () => void;
  /** Открытый шаг сечения: номер с нуля и всего шагов (текст шага — под фигурой). */
  shagi: { text: string; i: number; n: number } | null;
  onShag: (i: number) => void;
  onVyhod: () => void;
}) {
  const vkl = (i: Instrument) => onInstr(instr === i ? null : i);
  return (
    <div className="lab-solid3d__stroyka">
      <div className="lab-solid3d__instr" role="group" aria-label="Построения">
        {INSTRUMENTY.map((l) => (
          <Knopka key={l.i} title={l.title} znak pressed={instr === l.i} onClick={() => vkl(l.i)}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {l.znak}
            </svg>
          </Knopka>
        ))}
      </div>
      {shagi ? (
        <div className="lab-solid3d__tochka lab-solid3d__shagi" {...stop}>
          {/* Сам шаг словами — под фигурой: карточка не закрывает чертёж */}
          <div className="lab-solid3d__vidy" role="group" aria-label="Шаги сечения">
            <Knopka title="Предыдущий шаг" onClick={() => onShag(Math.max(0, shagi.i - 1))}>
              ‹ Назад
            </Knopka>
            <span className="lab-solid3d__shag">
              {shagi.i + 1} из {shagi.n}
            </span>
            <Knopka title="Следующий шаг" onClick={() => onShag(Math.min(shagi.n - 1, shagi.i + 1))}>
              Далее ›
            </Knopka>
            <Knopka title="Закончить показ по шагам" onClick={onVyhod}>
              Готово
            </Knopka>
          </div>
        </div>
      ) : null}
      {tochka ? <Kartochka key={tochka.id} tochka={tochka} zanyato={zanyato} fokus={fokus} onImya={onImya} onUdalit={onUdalit} /> : null}
      {liniya ? (
        <div className="lab-solid3d__tochka" {...stop}>
          <div className="lab-solid3d__opisanie">{liniya.opisanie}</div>
          <div className="lab-solid3d__vidy" role="group" aria-label="Вид линии">
            {liniya.vid === 'otrezok' || liniya.vid === 'pryamaya' || liniya.vid === 'luch'
              ? VIDY.map((v) => (
                  <Knopka key={v.v} title={v.t} pressed={liniya.vid === v.v} onClick={() => onVid(v.v)}>
                    {v.t}
                  </Knopka>
                ))
              : null}
            <Korzina title="Удалить линию" onClick={onUdalit} />
          </div>
        </div>
      ) : null}
      {ploskost ? (
        <div className="lab-solid3d__tochka" {...stop}>
          <div className="lab-solid3d__opisanie">{ploskost.opisanie}</div>
          <div className="lab-solid3d__vidy">
            {onShagi ? (
              <Knopka title="Построить сечение по шагам — методом следов" onClick={onShagi}>
                Сечение по шагам
              </Knopka>
            ) : null}
            <Korzina title="Удалить плоскость" onClick={onUdalit} />
          </div>
        </div>
      ) : null}
      {izmerenie ? (
        <div className="lab-solid3d__tochka" {...stop}>
          <div className="lab-solid3d__opisanie">{izmerenie.opisanie}</div>
          <div className="lab-solid3d__vidy">
            <Korzina title="Удалить измерение" onClick={onUdalit} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Kartochka({
  tochka,
  zanyato,
  fokus,
  onImya,
  onUdalit,
}: {
  tochka: { imya: string; opisanie: string };
  zanyato: readonly string[];
  fokus: number;
  onImya: (imya: string) => void;
  onUdalit: () => void;
}) {
  const [chernovik, setChernovik] = useState(tochka.imya);
  const [oshibka, setOshibka] = useState<string | null>(null);
  const pole = useRef<HTMLInputElement>(null);
  // Фокус — только по новому двойному нажатию, а не при выборе другой точки
  const bylo = useRef(fokus);
  useEffect(() => {
    if (fokus !== bylo.current) {
      bylo.current = fokus;
      pole.current?.focus();
      pole.current?.select();
    }
  }, [fokus]);
  const prinyat = () => {
    const n = normImya(chernovik);
    if (n === tochka.imya) {
      setChernovik(n);
      setOshibka(null);
      return;
    }
    if (!n) setOshibka('Имя — латинская буква, можно с индексом: K, K₁');
    else if (zanyato.includes(n)) setOshibka(`Имя ${n} уже занято`);
    else {
      setOshibka(null);
      onImya(n);
      return;
    }
    setChernovik(tochka.imya);
  };
  return (
    <div className="lab-solid3d__tochka" {...stop}>
      <div className="lab-solid3d__tochka-ryad">
        <input
          ref={pole}
          className="lab-solid3d__imya"
          aria-label="Имя точки"
          value={chernovik}
          maxLength={4}
          onChange={(e) => setChernovik(e.target.value)}
          onBlur={prinyat}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') e.currentTarget.blur();
            if (e.key === 'Escape') {
              setChernovik(tochka.imya);
              setOshibka(null);
            }
          }}
        />
        <Knopka title="Удалить точку" onClick={onUdalit}>
          Удалить
        </Knopka>
      </div>
      <div className="lab-solid3d__opisanie">{oshibka ?? tochka.opisanie}</div>
    </div>
  );
}
