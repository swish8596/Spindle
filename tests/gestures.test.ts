import { describe, expect, it } from 'vitest';
import { isFlipSwipe, touchAxis } from '../src/input/gestures';

const W = 1000; // полный наклон при смещении 120 px

describe('touchAxis', () => {
  it('нейтральная зона: без смещения ось 0, малое смещение — малая ось', () => {
    expect(touchAxis(500, 500, W, 1)).toBe(0);
    expect(Math.abs(touchAxis(500, 506, W, 1))).toBeLessThan(0.1);
  });

  it('полный наклон даёт ±1 и не выходит за предел', () => {
    expect(touchAxis(500, 620, W, 1)).toBeCloseTo(1);
    expect(touchAxis(500, 380, W, 1)).toBeCloseTo(-1);
    expect(touchAxis(500, 900, W, 1)).toBe(1);
    expect(touchAxis(500, 0, W, 1)).toBe(-1);
  });

  it('чувствительность сокращает нужное смещение', () => {
    expect(touchAxis(500, 560, W, 2)).toBeCloseTo(1);
  });
});

describe('isFlipSwipe', () => {
  it('быстрый свайп вверх распознаётся', () => {
    expect(isFlipSwipe(10, -80, 150)).toBe(true);
  });

  it('диагональный свайп — нет', () => {
    expect(isFlipSwipe(70, -80, 150)).toBe(false);
  });

  it('медленный свайп — нет', () => {
    expect(isFlipSwipe(0, -80, 400)).toBe(false);
  });

  it('короткий или вниз — нет', () => {
    expect(isFlipSwipe(0, -30, 100)).toBe(false);
    expect(isFlipSwipe(0, 80, 100)).toBe(false);
  });
});
