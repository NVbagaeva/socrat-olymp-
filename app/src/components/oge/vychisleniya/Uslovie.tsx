import { Tekst, TekstVoprosa } from '@/components/oge/Razbor';
import type { Zadacha } from '@/lib/oge/vychisleniya/zadachi';
import './vychisleniya.css';

/**
 * Условие задачи задания 6: формулировка и выражение отдельной строкой —
 * крупно, как в КИМ. Дроби набираются в полный рост (\displaystyle):
 * в этом задании они и есть условие. Длинное выражение на телефоне
 * прокручивается внутри своей строки, страница вбок не едет.
 */
export function UslovieVychisleniya({ z }: { z: Zadacha }) {
  return (
    <>
      <TekstVoprosa s={z.tekst} />
      {z.vyrazhenie === null ? null : (
        <p className="vych-vyrazhenie">
          <Tekst s={`$\\displaystyle ${z.vyrazhenie}$`} />
        </p>
      )}
    </>
  );
}
