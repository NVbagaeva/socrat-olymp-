import type { ReactNode } from 'react';
import { matem } from '@/lib/oge/matem';
import { typeset } from '@/lib/tex';
import '@/components/tasks/steklo/steklo.css';

/**
 * Общие кирпичи страниц ОГЭ: текст с числами, карточка вопроса,
 * таблица условия и разбор по шагам. Все сюжеты заданий 1–5 (и дальше)
 * собираются из них, чтобы выглядеть одинаково и как банк ЕГЭ:
 * стекло (stk-glass), шаги stk-shagi, числа — KaTeX. Стили — oge.css.
 * Без состояния: годятся и для серверной страницы, и для тренажёра.
 */

/**
 * Текст с числами: числа и выкладки («0,16 · 144 = 23,04») набираются
 * KaTeX, как в банке ЕГЭ (lib/oge/matem.ts → lib/tex.ts). Формулы,
 * уже помеченные долларами, тоже работают.
 */
export function Tekst({ s, className }: { s: string; className?: string }) {
  return (
    <span
      {...(className === undefined ? {} : { className })}
      dangerouslySetInnerHTML={{ __html: typeset(matem(s)) }}
    />
  );
}

/** Карточка вопроса: номер, метка «Задание N», дальше — содержимое. */
export function KartochkaVoprosa({
  nomer,
  metka,
  itog,
  children,
}: {
  nomer: number;
  /** «Задание 3». */
  metka: string;
  /** Итог проверки в тренажёре: подсвечивает рамку. */
  itog?: 'right' | 'wrong' | 'net';
  children: ReactNode;
}) {
  return (
    <li className="oge-vopros stk-glass" data-itog={itog ?? 'net'}>
      <p className="oge-vopros__shapka">
        <span className="oge-vopros__nomer" aria-hidden="true">
          {nomer}
        </span>
        <span className="oge-vopros__zadanie">{metka}</span>
      </p>
      {children}
    </li>
  );
}

/** Абзац вопроса с числами. */
export function TekstVoprosa({ s }: { s: string }) {
  return (
    <p className="oge-vopros__tekst">
      <Tekst s={s} />
    </p>
  );
}

/**
 * Таблица условия: шапка колонок, первая ячейка строки — заголовок.
 * `pustye` — таблица для заполнения (задание 1: «Объекты / Цифры»).
 */
export function TablicaUsloviya({
  kolonki,
  stroki,
  zapolnit = false,
}: {
  kolonki?: readonly string[];
  stroki: readonly (readonly string[])[];
  zapolnit?: boolean;
}) {
  return (
    <div className="oge-tablica-obertka">
      <table className={zapolnit ? 'oge-tablica oge-tablica--zapolnit' : 'oge-tablica'}>
        {kolonki === undefined ? null : (
          <thead>
            <tr>
              {kolonki.map((k) => (
                <th key={k} scope="col">
                  <Tekst s={k} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {stroki.map((r, j) => (
            <tr key={j}>
              {r.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row">
                    <Tekst s={c} />
                  </th>
                ) : (
                  <td key={i}>
                    <Tekst s={c} />
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Разбор по шагам — как в банке ЕГЭ: номер в кружке, линия между
 * шагами (stk-shagi, components/tasks/steklo/steklo.css), под шагами —
 * ответ на подложке.
 */
export function Reshenie({ shagi, otvet }: { shagi: readonly string[]; otvet: string }) {
  return (
    <div className="oge-razbor">
      <ol className="stk-shagi">
        {shagi.map((s, i) => (
          <li key={i} className="stk-shag">
            <p className="stk-shag__chto">
              <Tekst s={s} />
            </p>
          </li>
        ))}
      </ol>
      <p className="oge-razbor__otvet">
        <span>Ответ</span>
        <Tekst s={otvet} className="oge-razbor__chislo" />
      </p>
    </div>
  );
}
