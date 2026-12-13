import { describe, expect, it } from 'vitest';
import { ZONE_NAMES } from '../src/game/constants';
import {
  contrastRatio,
  DEFAULT_THEME,
  hexToRgb,
  ICE,
  mixPalette,
  THEMES,
  themeIndexById,
  VOID,
} from '../src/scene/palettes';

describe('palettes', () => {
  it('в каждой теме по палитре на каждую зону, id уникальны', () => {
    for (const t of THEMES) expect(t.zones).toHaveLength(ZONE_NAMES.length);
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length);
  });

  it('по умолчанию — классика с Ice первой зоной', () => {
    expect(THEMES[DEFAULT_THEME]!.id).toBe('classic');
    expect(THEMES[DEFAULT_THEME]!.zones[0]).toEqual(ICE);
  });

  it('themeIndexById находит тему, неизвестный id даёт тему по умолчанию', () => {
    expect(themeIndexById('new-year')).toBe(THEMES.findIndex((t) => t.id === 'new-year'));
    expect(themeIndexById('nope')).toBe(DEFAULT_THEME);
    expect(themeIndexById(null)).toBe(DEFAULT_THEME);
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

  it.each(THEMES.flatMap((t) => t.zones.map((p, i) => [`${t.id} ${ZONE_NAMES[i]}`, p] as const)))(
    '%s: accent и danger контрастны фону (≥ 4.5)',
    (_, p) => {
      expect(contrastRatio(p.accent, p.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.danger, p.bg)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(THEMES.flatMap((t) => t.zones.map((p, i) => [`${t.id} ${ZONE_NAMES[i]}`, p] as const)))(
    '%s: мины (danger) контрастны стене (≥ 4.5): в середине трубы мина видна на фоне стен',
    (_, p) => {
      expect(contrastRatio(p.danger, p.wall)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
