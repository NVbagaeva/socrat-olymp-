import { GEN_UI } from '@/content/generatorUi';
import { TARIFY_HREF } from '@/lib/tarify/config';
import './vodyanoy-plashka.css';

/**
 * Без подписки: бесплатный лист печатается с водяным знаком
 * (VodyanoyZnak), по подписке — чистым. Плашка показывает, как выглядит
 * знак, и ведёт на тарифы. Показывать только тем, у кого подписки нет
 * (usePolnyyDostup).
 */
export function VodyanoyPlashka() {
  return (
    <p className="vodyanoy-plashka">
      <span className="vodyanoy-plashka__znak" aria-hidden="true">
        budetege.ru
      </span>
      <span>{GEN_UI.vodyanoy.tekst}</span>
      <a href={TARIFY_HREF}>{GEN_UI.vodyanoy.ssylka} →</a>
    </p>
  );
}
