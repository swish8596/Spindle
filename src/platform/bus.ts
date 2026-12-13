// Минимальная типизированная шина событий. Через неё сцена раздаёт feedback забега
// звуку, частицам и интерфейсу; игровая логика о ней не знает.
import type { Feedback } from '../game/scoring';

export function createBus<T>() {
  const listeners = new Set<(event: T) => void>();
  const off = (fn: (event: T) => void) => void listeners.delete(fn);
  return {
    /** Подписка; возвращает отписку */
    on(fn: (event: T) => void): () => void {
      listeners.add(fn);
      return () => off(fn);
    },
    off,
    emit(event: T): void {
      for (const fn of listeners) fn(event);
    },
  };
}

export const feedbackBus = createBus<Feedback>();
