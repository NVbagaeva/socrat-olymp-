'use client';

import { Component, lazy, Suspense, useMemo, type ReactNode } from 'react';

/**
 * 3D-чертёж задачи из банка на доске. Картинка — тот же SVG, что на
 * листе; живой чертёж (код вращения и KaTeX подписей) грузится отдельным
 * куском только после «Вращать». Данные фигуры битые или живой чертёж
 * упал — остаётся картинка с подписью, задача решается и так. (Кусок не
 * приехал — Next сам перезагружает страницу.)
 */
const Zhivoy = lazy(() =>
  import('@/components/stereo/Zhivoy3d').then((m) => ({
    default: function ZhivoyIzJson({ json }: { json: string }) {
      const d = useMemo(() => m.razobrat3d(json), [json]);
      // Пустое место хуже картинки: пусть сработает запасной вариант
      if (d === null) throw new Error('Данные 3D-фигуры не разобрались');
      return <m.Zhivoy3d d={d} />;
    },
  })),
);

export const NET_VRASHCHENIYA = 'Вращение недоступно на этом устройстве';

class Zapasnoy extends Component<{ zapas: ReactNode; children: ReactNode }, { oshibka: boolean }> {
  override state = { oshibka: false };
  static getDerivedStateFromError() {
    return { oshibka: true };
  }
  override componentDidCatch(e: unknown) {
    console.error('3D-фигура задачи не поднялась', e);
  }
  override render() {
    return this.state.oshibka ? this.props.zapas : this.props.children;
  }
}

export function Kartinka({ svg, podpis }: { svg: string; podpis?: string }) {
  return (
    <>
      <span className="lab-bank__kartinka" dangerouslySetInnerHTML={{ __html: svg }} />
      {podpis ? <span className="lab-bank__net-3d">{podpis}</span> : null}
    </>
  );
}

/** Живой чертёж; пока кусок едет — картинка, не поднялся — картинка с подписью. */
export function ZhivayaFigura({ svg, json }: { svg: string; json: string }) {
  return (
    <Zapasnoy zapas={<Kartinka svg={svg} podpis={NET_VRASHCHENIYA} />}>
      <Suspense fallback={<Kartinka svg={svg} />}>
        <Zhivoy json={json} />
      </Suspense>
    </Zapasnoy>
  );
}
