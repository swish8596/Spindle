// Возможности устройства и настройки пользователя.
// TODO(этап 10): тип устройства, тач, DPR.

let reducedMotionForced = false;

/** Настройка игрока «Меньше анимации: вкл» действует поверх системной */
export function setReducedMotionForced(on: boolean): void {
  reducedMotionForced = on;
}

/** Пользователь просит меньше движения (система или настройка): без тряски, аберрации и волн */
export function prefersReducedMotion(): boolean {
  return reducedMotionForced || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Основной указатель — палец: подсказки управления жестами вместо клавиш */
export function isTouchDevice(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}
