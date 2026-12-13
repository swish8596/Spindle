import { describe, expect, it } from 'vitest';
import { VIBRATE_HIT_MS, VIBRATE_NEAR_MISS_MS, vibrationFor } from '../src/platform/mobile';

describe('vibrationFor', () => {
  it('near-miss и удар вибрируют, остальное нет', () => {
    expect(vibrationFor('near-miss')).toBe(VIBRATE_NEAR_MISS_MS);
    expect(vibrationFor({ kind: 'hit', cause: 'ring' })).toBe(VIBRATE_HIT_MS);
    expect(vibrationFor({ kind: 'hit', cause: 'mine' })).toBe(VIBRATE_HIT_MS);
    expect(vibrationFor('flip-through')).toBe(0);
    expect(vibrationFor('safe-pass')).toBe(0);
    expect(vibrationFor({ kind: 'zone', index: 1, name: 'Ember' })).toBe(0);
  });
});
