import type { ReactNode } from 'react';

/** Значки интерфейса лаборатории — свои, линейные, 24×24. */
const P: Record<string, ReactNode> = {
  select: <path d="M5 3l14 8-6 1.5L10 19z" />,
  lasso: <path d="M12 4c5 0 8 2.2 8 5s-3.6 5-8 5-8-2.2-8-5 3-5 8-5zM7 13c-1 2-1 4 1 5s3 3 1 4" strokeDasharray="3 2" />,
  people: <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6 6 0 0 1 3.5 6" />,
  gel: <path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4" />,
  ballpoint: <path d="M5 19l2-6 9-9 3 3-9 9zM5 19l3-1M14 6l3 3" />,
  fountain: <path d="M12 3c3 3 5 6 5 9l-3 3h-4l-3-3c0-3 2-6 5-9zM12 9v4M10 15l-3 6M14 15l3 6" />,
  pencil: <path d="M4 20l2-6L16 4l4 4L10 18zM4 20l2.5-0.8M6 14l4 4M15 5l4 4" />,
  pastel: <path d="M7 21l-3-3 9-9 3 3zM13 9l3-3a2 2 0 0 1 3 3l-3 3" />,
  fill: <path d="M5 11l7-7 7 7-7 7zM5 11h14M20 15c0 2-1 4-2 4s-2-2-2-4 2-4 2-4 2 2 2 4z" />,
  palette: <path d="M12 3a9 9 0 1 0 0 18c1 0 2-1 2-2s-1-2 0-3 4 0 5-2c2-5-2-11-7-11zM7.5 11h.01M10 7h.01M15 7h.01M17 11h.01" />,
  shapes: <path d="M3 13h8v8H3zM17 3l4 7h-8zM17 14a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" />,
  geo: <path d="M4 19L19 5M4 19h.01M19 5h.01M11.5 12h.01" strokeWidth="2.4" />,
  ruler: <path d="M3 15L15 3l6 6L9 21zM7 11l2 2M10 8l2 2M13 5l2 2" />,
  broom: <path d="M14 3l-3.5 8M7 11h7.5l1.5 4c.5 2-1 3-1 3H5s-1-1-.5-3zM8 18l.5-3M11 18v-3M14 18l-.5-3M17.5 6.5l2-2M19 9h2.5M15.5 3.5V1" />,
  pen: <path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4" />,
  marker: <path d="M4 20h7M6 17l-1-4 9-9 5 5-9 9zM12 6l5 5" />,
  eraser: <path d="M4 16l9-9 6 6-7 7H8zM9 20h11M10 10l6 6" />,
  line: <path d="M5 19L19 5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  compass: <path d="M12 3a1.6 1.6 0 1 0 .01 0M12 5L6 21M12 5l6 16M8.4 15h7.2" />,
  timer: <path d="M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6" />,
  curtain: <path d="M3 4h18M5 4v10c3 1 11 1 14 0V4M12 14v3M10 19h4" />,
  group: <path d="M3 3h4M17 3h4v4M21 17v4h-4M7 21H3v-4M3 7V3M6 7h7v6H6zM11 11h7v6h-7z" />,
  ungroup: <path d="M4 5h7v6H4zM13 13h7v6h-7zM15 5h3v3M9 19H6v-3" />,
  laser: <path d="M4 20l9-9M15.5 8.5a2 2 0 1 0 .01 0M15.5 3v2M15.5 12v2M20 8.5h-2M11 8.5h2M18.7 5.3l-1.4 1.4M18.7 11.7l-1.4-1.4" />,
  follow: <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 9.5a2.5 2.5 0 1 0 .01 0" />,
  arrow: <path d="M5 19L19 5M11 5h8v8" />,
  text: <path d="M5 6V4h14v2M12 4v16M9 20h6" />,
  formula: <path d="M17 5H7l6 7-6 7h10" />,
  camera: <path d="M4 8h3l2-2.5h6L17 8h3v11H4zM12 16.5a3.2 3.2 0 1 0 0-.01" />,
  paste: <path d="M8 5H6v15h12V5h-2M9 3.5h6V7H9z" />,
  image: <path d="M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5a1.5 1.5 0 1 0 0-.01" />,
  undo: <path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-3" />,
  redo: <path d="M15 7l5 5-5 5M20 12H9a5 5 0 0 0 0 10h3" />,
  zoomIn: <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5M8 11h6M11 8v6" />,
  zoomOut: <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5M8 11h6" />,
  fit: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  /* Прежний вид: стрелка назад вокруг рамки экрана */
  viewBack: <path d="M4 9V5h4M20 15v4h-4M4 5l5 5M9 6v4H5M15 14h4v4M20 19l-5-5" />,
  /* К месту записи: перо в прицеле */
  toInk: <path d="M12 3v3M12 18v3M3 12h3M18 12h3M14.5 8.5l1 1-4.5 4.5-1.8.8.8-1.8z" />,
  fullscreen: <path d="M4 10V4h6M20 10V4h-6M4 14v6h6M20 14v6h-6" />,
  grid: <path d="M4 4h16v16H4zM4 10h16M4 15h16M10 4v16M15 4v16" />,
  magnet: <path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4zM6 8h4M14 8h4" />,
  copy: <path d="M8 8h12v12H8zM4 16V4h12" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  rotate: <path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5" />,
  flip: <path d="M12 3v18M9 6L3 18h6zM15 6l6 12h-6z" />,
  flipV: <path d="M3 12h18M6 9L18 3v6zM6 15l12 6v-6z" />,
  rotate90: <path d="M4 20h10V10H4zM9 5a8 8 0 0 1 9 8M15.5 11l2.5 2.5 2.5-2.5" />,
  finger: <path d="M10 13V5a1.6 1.6 0 0 1 3.2 0v6l4 .8a2 2 0 0 1 1.6 2.3l-.7 4A3.5 3.5 0 0 1 14.6 21H12a4 4 0 0 1-3.3-1.7L5.5 15a1.5 1.5 0 0 1 2.3-1.9z" />,
  minimize: <path d="M5 12h14M8 17l4 4 4-4M8 7l4-4 4 4" />,
  width: (
    <>
      <path d="M4 6h16" strokeWidth="1.2" />
      <path d="M4 11.500h16" strokeWidth="2.6" />
      <path d="M4 18h16" strokeWidth="4.4" />
    </>
  ),
  view: <path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 4.500v5M8 14.500v5" />,
  front: <path d="M8 8h12v12H8zM4 4h10v3M4 4v10h3" />,
  back: <path d="M4 4h12v12H4zM20 8v12H8v-4" />,
  lock: <path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3" />,
  unlock: <path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 7.5-2" />,
  save: <path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" />,
  share: <path d="M18 8a3 3 0 1 0-3-3M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />,
  download: <path d="M12 4v11M7 10l5 5 5-5M4 20h16" />,
  upload: <path d="M12 16V5M7 10l5-5 5 5M4 20h16" />,
  lesson: <path d="M3 5h18v12H3zM8 21h8M12 17v4" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  search: <path d="M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15 15l5 5" />,
  panel: <path d="M4 4h16v16H4zM9 4v16" />,
  chevron: <path d="M9 6l6 6-6 6" />,
  boards: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  tasks: <path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" />,
  hand: <path d="M8 13V5a1.5 1.5 0 0 1 3 0v6V4a1.5 1.5 0 0 1 3 0v7V5a1.5 1.5 0 0 1 3 0v9a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-2-4a1.5 1.5 0 0 1 2.5-1.5L8 13" />,
  check: <path d="M5 12l5 5 9-10" />,
  hint: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />,
};

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {P[name] ?? P.more}
    </svg>
  );
}
