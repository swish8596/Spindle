import { describe, expect, it } from 'vitest';
import { DIFFICULTY_RAMP_DISTANCE, SPEED_MAX, SPEED_START } from '../src/game/constants';
import { difficultyAt, speedAt } from '../src/game/difficulty';

describe('difficultyAt', () => {
  it('0 на старте и 1 после разгона', () => {
    expect(difficultyAt(0)).toBe(0);
    expect(difficultyAt(DIFFICULTY_RAMP_DISTANCE)).toBe(1);
    expect(difficultyAt(DIFFICULTY_RAMP_DISTANCE * 5)).toBe(1);
    expect(difficultyAt(-100)).toBe(0);
  });

  it('монотонно не убывает и растёт быстрее в начале (easeOutQuad)', () => {
    let prev = -1;
    for (let d = 0; d <= DIFFICULTY_RAMP_DISTANCE * 1.2; d += 10) {
      const v = difficultyAt(d);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
    expect(difficultyAt(DIFFICULTY_RAMP_DISTANCE / 2)).toBeCloseTo(0.75);
  });
});

describe('speedAt', () => {
  it('от SPEED_START до SPEED_MAX', () => {
    expect(speedAt(0)).toBe(SPEED_START);
    expect(speedAt(DIFFICULTY_RAMP_DISTANCE)).toBe(SPEED_MAX);
    expect(speedAt(DIFFICULTY_RAMP_DISTANCE / 2)).toBeCloseTo(
      SPEED_START + 0.75 * (SPEED_MAX - SPEED_START),
    );
  });
});
