import { useSyncExternalStore } from 'react';

/**
 * Кто вращает 3D-фигуры для всех. Ракурс фигуры (поворот тела, вид на
 * 3D-чертёж задачи из банка) хранится в объекте доски и уходит всем.
 * В комнате это право у ведущего (учителя); ученики вращают для всех,
 * только если учитель включил правило «Ученики вращают». Иначе ученик
 * крутит фигуру у себя: его ракурс никуда не уходит, а если чужой браузер
 * всё же прислал поворот от ученика, участники его не принимают
 * (ToolDef.fromGuest). Состояние задаёт Collab — при входе в комнату,
 * смене правил и выходе.
 */
export interface Vrashchenie {
  /** Мой поворот уходит всем: вне комнаты, у ведущего, или ученикам разрешено. */
  obshchiy: boolean;
  /** Правило комнаты: ученики вращают для всех. Вне комнаты — true. */
  uchenikiVrashchayut: boolean;
}

const VNE_KOMNATY: Vrashchenie = { obshchiy: true, uchenikiVrashchayut: true };
let sostoyanie: Vrashchenie = VNE_KOMNATY;
const slushateli = new Set<() => void>();

export function vrashchenie(): Vrashchenie {
  return sostoyanie;
}

export function zadatVrashchenie(v: { vKomnate: boolean; vedushchiy: boolean; uchenikiVrashchayut: boolean }) {
  const next: Vrashchenie = !v.vKomnate
    ? VNE_KOMNATY
    : { obshchiy: v.vedushchiy || v.uchenikiVrashchayut, uchenikiVrashchayut: v.uchenikiVrashchayut };
  if (next.obshchiy === sostoyanie.obshchiy && next.uchenikiVrashchayut === sostoyanie.uchenikiVrashchayut) return;
  sostoyanie = next;
  slushateli.forEach((f) => f());
}

function podpisatsya(f: () => void) {
  slushateli.add(f);
  return () => {
    slushateli.delete(f);
  };
}

/** Мой поворот уходит всем? (Для React.) */
export function useVrashchenieObshchee(): boolean {
  return useSyncExternalStore(podpisatsya, () => sostoyanie.obshchiy, () => true);
}

/**
 * Изменение пришло не от ведущего: ракурс оставляем свой, если ученикам
 * вращать для всех не разрешено. Остальные поля принимаем как есть.
 */
export function ostavitSvoyRakurs<P extends object>(chuzhie: P, svoi: P | undefined, polya: readonly (keyof P)[]): P {
  if (sostoyanie.uchenikiVrashchayut || svoi === undefined) return chuzhie;
  const out = { ...chuzhie };
  for (const k of polya) out[k] = svoi[k];
  return out;
}
