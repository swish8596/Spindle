// Чистая логика жестов: ось по смещению пальца и распознавание свайпа прыжка.
import {
  SWIPE_MAX_MS,
  SWIPE_MAX_SLOPE,
  SWIPE_MIN_DY,
  TOUCH_RANGE_FRACTION,
} from '../game/constants';

/** Смещение пальца (px), при котором ось достигает ±1 */
export function touchRange(viewportWidth: number, sensitivity: number): number {
  return (viewportWidth * TOUCH_RANGE_FRACTION) / sensitivity;
}

/** «Джойстик по смещению»: ось от -1 до 1 по сдвигу пальца от якоря */
export function touchAxis(
  startX: number,
  currentX: number,
  viewportWidth: number,
  sensitivity: number,
): number {
  const axis = (currentX - startX) / touchRange(viewportWidth, sensitivity);
  return Math.min(1, Math.max(-1, axis));
}

/** Быстрый, почти вертикальный свайп вверх */
export function isFlipSwipe(dx: number, dy: number, dtMs: number): boolean {
  return dy < -SWIPE_MIN_DY && Math.abs(dx) < Math.abs(dy) * SWIPE_MAX_SLOPE && dtMs < SWIPE_MAX_MS;
}
