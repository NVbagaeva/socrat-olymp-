import Link from 'next/link';
import { LINKS } from '@/content/site';
import { OGE_GOD } from '@/content/oge/zadaniya';
import './oge-knopka.css';

/**
 * Большая кнопка «ОГЭ 2027» на главной: отдельный вход для
 * девятиклассников. Фиолетовая (--color-oge), с бегущим бликом по
 * наведению; при ограничении движения блик не бежит (MotionLevel,
 * prefers-reduced-motion).
 */
export function OgeKnopka({ className }: { className?: string }) {
  return (
    <Link className={className ? `oge-knopka ${className}` : 'oge-knopka'} href={LINKS.oge.href}>
      <span className="oge-knopka__znak" aria-hidden="true">
        9
      </span>
      <span className="oge-knopka__tekst">
        <span className="oge-knopka__z">
          ОГЭ {OGE_GOD} <span className="oge-knopka__novoe">новое</span>
        </span>
        <span className="oge-knopka__p">{LINKS.oge.hint} · разборы, тренажёр, варианты</span>
      </span>
      <svg className="oge-knopka__strelka" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M5 12h13M12 6l6 6-6 6" />
      </svg>
    </Link>
  );
}
