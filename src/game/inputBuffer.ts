// Буфер нажатия прыжка: нажатие чуть раньше конца перезарядки не пропадает.
import { FLIP_BUFFER_TIME } from './constants';

/**
 * buffer — сколько ещё секунд ждёт нажатие (0 — нажатия нет).
 * Возвращает новый буфер и flip = true в кадре, когда прыжок надо начать.
 */
export function stepFlipBuffer(
  buffer: number,
  pressedThisFrame: boolean,
  canFlip: boolean,
  dt: number,
): { buffer: number; flip: boolean } {
  const left = pressedThisFrame ? FLIP_BUFFER_TIME : Math.max(0, buffer - dt);
  if (left > 0 && canFlip) return { buffer: 0, flip: true };
  return { buffer: left, flip: false };
}
