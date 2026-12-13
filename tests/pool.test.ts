import { describe, expect, it } from 'vitest';
import { acquire, createPool } from '../src/scene/pool';

describe('IndexPool', () => {
  it('выдаёт слоты по порядку, все разные, пока пул не полон', () => {
    const pool = createPool(4);
    expect([acquire(pool), acquire(pool), acquire(pool), acquire(pool)]).toEqual([0, 1, 2, 3]);
  });

  it('полный пул отдаёт самый старый слот и не растёт', () => {
    const pool = createPool(3);
    for (let i = 0; i < 3; i++) acquire(pool);
    expect(acquire(pool)).toBe(0);
    expect(acquire(pool)).toBe(1);
    for (let i = 0; i < 100; i++) expect(acquire(pool)).toBeLessThan(3);
    expect(pool.size).toBe(3);
  });
});
