import { describe, expect, it } from 'vitest';
import {
  COMBO_KEEP_MARGIN,
  COMBO_MAX,
  COMBO_STEP,
  FLIP_THROUGH_POINTS,
  NEAR_MISS_MARGIN,
  RING_BASE_POINTS,
} from '../src/game/constants';
import { applyRingPass, multiplier, totalScore } from '../src/game/scoring';

const zero = { bonus: 0, combo: 0 };
const NEAR = NEAR_MISS_MARGIN / 2;
const KEEP = (NEAR_MISS_MARGIN + COMBO_KEEP_MARGIN) / 2;
const SAFE = COMBO_KEEP_MARGIN + 0.5;

describe('multiplier', () => {
  it('1 без комбо и растёт на COMBO_STEP', () => {
    expect(multiplier(0)).toBe(1);
    expect(multiplier(1)).toBe(1 + COMBO_STEP);
    expect(multiplier(COMBO_MAX)).toBe(1 + COMBO_MAX * COMBO_STEP);
  });
});

describe('applyRingPass', () => {
  it('near miss копит combo и множитель', () => {
    const a = applyRingPass(zero, NEAR, false);
    expect(a.feedback).toBe('near-miss');
    // множитель берётся от уже увеличенного combo
    expect(a.state).toEqual({ combo: 1, bonus: RING_BASE_POINTS * multiplier(1) });
    const b = applyRingPass(a.state, NEAR, false);
    expect(b.state).toEqual({
      combo: 2,
      bonus: RING_BASE_POINTS * (multiplier(1) + multiplier(2)),
    });
  });

  it('margin между NEAR_MISS_MARGIN и COMBO_KEEP_MARGIN combo не меняет', () => {
    for (const m of [NEAR_MISS_MARGIN, KEEP, COMBO_KEEP_MARGIN - 1e-6]) {
      const r = applyRingPass({ bonus: 5, combo: 3 }, m, false);
      expect(r.feedback).toBe('safe-pass');
      expect(r.state).toEqual({ combo: 3, bonus: 5 + RING_BASE_POINTS * multiplier(3) });
    }
  });

  it('margin COMBO_KEEP_MARGIN и больше сбрасывает combo, бонус без множителя', () => {
    for (const m of [COMBO_KEEP_MARGIN, SAFE]) {
      const r = applyRingPass({ bonus: 5, combo: 3 }, m, false);
      expect(r.feedback).toBe('combo-break');
      expect(r.state).toEqual({ combo: 0, bonus: 5 + RING_BASE_POINTS });
    }
  });

  it('слишком безопасный проход без комбо — safe-pass', () => {
    const r = applyRingPass(zero, SAFE, false);
    expect(r.feedback).toBe('safe-pass');
    expect(r.state).toEqual({ combo: 0, bonus: RING_BASE_POINTS });
  });

  it('combo не выше COMBO_MAX', () => {
    let s = zero;
    for (let i = 0; i < COMBO_MAX + 5; i++) s = applyRingPass(s, NEAR, i % 2 === 0).state;
    expect(s.combo).toBe(COMBO_MAX);
    const next = applyRingPass(s, NEAR, false).state;
    expect(next.bonus - s.bonus).toBe(RING_BASE_POINTS * multiplier(COMBO_MAX));
  });

  it('flip-through даёт combo и бонус при любом margin', () => {
    for (const m of [NEAR, SAFE, -1]) {
      const r = applyRingPass({ bonus: 0, combo: 2 }, m, true);
      expect(r.feedback).toBe('flip-through');
      expect(r.state).toEqual({ combo: 3, bonus: FLIP_THROUGH_POINTS * multiplier(3) });
    }
  });

  it('не меняет исходное состояние', () => {
    const s = { bonus: 1, combo: 1 };
    applyRingPass(s, NEAR, false);
    expect(s).toEqual({ bonus: 1, combo: 1 });
  });
});

describe('totalScore', () => {
  it('сумма целых частей дистанции и бонуса', () => {
    expect(totalScore(0, 0)).toBe(0);
    expect(totalScore(10.9, 2.9)).toBe(12);
    expect(totalScore(0.5, 0.5)).toBe(0);
  });
});
