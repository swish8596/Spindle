import { describe, expect, it } from 'vitest';
import {
  formatTable,
  formatZones,
  runBalance,
  simulate,
  summarize,
  ringsBefore,
  type RunResult,
} from '../scripts/balance';
import { FIRST_RING_DISTANCE, MIN_RING_SPACING, ZONE_LENGTH } from '../src/game/constants';

describe('симуляция баланса', () => {
  it('бот с реакцией 0.15 без прыжков доживает до 30 с не меньше чем в 95% забегов', () => {
    const results: RunResult[] = [];
    for (let seed = 1; seed <= 20; seed++)
      results.push(simulate(seed, { delay: 0.15, flips: 'none' }, 30));
    expect(summarize('0.15', results).survived30).toBeGreaterThanOrEqual(0.95);
  });

  it('ringsBefore: бот без прыжков проходит ровно столько колец первой зоны', () => {
    const n = ringsBefore(5, ZONE_LENGTH);
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThanOrEqual((ZONE_LENGTH - FIRST_RING_DISTANCE) / MIN_RING_SPACING + 1);
    const r = simulate(5, { delay: 0.15, flips: 'none' }, 40);
    expect(r.zone0Passed).toBe(n);
    expect(r.zone0Rings).toBe(n);
  });

  it('summarize считает причины смертей и долю дошедших по зонам', () => {
    const base: RunResult = {
      distance: 100,
      time: 5,
      cause: null,
      bestCombo: 2,
      rings: 4,
      nearMisses: 1,
      flipThroughs: 2,
      zone0Rings: 4,
      zone0Passed: 4,
      multiRingFlips: 0,
    };
    const s = summarize('t', [
      base,
      { ...base, distance: 700, cause: 'mine', zone0Rings: 5, zone0Passed: 4 },
    ]);
    expect(s.deaths.mine).toBe(1);
    expect(s.survived).toBe(0.5);
    expect(s.zones).toEqual([
      { reached: 2, diedShare: 0 },
      { reached: 1, diedShare: 1 },
    ]);
    expect(s.zone0PassShare).toBeCloseTo(8 / 9);
    expect(s.flipShare).toBe(0.5);
  });
});

// полный прогон: npm run balance
describe.runIf(import.meta.env.BALANCE)('таблица баланса', () => {
  it('200 seed по 120 с', { timeout: 30 * 60_000 }, () => {
    const rows = runBalance();
    console.log(`\n${formatTable(rows)}\n\nДоля погибших в зоне (дошло):\n${formatZones(rows)}\n`);
    expect(rows.find((r) => r.label === '0.15 none')!.survived30).toBeGreaterThanOrEqual(0.95);
  });
});
