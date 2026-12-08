import type { ReactNode } from 'react';
import { registerTool } from '../../core/registry';

/**
 * Стикеры: цветные картинки для доски — новогодние, сердечки, похвала.
 * Каждая нарисована в квадрате 100×100 своими цветами (заливка и обводка
 * у каждой фигуры заданы явно: плитка панели ставит fill="none" и
 * stroke="currentColor"). Без градиентов и clipPath — их id совпали бы
 * у одинаковых стикеров на доске. В props хранится только вид, рисунок
 * берётся отсюда — чужая доска не принесёт свою разметку.
 */
export type StickerKind =
  | 'elka'
  | 'snezhinka'
  | 'snegovik'
  | 'shar'
  | 'podarok'
  | 'zvezda'
  | 'varezhka'
  | 'shapka'
  | 'ledenec'
  | 'kolokolchik'
  | 'snovymgodom'
  | 'serdce'
  | 'serdceBlestki'
  | 'dvaSerdca'
  | 'serdceStrela'
  | 'serdceMilo'
  | 'serdceShar'
  | 'pismo'
  | 'konfetti'
  | 'molodec'
  | 'pyat'
  | 'layk'
  | 'solnyshko';

const W = '#FFFFFF';
const INK = '#4E342E';
const RED = '#E53935';
const RED_D = '#C62828';
const GOLD = '#FFC83D';
const GOLD_D = '#E8A400';
const GREEN = '#2FA563';
const GREEN_D = '#23864F';
const BLUE = '#42A5F5';
const PINK = '#FF6FA8';
const GREY = '#CFD8DC';

