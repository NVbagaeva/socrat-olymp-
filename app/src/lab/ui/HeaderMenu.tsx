'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { usePhone } from './usePhone';

/**
 * Выпадающее меню шапки доски («Экспорт», «Ещё»).
 *
 * Рисуется не внутри шапки, а в корне доски (портал): у шапки стеклянный
 * фон (backdrop-filter), а такой элемент становится «рамкой» даже для
 * position: fixed — меню обрезалось шапкой, и на телефоне его закрывал
 * холст (экспорт и «Мои доски» были недоступны). На телефоне меню —
 * панель снизу во всю ширину, на компьютере — под кнопкой, не за краем
 * экрана. Закрывается по Esc и по касанию мимо.
 */
export function HeaderMenu({
  anchor,
  align = 'left',
  onClose,
  onClickInside,
  children,
}: {
  anchor: RefObject<HTMLElement | null>;
  align?: 'left' | 'right';
  onClose: () => void;
  onClickInside?: () => void;
  children: ReactNode;
}) {
  const phone = usePhone();
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number } | null>(null);
  const host = anchor.current?.closest<HTMLElement>('.lab') ?? (typeof document !== 'undefined' ? document.body : null);

  useLayoutEffect(() => {
    if (phone) return;
    const place = () => {
      const a = anchor.current?.getBoundingClientRect();
      const w = box.current?.offsetWidth ?? 240;
      if (!a) return;
      const top = a.bottom + 6;
      if (align === 'right') setPos({ top, right: Math.max(8, innerWidth - a.right) });
      else setPos({ top, left: Math.max(8, Math.min(a.left, innerWidth - w - 8)) });
    };
    place();
    addEventListener('resize', place);
    addEventListener('scroll', place, true);
    return () => {
      removeEventListener('resize', place);
      removeEventListener('scroll', place, true);
    };
  }, [anchor, align, phone]);

  useEffect(() => {
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (box.current?.contains(t) || anchor.current?.contains(t)) return;
      onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('keydown', key);
    };
  }, [anchor, onClose]);

  if (!host) return null;
  return createPortal(
    <>
      {phone && <div className="lab-menu__scrim" aria-hidden="true" />}
      <div
        ref={box}
        className="lab-menu__list"
        data-sheet={phone || undefined}
        role="menu"
        style={phone ? undefined : { top: pos?.top ?? 0, left: pos?.left, right: pos?.right, visibility: pos ? undefined : 'hidden' }}
        onClick={onClickInside}
      >
        {children}
      </div>
    </>,
    host,
  );
}
