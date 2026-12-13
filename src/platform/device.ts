// Возможности устройства и настройки пользователя.
import type { DeviceInfo } from './quality';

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

/** Параметры устройства для начального уровня автокачества */
export function deviceInfo(): DeviceInfo {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    cores: nav.hardwareConcurrency || undefined,
    memoryGb: nav.deviceMemory,
    touch: isTouchDevice(),
    // короткая сторона: от поворота экрана уровень не зависит
    screenWidth: Math.min(window.screen.width, window.screen.height),
  };
}
