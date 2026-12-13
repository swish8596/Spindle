import { describe, expect, it } from 'vitest';
import { createRng } from '../src/game/rng';

const take = (seed: number, n: number) => {
  const next = createRng(seed);
  return Array.from({ length: n }, () => next());
};

describe('createRng', () => {
  it('одинаковый seed даёт одинаковую последовательность', () => {
    expect(take(42, 100)).toEqual(take(42, 100));
  });

  it('разные seed дают разные последовательности', () => {
    expect(take(1, 10)).not.toEqual(take(2, 10));
  });

  it('все значения в [0, 1)', () => {
    for (const v of take(7, 10000)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
