import { describe, expect, it } from 'vitest';
import { ZONE_NAMES } from '../src/game/constants';
import { timeToReach, zoneAt } from '../src/game/difficulty';
import { createWorld, stepWorld } from '../src/game/world';

const DT = 1 / 60;

describe('zoneAt', () => {
  it('границы зон', () => {
    expect(zoneAt(0)).toEqual({ index: 0, tier: 0, paletteIndex: 0, name: ZONE_NAMES[0] });
    expect(zoneAt(499.9).index).toBe(0);
    expect(zoneAt(500)).toEqual({ index: 1, tier: 1, paletteIndex: 1, name: ZONE_NAMES[1] });
    expect(zoneAt(1999)).toEqual({ index: 3, tier: 3, paletteIndex: 3, name: ZONE_NAMES[3] });
  });

  it('далёкие зоны: тир не выше 3, палитры по кругу', () => {
    expect(zoneAt(5000)).toEqual({ index: 10, tier: 3, paletteIndex: 2, name: ZONE_NAMES[2] });
  });
});

describe('timeToReach', () => {
  it('0 для пустого участка', () => {
    expect(timeToReach(100, 100)).toBe(0);
  });

  it.each([
    [0, 220],
    [1000, 1220],
    [0, 3000],
    [250.5, 260.2],
  ])('совпадает с покадровым stepWorld на %f → %f с точностью 1%%', (from, to) => {
    let world = { ...createWorld(1), distance: from };
    // спавнер не нужен, считаем только время
    world = { ...world, spawner: { ...world.spawner, nextSpawnDistance: Infinity } };
    while (world.distance < to) world = stepWorld(world, { axis: 0, flip: false }, DT).world;
    const simulated = world.time;
    expect(Math.abs(timeToReach(from, to) - simulated)).toBeLessThanOrEqual(
      Math.max(simulated * 0.01, DT),
    );
  });
});
