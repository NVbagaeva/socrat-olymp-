import { Tex } from '@/components/ui/Tex';
import type { Razbor16 } from '@/content/teoriya16';
import { Chertezh16 } from './Chertezh16';
import { Otvet16 } from './Formula16';
import { MetodIntervalov16 } from './MetodIntervalov16';

/**
 * Решение по шагам — у опорной задачи и в разборе задания работы:
 * шаги до схемы, затем схема метода интервалов (если есть) или чертёж
 * и ответ. Чертёж стоит внутри последнего шага.
 */
export function Reshenie16({ r, otvet }: { r: Razbor16; otvet: string }) {
  if (r.mi === undefined) {
    return (
      <>
        <ol className="z16-shagi">
          {r.shagi.map((s) => (
            <li key={s}>
              <Tex text={s} />
            </li>
          ))}
        </ol>
        {r.chertezh === undefined ? null : <Chertezh16 spec={r.chertezh} />}
        <Otvet16 tex={otvet} />
      </>
    );
  }
  /* Шаги до схемы (ОДЗ, другой способ) — пунктами того же списка;
     чертёж — внутри последнего из них. */
  return (
    <MetodIntervalov16
      r={r.mi}
      pered={r.shagi.map((s, i) => (
        <li key={s}>
          <Tex text={s} />
          {i === r.shagi.length - 1 && r.chertezh !== undefined ? (
            <Chertezh16 spec={r.chertezh} />
          ) : null}
        </li>
      ))}
    />
  );
}
