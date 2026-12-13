import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import { PALETTE_TRANSITION_TIME } from '../src/game/constants';
import { createPaletteController, lerpColorHsl } from '../src/scene/paletteController';
import { EMBER, ICE, THEMES, themeIndexById } from '../src/scene/palettes';

const hex = (c: Color) => '#' + c.getHexString();

describe('createPaletteController', () => {
  it('стартует с Ice', () => {
    const c = createPaletteController();
    expect(hex(c.colors.bg)).toBe(ICE.bg);
    expect(hex(c.colors.accent)).toBe(ICE.accent);
  });

  it('onChange: при создании и в кадрах перехода, в покое не вызывается', () => {
    const seen: string[] = [];
    const c = createPaletteController(0, (colors) => seen.push(hex(colors.accent)));
    expect(seen).toEqual([ICE.accent]);
    c.update(0, 0, 1);
    expect(seen).toHaveLength(1);
    c.update(0, 1, PALETTE_TRANSITION_TIME / 2);
    c.update(0, 1, PALETTE_TRANSITION_TIME);
    expect(seen).toHaveLength(3);
    expect(seen.at(-1)).toBe(EMBER.accent);
    c.update(0, 1, 1);
    expect(seen).toHaveLength(3);
  });

  it('плавно доходит до палитры зоны и не меняет объекты Color', () => {
    const c = createPaletteController();
    const accent = c.colors.accent;
    c.update(0, 1, PALETTE_TRANSITION_TIME / 2);
    expect(hex(c.colors.accent)).not.toBe(ICE.accent);
    expect(hex(c.colors.accent)).not.toBe(EMBER.accent);
    c.update(0, 1, PALETTE_TRANSITION_TIME);
    expect(hex(c.colors.accent)).toBe(EMBER.accent);
    expect(hex(c.colors.danger)).toBe(EMBER.danger);
    expect(c.colors.accent).toBe(accent);
  });

  it('возврат к Ice при рестарте посреди перехода', () => {
    const c = createPaletteController();
    c.update(0, 1, PALETTE_TRANSITION_TIME / 2);
    c.update(0, 0, PALETTE_TRANSITION_TIME);
    expect(hex(c.colors.wall)).toBe(ICE.wall);
  });

  it('смена темы переводит к палитре той же зоны в новой теме', () => {
    const c = createPaletteController();
    const ny = themeIndexById('new-year');
    c.update(ny, 2, PALETTE_TRANSITION_TIME);
    expect(hex(c.colors.bg)).toBe(THEMES[ny]!.zones[2]!.bg);
  });

  it('зимний декор плавно включается с новогодней темой и выключается с классикой', () => {
    const c = createPaletteController();
    expect(c.winter.value).toBe(0);
    const ny = themeIndexById('new-year');
    c.update(ny, 0, PALETTE_TRANSITION_TIME / 2);
    expect(c.winter.value).toBeGreaterThan(0);
    expect(c.winter.value).toBeLessThan(1);
    c.update(ny, 0, PALETTE_TRANSITION_TIME);
    expect(c.winter.value).toBe(1);
    c.update(0, 0, PALETTE_TRANSITION_TIME);
    expect(c.winter.value).toBe(0);
    expect(createPaletteController(ny).winter.value).toBe(1);
  });

  it('стартовая тема ставится сразу, без перехода', () => {
    const ny = themeIndexById('new-year');
    const c = createPaletteController(ny);
    expect(hex(c.colors.accent)).toBe(THEMES[ny]!.zones[0]!.accent);
  });
});

describe('lerpColorHsl', () => {
  const hsl = { h: 0, s: 0, l: 0 };

  it('голубой в оранжевый идёт без серого посередине', () => {
    const mid = lerpColorHsl(new Color(), new Color(ICE.accent), new Color(EMBER.accent), 0.5);
    expect(mid.getHSL(hsl).s).toBeGreaterThan(0.9);
    // смешение RGB даёт почти серый: так было до исправления
    const rgb = new Color().lerpColors(new Color(ICE.accent), new Color(EMBER.accent), 0.5);
    expect(rgb.getHSL(hsl).s).toBeLessThan(0.6);
  });

  it('оттенок идёт кратчайшей дугой через 0', () => {
    const a = new Color().setHSL(0.95, 1, 0.5);
    const b = new Color().setHSL(0.05, 1, 0.5);
    const h = lerpColorHsl(new Color(), a, b, 0.5).getHSL(hsl).h;
    expect(Math.min(h, 1 - h)).toBeLessThan(0.02);
  });

  it('концы совпадают с исходными цветами', () => {
    const a = new Color(ICE.wall);
    const b = new Color(EMBER.wall);
    expect(hex(lerpColorHsl(new Color(), a, b, 0))).toBe(ICE.wall);
    expect(hex(lerpColorHsl(new Color(), a, b, 1))).toBe(EMBER.wall);
  });
});
