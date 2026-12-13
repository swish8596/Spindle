import { describe, expect, it } from 'vitest';
import { ZONE_NAMES } from '../src/game/constants';
import { contrastRatio, hexToRgb, ICE, mixPalette, PALETTES, VOID } from '../src/scene/palettes';

describe('palettes', () => {
  it('по палитре на каждую зону', () => {
    expect(PALETTES).toHaveLength(ZONE_NAMES.length);
  });

  it('hexToRgb разбирает #rrggbb', () => {
    expect(hexToRgb('#7fd1ff')).toEqual([0x7f, 0xd1, 0xff]);
    expect(hexToRgb('#000000')).toEqual([0, 0, 0]);
  });

  it('mixPalette на концах даёт исходные палитры', () => {
    expect(mixPalette(ICE, VOID, 0)).toEqual(ICE);
    expect(mixPalette(ICE, VOID, 1)).toEqual(VOID);
  });

  it('mixPalette посередине даёт середину', () => {
    expect(mixPalette({ ...ICE, bg: '#000000' }, { ...ICE, bg: '#ffffff' }, 0.5).bg).toBe(
      '#808080',
    );
  });

  it('contrastRatio по WCAG: чёрный и белый — 21, одинаковые — 1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21);
    expect(contrastRatio('#7fd1ff', '#7fd1ff')).toBe(1);
  });

  it.each(PALETTES.map((p, i) => [ZONE_NAMES[i], p] as const))(
    '%s: accent и danger контрастны фону (≥ 4.5)',
    (_, p) => {
      expect(contrastRatio(p.accent, p.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.danger, p.bg)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
