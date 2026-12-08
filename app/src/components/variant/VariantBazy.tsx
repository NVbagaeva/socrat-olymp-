import { OTMETKI } from '@/content/baza/shkala';
import { VARIANT_BAZY as B } from '@/content/baza/variant';

/**
 * Справка под сборщиком варианта базы: формат экзамена и шкала перевода
 * первичного балла в отметку. Сам сборщик — общий с профилем
 * (VariantScreen с индексом банка базы).
 */
export function VariantBazy() {
  return (
    <div className="var var--steklo var-baza">
      <section className="var-panel" aria-labelledby="var-baza-format">
        <h2 id="var-baza-format" className="var-sostav__title">
          {B.format.title}
        </h2>
        <dl className="var-baza__format">
          {B.format.rows.map(([name, text]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="var-panel" aria-labelledby="var-baza-shkala">
        <h2 id="var-baza-shkala" className="var-sostav__title">
          {B.shkala.title}
        </h2>
        <table className="var-baza__shkala">
          <thead>
            <tr>
              <th scope="col">{B.shkala.ball}</th>
              <th scope="col">{B.shkala.otmetka}</th>
            </tr>
          </thead>
          <tbody>
            {OTMETKI.map((row) => (
              <tr key={row.otmetka}>
                <td>
                  {row.ot}–{row.do}
                </td>
                <td>«{row.otmetka}»</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
