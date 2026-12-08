import Link from 'next/link';
import { LINKS } from '@/content/site';
import { OGE_GOD } from '@/content/oge/zadaniya';
import { NavIcon } from '@/components/ui/NavIcons';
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
        <NavIcon name="oge" />
      </span>
      <span className="oge-knopka__tekst">
        <span className="oge-knopka__z">
          ОГЭ <span className="oge-knopka__god">{OGE_GOD}</span>
          <span className="oge-knopka__novoe">новое</span>
        </span>
        <span className="oge-knopka__p">
          {LINKS.oge.hint}
          <span className="oge-knopka__hvost"> · разборы, тренажёр, варианты</span>
        </span>
      </span>
      <span className="oge-knopka__krug" aria-hidden="true">
        <svg className="oge-knopka__strelka" viewBox="0 0 24 24" focusable="false">
          <path d="M5 12h13M12 6l6 6-6 6" />
        </svg>
      </span>
    </Link>
  );
}
