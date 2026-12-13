// Ограничение частоты вспышек: безопасность для фоточувствительных игроков.
import { FLASH_MIN_INTERVAL } from './constants';

/** Можно ли вспыхнуть в момент now (с), если прошлая вспышка была в lastTime (с) */
export function flashAllowed(lastTime: number, now: number): boolean {
  return now - lastTime >= FLASH_MIN_INTERVAL;
}