/** Вершины звезды: n лучей, R — внешний радиус, r — внутренний. */
function star(cx: number, cy: number, R: number, r: number, n = 5): string {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const q = i % 2 ? r : R;
    return `${(cx + q * Math.cos(a)).toFixed(2)},${(cy + q * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}

const HEART = 'M50 88C20 66 6 50 6 32C6 18 17 8 30 8C39 8 46 13 50 21C54 13 61 8 70 8C83 8 94 18 94 32C94 50 80 66 50 88Z';

/** Сердце с бликом: центр (cx, cy), k — доля от полного размера 100. */
function Heart({ cx = 50, cy = 50, k = 1, fill = RED, blik = true }: { cx?: number; cy?: number; k?: number; fill?: string; blik?: boolean }) {
  return (
    <g transform={`translate(${cx - 50 * k} ${cy - 50 * k}) scale(${k})`}>
      <path d={HEART} fill={fill} />
      {blik && <ellipse cx={27} cy={27} rx={8} ry={11} transform="rotate(-35 27 27)" fill={W} opacity={0.45} />}
    </g>
  );
}

/** Четырёхлучевая искорка. */
const Iskra = ({ x, y, r, fill = GOLD }: { x: number; y: number; r: number; fill?: string }) => (
  <polygon points={star(x, y, r, r * 0.32, 4)} fill={fill} />
);

/** Милое личико: глаза, улыбка, румянец. */
const Lico = ({ y = 50, color = INK }: { y?: number; color?: string }) => (
  <>
    <circle cx={41} cy={y} r={3.4} fill={color} />
    <circle cx={59} cy={y} r={3.4} fill={color} />
    <path d={`M43 ${y + 9}Q50 ${y + 15} 57 ${y + 9}`} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
    <ellipse cx={34} cy={y + 8} rx={5} ry={3} fill="#FF8A80" opacity={0.75} />
    <ellipse cx={66} cy={y + 8} rx={5} ry={3} fill="#FF8A80" opacity={0.75} />
  </>
);

/** Надпись на стикере: шрифт доски, жирный, по центру. */
const Nadpis = ({ x = 50, y, size, fill = W, children }: { x?: number; y: number; size: number; fill?: string; children: ReactNode }) => (
  <text x={x} y={y} fontSize={size} fontWeight={800} fill={fill} stroke="none" textAnchor="middle" dominantBaseline="central" fontFamily="inherit">
    {children}
  </text>
);

const lucheSnezhinki = [0, 60, 120, 180, 240, 300];

export const STICKERS: Record<StickerKind, { title: string; art: ReactNode; keywords?: string[] }> = {
  elka: {
    title: 'Ёлка',
    keywords: ['новый год', 'ёлка', 'елка'],
    art: (
      <>
        <rect x={43} y={80} width={14} height={13} rx={2} fill="#8D5A2B" />
        <polygon points="50,14 74,42 26,42" fill={GREEN} strokeLinejoin="round" stroke={GREEN} strokeWidth={4} />
        <polygon points="50,28 81,62 19,62" fill={GREEN} strokeLinejoin="round" stroke={GREEN} strokeWidth={4} />
        <polygon points="50,46 88,82 12,82" fill={GREEN_D} strokeLinejoin="round" stroke={GREEN_D} strokeWidth={4} />
        <circle cx={40} cy={39} r={4} fill={RED} />
        <circle cx={60} cy={52} r={4} fill={GOLD} />
        <circle cx={36} cy={58} r={4} fill={BLUE} />
        <circle cx={56} cy={72} r={4.4} fill={RED} />
        <circle cx={30} cy={76} r={3.6} fill={GOLD} />
        <circle cx={72} cy={74} r={3.6} fill={BLUE} />
        <polygon points={star(50, 12, 11, 4.6)} fill={GOLD} stroke={GOLD_D} strokeWidth={1.5} strokeLinejoin="round" />
      </>
    ),
  },
  snezhinka: {
    title: 'Снежинка',
    keywords: ['новый год', 'зима', 'снег'],
    art: (
      <>
        <circle cx={50} cy={50} r={46} fill="#E3F2FD" />
        {lucheSnezhinki.map((a) => (
          <g key={a} transform={`rotate(${a} 50 50)`} stroke="#3D8FD6" strokeWidth={5} strokeLinecap="round" fill="none">
            <line x1={50} y1={50} x2={50} y2={12} />
            <polyline points="40,18 50,26 60,18" />
            <polyline points="43,32 50,38 57,32" />
          </g>
        ))}
        <circle cx={50} cy={50} r={6} fill={W} stroke="#3D8FD6" strokeWidth={3} />
      </>
    ),
  },
  snegovik: {
    title: 'Снеговик',
    keywords: ['новый год', 'зима', 'снег'],
    art: (
      <>
        <circle cx={50} cy={72} r={23} fill={W} stroke="#B0BEC5" strokeWidth={2.5} />
        <circle cx={50} cy={38} r={16} fill={W} stroke="#B0BEC5" strokeWidth={2.5} />
        <rect x={35} y={19} width={30} height={5} rx={2} fill="#37474F" />
        <rect x={40} y={4} width={20} height={17} rx={2.5} fill="#37474F" />
        <rect x={40} y={15} width={20} height={4} fill={RED} />
        <circle cx={44} cy={35} r={2.4} fill="#263238" />
        <circle cx={56} cy={35} r={2.4} fill="#263238" />
        <polygon points="50,39 66,42.5 50,45" fill="#FF8A3D" strokeLinejoin="round" stroke="#FF8A3D" strokeWidth={1.5} />
        <rect x={33} y={51} width={34} height={8} rx={4} fill={RED} />
        <rect x={56} y={53} width={9} height={17} rx={3} fill={RED_D} />
        <circle cx={50} cy={67} r={2.6} fill="#37474F" />
        <circle cx={50} cy={78} r={2.6} fill="#37474F" />
      </>
    ),
  },
  shar: {
    title: 'Ёлочный шар',
    keywords: ['новый год', 'игрушка', 'шарик'],
    art: (
      <>
        <circle cx={50} cy={8} r={4.5} fill="none" stroke={GOLD_D} strokeWidth={2.5} />
        <rect x={41} y={11} width={18} height={11} rx={2.5} fill={GOLD} />
        <circle cx={50} cy={58} r={36} fill={RED} />
        <path d="M15.5 50Q50 62 84.5 50L85.6 62Q50 74 14.4 62Z" fill={GOLD} />
        <circle cx={32} cy={58} r={2.6} fill={W} />
        <circle cx={50} cy={62} r={2.6} fill={W} />
        <circle cx={68} cy={58} r={2.6} fill={W} />
        <ellipse cx={35} cy={38} rx={6} ry={10} transform="rotate(35 35 38)" fill={W} opacity={0.45} />
      </>
    ),
  },
  podarok: {
    title: 'Подарок',
    keywords: ['новый год', 'праздник', 'коробка'],
    art: (
      <>
        <rect x={15} y={44} width={70} height={46} rx={4} fill={BLUE} />
        <rect x={10} y={32} width={80} height={16} rx={4} fill="#64B5F6" />
        <rect x={44} y={32} width={12} height={58} fill={RED} />
        <ellipse cx={37} cy={23} rx={13} ry={8} transform="rotate(-22 37 23)" fill={RED} />
        <ellipse cx={63} cy={23} rx={13} ry={8} transform="rotate(22 63 23)" fill={RED} />
        <circle cx={50} cy={29} r={6.5} fill={RED_D} />
      </>
    ),
  },
  zvezda: {
    title: 'Звёздочка',
    keywords: ['новый год', 'звезда'],
    art: (
      <>
        <polygon points={star(50, 54, 46, 21)} fill={GOLD} stroke={GOLD_D} strokeWidth={3} strokeLinejoin="round" />
        <Lico y={54} />
      </>
    ),
  },
  varezhka: {
    title: 'Варежка',
    keywords: ['новый год', 'зима', 'рукавичка'],
    art: (
      <>
        <ellipse cx={27} cy={48} rx={9} ry={15} transform="rotate(-28 27 48)" fill={RED} />
        <path d="M31 34Q31 10 52 10Q73 10 73 34L73 70L31 70Z" fill={RED} />
        <path d="M52 52C44 46 40 42 40 37C40 33 43 31 46 31C49 31 51 33 52 35C53 33 55 31 58 31C61 31 64 33 64 37C64 42 60 46 52 52Z" fill={W} />
        <rect x={27} y={66} width={50} height={20} rx={7} fill={W} stroke={GREY} strokeWidth={2} />
        <circle cx={38} cy={76} r={2.4} fill={GREY} />
        <circle cx={52} cy={76} r={2.4} fill={GREY} />
        <circle cx={66} cy={76} r={2.4} fill={GREY} />
      </>
    ),
  },
  shapka: {
    title: 'Шапка Деда Мороза',
    keywords: ['новый год', 'колпак'],
    art: (
      <>
        <path d="M17 74C20 40 38 16 60 16C75 16 84 28 85 46L77 47C76 37 71 32 65 33C71 45 78 60 82 74Z" fill={RED} />
        <circle cx={81} cy={49} r={9} fill={W} stroke={GREY} strokeWidth={2} />
        <rect x={11} y={66} width={78} height={20} rx={10} fill={W} stroke={GREY} strokeWidth={2} />
      </>
    ),
  },
  ledenec: {
    title: 'Леденец',
    keywords: ['новый год', 'конфета', 'трость'],
    art: (
      <>
        <path d="M38 92L38 34A17 17 0 0 1 72 34L72 42" fill="none" stroke="#E0E0E0" strokeWidth={18} strokeLinecap="round" />
        <path d="M38 92L38 34A17 17 0 0 1 72 34L72 42" fill="none" stroke={W} strokeWidth={14} strokeLinecap="round" />
        <path d="M38 92L38 34A17 17 0 0 1 72 34L72 42" fill="none" stroke={RED} strokeWidth={14} strokeDasharray="8 8" />
      </>
    ),
  },
  kolokolchik: {
    title: 'Колокольчик',
    keywords: ['новый год', 'звон'],
    art: (
      <>
        <circle cx={50} cy={80} r={7} fill={GOLD_D} />
        <path d="M50 16C32 16 26 32 26 48C26 62 20 68 13 75L87 75C80 68 74 62 74 48C74 32 68 16 50 16Z" fill={GOLD} stroke={GOLD_D} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M37 30C33 36 32 44 32 52" fill="none" stroke={W} strokeWidth={4} strokeLinecap="round" opacity={0.6} />
        <ellipse cx={38} cy={14} rx={11} ry={5.5} transform="rotate(-25 38 14)" fill={GREEN} />
        <ellipse cx={62} cy={14} rx={11} ry={5.5} transform="rotate(25 62 14)" fill={GREEN} />
        <circle cx={50} cy={11} r={4.5} fill={RED} />
        <circle cx={44} cy={17} r={3.6} fill={RED} />
        <circle cx={56} cy={17} r={3.6} fill={RED} />
      </>
    ),
  },
  snovymgodom: {
    title: 'С Новым годом!',
    keywords: ['новый год', 'праздник', 'поздравление'],
    art: (
      <>
        <circle cx={50} cy={50} r={46} fill={RED} />
        <circle cx={50} cy={50} r={40} fill="none" stroke={W} strokeWidth={2} strokeDasharray="3 5" strokeLinecap="round" />
        <Nadpis y={41} size={15}>
          С Новым
        </Nadpis>
        <Nadpis y={59} size={15}>
          годом!
        </Nadpis>
        <Iskra x={26} y={24} r={7} fill={GOLD} />
        <Iskra x={76} y={76} r={6} fill={GOLD} />
        <Iskra x={79} y={27} r={4} fill={W} />
      </>
    ),
  },
  serdce: {
    title: 'Сердечко',
    keywords: ['сердце', 'любовь'],
    art: <Heart />,
  },
  serdceBlestki: {
    title: 'Сердечко с блёстками',
    keywords: ['сердце', 'розовое'],
    art: (
      <>
        <Heart k={0.82} cy={54} fill={PINK} />
        <Iskra x={14} y={16} r={9} />
        <Iskra x={86} y={78} r={8} />
        <Iskra x={88} y={14} r={5} fill="#FFB3D1" />
        <Iskra x={12} y={80} r={5} fill="#FFB3D1" />
      </>
    ),
  },
  dvaSerdca: {
    title: 'Два сердечка',
    keywords: ['сердце', 'любовь', 'пара'],
    art: (
      <>
        <Heart k={0.62} cx={35} cy={38} fill={RED} />
        <Heart k={0.62} cx={64} cy={62} fill={PINK} />
      </>
    ),
  },
  serdceStrela: {
    title: 'Сердце со стрелой',
    keywords: ['сердце', 'любовь', 'стрела'],
    art: (
      <>
        <line x1={10} y1={86} x2={86} y2={18} stroke="#8D6E63" strokeWidth={4} strokeLinecap="round" />
        <Heart k={0.74} fill={RED} />
        <line x1={68} y1={34} x2={86} y2={18} stroke="#8D6E63" strokeWidth={4} strokeLinecap="round" />
        <polygon points="93,12 78,16 88,26" fill="#8D6E63" strokeLinejoin="round" stroke="#8D6E63" strokeWidth={2} />
        <polygon points="10,86 6,74 14,78" fill={GOLD} />
        <polygon points="10,86 22,90 18,82" fill={GOLD} />
      </>
    ),
  },
  serdceMilo: {
    title: 'Сердечко с улыбкой',
    keywords: ['сердце', 'милое', 'улыбка'],
    art: (
      <>
        <Heart fill="#FF5C8A" blik={false} />
        <Lico y={42} />
      </>
    ),
  },
  serdceShar: {
    title: 'Сердце-шарик',
    keywords: ['сердце', 'шарик', 'воздушный'],
    art: (
      <>
        <path d="M50 68Q44 76 50 84Q56 92 50 98" fill="none" stroke="#90A4AE" strokeWidth={2} strokeLinecap="round" />
        <polygon points="50,64 45,70 55,70" fill={RED_D} />
        <Heart k={0.74} cy={38} fill={RED} />
      </>
    ),
  },
  pismo: {
    title: 'Письмо с сердечком',
    keywords: ['сердце', 'валентинка', 'конверт'],
    art: (
      <>
        <rect x={9} y={24} width={82} height={58} rx={6} fill="#FFF8E1" stroke="#E0C27A" strokeWidth={2.5} />
        <path d="M12 28L50 58L88 28" fill="none" stroke="#E0C27A" strokeWidth={2.5} strokeLinejoin="round" />
        <Heart k={0.34} cy={58} fill={RED} blik={false} />
      </>
    ),
  },
  konfetti: {
    title: 'Сердечки-конфетти',
    keywords: ['сердце', 'много'],
    art: (
      <>
        <Heart k={0.46} cx={30} cy={30} fill={RED} />
        <Heart k={0.4} cx={72} cy={28} fill="#AB47BC" />
        <Heart k={0.5} cx={56} cy={70} fill={PINK} />
        <Heart k={0.28} cx={20} cy={72} fill="#FF8A65" />
        <Iskra x={84} y={58} r={6} />
        <Iskra x={44} y={46} r={4} />
      </>
    ),
  },
  molodec: {
    title: 'Молодец!',
    keywords: ['похвала', 'звезда', 'награда'],
    art: (
      <>
        <polygon points={star(50, 42, 40, 18)} fill={GOLD} stroke={GOLD_D} strokeWidth={3} strokeLinejoin="round" />
        <polygon points="4,62 14,62 14,82 4,82 9,72" fill={RED_D} />
        <polygon points="96,62 86,62 86,82 96,82 91,72" fill={RED_D} />
        <rect x={10} y={60} width={80} height={24} rx={4} fill={RED} />
        <Nadpis y={72.5} size={15}>
          Молодец!
        </Nadpis>
      </>
    ),
  },
  pyat: {
    title: 'Пятёрка',
    keywords: ['похвала', 'оценка', 'отлично', '5'],
    art: (
      <>
        <circle cx={50} cy={50} r={45} fill={RED} />
        <circle cx={50} cy={50} r={38} fill="none" stroke={W} strokeWidth={3} />
        <Nadpis y={53} size={52}>
          5
        </Nadpis>
        <Iskra x={78} y={20} r={8} />
      </>
    ),
  },
  layk: {
    title: 'Класс!',
    keywords: ['похвала', 'лайк', 'палец'],
    art: (
      <>
        <circle cx={50} cy={50} r={45} fill={BLUE} />
        <rect x={24} y={46} width={13} height={30} rx={2.5} fill={W} />
        <path d="M41 46L50 27C52 22 59 22 60 28L58 43L70 43C75 43 78 47 77 52L73 70C72 74 69 77 65 77L41 77Z" fill={W} strokeLinejoin="round" stroke={W} strokeWidth={2} />
      </>
    ),
  },
  solnyshko: {
    title: 'Солнышко',
    keywords: ['улыбка', 'солнце', 'похвала'],
    art: (
      <>
        {Array.from({ length: 12 }, (_, i) => (
          <line
            key={i}
            x1={50}
            y1={8}
            x2={50}
            y2={18}
            transform={`rotate(${i * 30} 50 50)`}
            stroke={GOLD_D}
            strokeWidth={5}
            strokeLinecap="round"
          />
        ))}
        <circle cx={50} cy={50} r={28} fill={GOLD} stroke={GOLD_D} strokeWidth={2.5} />
        <Lico y={47} />
      </>
    ),
  },
};

export const STICKER_KINDS = Object.keys(STICKERS) as StickerKind[];

interface Props {
  kind: StickerKind;
}

const vid = (k: unknown): StickerKind => (typeof k === 'string' && k in STICKERS ? (k as StickerKind) : 'serdce');

/** Тень — у самих стикеров: так они «лежат» на доске. Атрибутом, а не классом: картинка доски её сохранит. */
const TEN = 'drop-shadow(0 1.5px 1.5px rgba(40,30,60,.22))';

registerTool<Props>({
  type: 'sticker',
  category: 'stickers',
  title: 'Стикер',
  icon: <g transform="scale(0.24)">{STICKERS.serdce.art}</g>,
  hidden: true,
  version: 1,
  defaultProps: () => ({ kind: 'serdce' }),
  bounds: () => ({ x: -50, y: -50, w: 100, h: 100 }),
  deserialize: (raw) => ({ kind: vid((raw as Partial<Props> | null)?.kind) }),
  render: ({ props }) => (
    <>
      <rect x={-50} y={-50} width={100} height={100} fill="transparent" />
      <g transform="translate(-50 -50)" style={{ filter: TEN }} pointerEvents="none">
        {STICKERS[vid(props.kind)].art}
      </g>
    </>
  ),
  contextActions: () => [
    {
      kind: 'select',
      label: 'Стикер',
      key: 'kind',
      options: STICKER_KINDS.map((k) => ({ value: k, label: STICKERS[k].title })),
    },
  ],
});

for (const kind of STICKER_KINDS) {
  const s = STICKERS[kind];
  registerTool({
    type: `sticker:${kind}`,
    category: 'stickers',
    title: s.title,
    hint: 'Стикер: тяните, чтобы подвинуть; уголок рамки — размер, кружок сверху — поворот.',
    keywords: ['стикер', 'наклейка', ...(s.keywords ?? [])],
    icon: <g transform="scale(0.24)">{s.art}</g>,
    version: 1,
    defaultProps: () => ({}),
    bounds: () => ({ x: -50, y: -50, w: 100, h: 100 }),
    render: () => null,
    create: (at, api) => {
      api.addItem({ type: 'sticker', x: at.x, y: at.y, props: { kind } });
    },
  });
}
