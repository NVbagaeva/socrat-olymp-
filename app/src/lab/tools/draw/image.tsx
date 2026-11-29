import { registerTool } from '../../core/registry';

interface Props {
  src: string;
  w: number;
  h: number;
}

export default registerTool<Props>({
  type: 'image',
  category: 'draw',
  title: 'Изображение',
  icon: <path d="M4 5h16v14H4z" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ src: '', w: 200, h: 150 }),
  bounds: (p) => ({ x: -p.w / 2, y: -p.h / 2, w: p.w, h: p.h }),
  render: ({ props: p }) => (
    <image href={p.src} x={-p.w / 2} y={-p.h / 2} width={p.w} height={p.h} preserveAspectRatio="xMidYMid meet" />
  ),
});
