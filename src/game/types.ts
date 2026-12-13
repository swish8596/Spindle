// Общие типы игры.
// Координаты: игрок всегда в z = 0, препятствия движутся к нему, z уменьшается.
// Препятствие «пересекает» игрока в кадре, где prevZ > 0 и z <= 0.

/** Состояние игрока */
export interface PlayerState {
  /** Угол на стенке трубы, [-π, π) */
  angle: number;
  /** Угловая скорость (рад/с) */
  angularVelocity: number;
  /** Текущий прыжок через центр или null */
  flip: null | { elapsed: number; fromAngle: number };
  /** Оставшаяся перезарядка прыжка (с) */
  flipCooldown: number;
}

/** Кольцо с разрывом; если gapSpin != 0, это вращающиеся врата */
export interface Ring {
  kind: 'ring';
  id: number;
  z: number;
  prevZ: number;
  /** Центр разрыва (рад) */
  gapCenter: number;
  /** Полная угловая ширина разрыва (рад) */
  gapWidth: number;
  /** Скорость вращения разрыва (рад/с) */
  gapSpin: number;
}

/** Мина в центре трубы */
export interface Mine {
  kind: 'mine';
  id: number;
  z: number;
  prevZ: number;
  radius: number;
}

export type Obstacle = Ring | Mine;

/** Событие пересечения игроком плоскости препятствия */
export type CrossingEvent =
  | {
      kind: 'ring';
      id: number;
      hit: boolean;
      margin: number;
      /** Игрок в полёте: стены в момент пересечения не опасны */
      airborne: boolean;
    }
  | { kind: 'mine'; id: number; hit: boolean };

/** Ввод игрока за кадр */
export interface PlayerInput {
  /** Направление вращения от -1 до 1 */
  axis: number;
  /** Запрос прыжка через центр */
  flip: boolean;
}
