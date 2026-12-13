import { describe, expect, it } from 'vitest';
import { DEATH_RESTART_DELAY } from '../src/game/constants';
import { GAME_OVER_DELAY_MS } from '../src/ui/constants';

describe('ui constants', () => {
  it('экран смерти появляется не раньше, чем доступен рестарт: подсказка не врёт', () => {
    expect(GAME_OVER_DELAY_MS / 1000).toBeGreaterThanOrEqual(DEATH_RESTART_DELAY);
  });
});
