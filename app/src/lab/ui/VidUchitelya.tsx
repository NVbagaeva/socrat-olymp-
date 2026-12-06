'use client';

/**
 * Кнопка поверх 3D-фигуры, которую ученик повернул у себя: вернуть ракурс,
 * общий для всех (его задаёт учитель). Нажатие не должно уходить в доску
 * и в вращение — останавливаем его здесь.
 */
export function VidUchitelya({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="lab-chip lab-vid-uchitelya"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title="Фигура повёрнута только у вас. Вернуть ракурс, как у учителя"
    >
      Вид учителя
    </button>
  );
}
