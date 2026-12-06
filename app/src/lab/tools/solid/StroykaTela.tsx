'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { normImya } from '../../math/tochki';

export type Instrument = 'tochka' | 'seredina' | null;

/** Нажатие внутри панели не уходит ни в доску, ни во вращение фигуры. */
const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation() };

function Knopka({ title, pressed, onClick, children }: { title: string; pressed?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className="lab-chip"
      title={title}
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

/**
 * Построения у выделенной 3D-фигуры — вверху слева: «Точка», «Середина»
 * и карточка выбранной точки (имя, что это за точка, «Удалить»).
 */
export function StroykaTela({
  instr,
  onInstr,
  tochka,
  zanyato,
  fokus,
  onImya,
  onUdalit,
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
}) {
  return (
    <div className="lab-solid3d__stroyka">
      <div className="lab-solid3d__instr" role="group" aria-label="Построения">
        <Knopka title="Точка: на ребре, грани, оси или сетке" pressed={instr === 'tochka'} onClick={() => onInstr(instr === 'tochka' ? null : 'tochka')}>
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
            <circle cx="12" cy="12" r="5" fill="currentColor" />
          </svg>
          Точка
        </Knopka>
        <Knopka title="Середина отрезка: нажмите на две точки или вершины" pressed={instr === 'seredina'} onClick={() => onInstr(instr === 'seredina' ? null : 'seredina')}>
          Середина
        </Knopka>
      </div>
      {tochka ? <Kartochka key={tochka.id} tochka={tochka} zanyato={zanyato} fokus={fokus} onImya={onImya} onUdalit={onUdalit} /> : null}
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
