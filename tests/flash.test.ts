import { describe, expect, it } from 'vitest';
import { FLASH_MIN_INTERVAL } from '../src/game/constants';
import { flashAllowed } from '../src/game/flash';

describe('flashAllowed', () => {
  it('первая вспышка разрешена всегда', () => {
    expect(flashAllowed(-Infinity, 0)).toBe(true);
  });

  it('следующая — не раньше чем через FLASH_MIN_INTERVAL', () => {
    expect(flashAllowed(10, 10 + FLASH_MIN_INTERVAL - 0.01)).toBe(false);
    expect(flashAllowed(10, 10 + FLASH_MIN_INTERVAL)).toBe(true);
  });

  it('за секунду при событиях каждый кадр не больше 4 вспышек, интервал не короче 0.25 с', () => {
    expect(FLASH_MIN_INTERVAL).toBeGreaterThanOrEqual(0.25);
    let last = -Infinity;
    let flashes = 0;
    for (let frame = 0; frame < 60; frame++) {
      const now = frame / 60;
      if (flashAllowed(last, now)) {
        last = now;
        flashes++;
      }
    }
    expect(flashes).toBeLessThanOrEqual(4);
  });
});
