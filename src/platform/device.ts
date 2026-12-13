// Возможности устройства и настройки пользователя.
// TODO(этап 10): тип устройства, тач, DPR.

/** Пользователь просит меньше движения: без тряски, аберрации и волн */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Основной указатель — палец: подсказки управления жестами вместо клавиш */
export function isTouchDevice(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}
