import { describe, expect, it } from 'vitest';
import { angleDiff, angularDistance, gapMargin, normalizeAngle } from '../src/game/angle';
import { createRng } from '../src/game/rng';

const PI = Math.PI;
const TAU = 2 * PI;

describe('normalizeAngle', () => {
  it('3π → -π', () => expect(normalizeAngle(3 * PI)).toBeCloseTo(-PI));
  it('-3π → -π', () => expect(normalizeAngle(-3 * PI)).toBeCloseTo(-PI));
  it('0 → 0', () => expect(normalizeAngle(0)).toBe(0));
  it('π → -π (правая граница не включена)', () => expect(normalizeAngle(PI)).toBe(-PI));
  it('1000π → 0', () => expect(normalizeAngle(1000 * PI)).toBeCloseTo(0));
  it('крошечное отрицательное число не превращается в π', () => {
    const r = normalizeAngle(-1e-17);
    expect(r).toBeGreaterThanOrEqual(-PI);
    expect(r).toBeLessThan(PI);
  });
});

describe('angleDiff', () => {
  it('через границу ±π выбирает кратчайший путь', () => {
    expect(angleDiff(0.1, TAU - 0.1)).toBeCloseTo(-0.2);
    expect(angleDiff(TAU - 0.1, 0.1)).toBeCloseTo(0.2);
  });

  it('антисимметрия', () => {
    expect(angleDiff(0.3, 1.2)).toBeCloseTo(-angleDiff(1.2, 0.3));
    expect(angleDiff(-2.5, 2.9)).toBeCloseTo(-angleDiff(2.9, -2.5));
  });

  it('1000 случайных пар: результат в [-π, π) и from + diff ≈ to', () => {
    const next = createRng(12345);
    for (let i = 0; i < 1000; i++) {
      const from = (next() - 0.5) * 40;
      const to = (next() - 0.5) * 40;
      const d = angleDiff(from, to);
      expect(d).toBeGreaterThanOrEqual(-PI);
      expect(d).toBeLessThan(PI);
      expect(angularDistance(normalizeAngle(from + d), to)).toBeCloseTo(0, 9);
    }
  });
});

describe('angularDistance', () => {
  it('модуль разницы', () => {
    expect(angularDistance(0.1, TAU - 0.1)).toBeCloseTo(0.2);
    expect(angularDistance(1, 1)).toBe(0);
  });
});

describe('gapMargin', () => {
  it('игрок в центре проёма', () => {
    expect(gapMargin(1, 0.1, 1, 1)).toBeCloseTo(0.4);
  });
  it('игрок ровно на краю — margin ≈ 0', () => {
    expect(gapMargin(1.4, 0.1, 1, 1)).toBeCloseTo(0);
  });
  it('игрок частично вне проёма — margin < 0', () => {
    expect(gapMargin(1.5, 0.1, 1, 1)).toBeLessThan(0);
  });
  it('проём через границу ±π: игрок внутри', () => {
    const m = gapMargin(-PI + 0.1, 0.1, PI - 0.1, 1.0);
    expect(m).toBeCloseTo(0.2);
  });
});
