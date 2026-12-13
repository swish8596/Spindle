// Детерминированный генератор случайных чисел mulberry32 для воспроизводимых забегов.
// Состояние — одно число, поэтому его можно хранить в состоянии мира и копировать.

/** Следующее состояние генератора */
export function rngAdvance(state: number): number {
  return (state + 0x6d2b79f5) >>> 0;
}

/** Значение в [0, 1), соответствующее состоянию */
export function rngValue(state: number): number {
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Возвращает функцию next(), которая выдаёт числа в [0, 1) */
export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => rngValue((s = rngAdvance(s)));
}
