import { describe, expect, it } from 'vitest';
import { angularDistance } from '../src/game/angle';
import {
  ANGULAR_ACCEL,
  CULL_BEHIND,
  FIRST_RING_DISTANCE,
  GAP_WIDTH_JITTER,
  GAP_WIDTH_MIN,
  GAP_WIDTH_START,
  MAX_ANGULAR_SPEED,
  MAX_RINGS_ALIVE,
  MIN_RING_SPACING,
  REACH_SAFETY,
  SPAWN_HORIZON,
  SPEED_MAX,
  SPEED_START,
} from '../src/game/constants';
import { lerp } from '../src/game/math';
import { createRng } from '../src/game/rng';
import {
  createSpawner,
  generateRing,
  reachableTravel,
  ringSpacing,
  safeHalf,
  spawnAhead,
} from '../src/game/spawner';
import type { Obstacle, Ring } from '../src/game/types';

const PI = Math.PI;

/** Кольцо с абсолютной дистанцией от старта */
type Placed = Ring & { at: number };

/** Прогоняет спавнер вперёд с шагом step, пока не наберётся n колец */
function placedRings(seed: number, n: number, step = 7): Placed[] {
  let spawner = createSpawner(seed);
  let obstacles: readonly Obstacle[] = [];
  let distance = 0;
  const seen = new Map<number, Placed>();
  while (seen.size < n) {
    const r = spawnAhead(spawner, { distance, obstacles });
    spawner = r.spawner;
    obstacles = r.obstacles;
    for (const o of obstacles) {
      if (o.kind === 'ring' && !seen.has(o.id)) seen.set(o.id, { ...o, at: o.z + distance });
    }
    distance += step;
    obstacles = obstacles
      .map((o) => ({ ...o, prevZ: o.z, z: o.z - step }))
      .filter((o) => o.z >= -CULL_BEHIND);
  }
  return [...seen.values()].slice(0, n);
}

describe('reachableTravel', () => {
  const ta = MAX_ANGULAR_SPEED / ANGULAR_ACCEL;

  it('0 при t = 0, равноускоренно до ta, дальше линейно', () => {
    expect(reachableTravel(0)).toBe(0);
    expect(reachableTravel(ta / 2)).toBeCloseTo(0.5 * ANGULAR_ACCEL * (ta / 2) ** 2);
    const atTa = 0.5 * ANGULAR_ACCEL * ta * ta;
    expect(reachableTravel(ta)).toBeCloseTo(atTa);
    expect(reachableTravel(ta + 1)).toBeCloseTo(atTa + MAX_ANGULAR_SPEED);
  });

  it('монотонно растёт', () => {
    let prev = -1;
    for (let t = 0; t < 3; t += 0.01) {
      expect(reachableTravel(t)).toBeGreaterThan(prev);
      prev = reachableTravel(t);
    }
  });
});

describe('generateRing', () => {
  it('первое кольцо всегда с центром 0', () => {
    const random = createRng(3);
    for (let i = 0; i < 50; i++) {
      const r = generateRing(null, {
        random,
        difficulty: random(),
        speed: SPEED_START,
        spacing: 30,
      });
      expect(r.gapCenter).toBe(0);
    }
  });

  it('проходимость: нужный поворот не больше доступного с запасом REACH_SAFETY', () => {
    const random = createRng(2024);
    for (let i = 0; i < 20000; i++) {
      const difficulty = random();
      const speed = lerp(SPEED_START, SPEED_MAX, random());
      const spacing = ringSpacing(difficulty, speed);
      const prev = {
        gapCenter: (random() * 2 - 1) * PI,
        gapWidth: lerp(GAP_WIDTH_MIN * 0.95, GAP_WIDTH_START * 1.05, random()),
      };
      const next = generateRing(prev, { random, difficulty, speed, spacing });
      const needed = Math.max(
        0,
        angularDistance(prev.gapCenter, next.gapCenter) -
          safeHalf(prev.gapWidth) -
          safeHalf(next.gapWidth),
      );
      expect(needed).toBeLessThanOrEqual(reachableTravel(spacing / speed) * REACH_SAFETY + 1e-9);
    }
  });

  it('ширина проёма в [MIN * 0.95, START * 1.05] и меньше 2π', () => {
    const random = createRng(9);
    const prev = { gapCenter: 0, gapWidth: GAP_WIDTH_START };
    for (let i = 0; i < 5000; i++) {
      const difficulty = random();
      const { gapWidth } = generateRing(prev, {
        random,
        difficulty,
        speed: SPEED_START,
        spacing: 30,
      });
      expect(gapWidth).toBeGreaterThanOrEqual(GAP_WIDTH_MIN * (1 - GAP_WIDTH_JITTER));
      expect(gapWidth).toBeLessThanOrEqual(GAP_WIDTH_START * (1 + GAP_WIDTH_JITTER));
      expect(gapWidth).toBeLessThan(2 * PI);
    }
  });

  it('при сложности 1 среднее смещение центра больше, чем при 0', () => {
    const meanOffset = (difficulty: number) => {
      const random = createRng(77);
      const speed = lerp(SPEED_START, SPEED_MAX, difficulty);
      const spacing = ringSpacing(difficulty, speed);
      const prev = { gapCenter: 0, gapWidth: lerp(GAP_WIDTH_START, GAP_WIDTH_MIN, difficulty) };
      let sum = 0;
      for (let i = 0; i < 2000; i++) {
        sum += angularDistance(
          0,
          generateRing(prev, { random, difficulty, speed, spacing }).gapCenter,
        );
      }
      return sum / 2000;
    };
    expect(meanOffset(1)).toBeGreaterThan(meanOffset(0));
  });
});

describe('ringSpacing', () => {
  it('не меньше MIN_RING_SPACING', () => {
    expect(ringSpacing(1, 1)).toBe(MIN_RING_SPACING);
    expect(ringSpacing(0, SPEED_START)).toBeGreaterThan(MIN_RING_SPACING);
  });
});

describe('spawnAhead', () => {
  it('одинаковый seed даёт одинаковую последовательность колец', () => {
    expect(placedRings(42, 300)).toEqual(placedRings(42, 300));
    expect(placedRings(42, 50)).not.toEqual(placedRings(43, 50));
  });

  it('расстояние между кольцами не меньше MIN_RING_SPACING, дистанция строго растёт', () => {
    for (const seed of [1, 2, 3]) {
      const rings = placedRings(seed, 600, 13);
      for (let i = 1; i < rings.length; i++) {
        expect(rings[i]!.at - rings[i - 1]!.at).toBeGreaterThanOrEqual(MIN_RING_SPACING - 1e-9);
      }
    }
  });

  it('z колец в списке строго возрастает', () => {
    let spawner = createSpawner(5);
    let obstacles: readonly Obstacle[] = [];
    for (let distance = 0; distance < 3000; distance += 11) {
      obstacles = obstacles.map((o) => ({ ...o, z: o.z - 11 })).filter((o) => o.z >= -CULL_BEHIND);
      ({ spawner, obstacles } = spawnAhead(spawner, { distance, obstacles }));
      for (let i = 1; i < obstacles.length; i++) {
        expect(obstacles[i]!.z).toBeGreaterThan(obstacles[i - 1]!.z);
      }
    }
  });

  it('заполняет до SPAWN_HORIZON, первое кольцо не ближе FIRST_RING_DISTANCE', () => {
    const { spawner, obstacles } = spawnAhead(createSpawner(1), { distance: 0, obstacles: [] });
    expect(obstacles.length).toBeGreaterThan(0);
    expect(obstacles.length).toBeLessThanOrEqual(MAX_RINGS_ALIVE);
    expect(obstacles[0]!.z).toBeGreaterThanOrEqual(FIRST_RING_DISTANCE);
    expect(obstacles.at(-1)!.z).toBeLessThan(SPAWN_HORIZON);
    expect(spawner.nextSpawnDistance).toBeGreaterThanOrEqual(SPAWN_HORIZON);
  });

  it('повторный вызов без движения ничего не добавляет', () => {
    const first = spawnAhead(createSpawner(1), { distance: 0, obstacles: [] });
    const second = spawnAhead(first.spawner, { distance: 0, obstacles: first.obstacles });
    expect(second.obstacles).toEqual(first.obstacles);
    expect(second.spawner).toEqual(first.spawner);
  });

  it('не превышает MAX_RINGS_ALIVE', () => {
    const many: Obstacle[] = Array.from({ length: MAX_RINGS_ALIVE }, (_, i) => ({
      kind: 'ring',
      id: 1000 + i,
      z: i,
      prevZ: i,
      gapCenter: 0,
      gapWidth: 1,
      gapSpin: 0,
    }));
    expect(spawnAhead(createSpawner(1), { distance: 0, obstacles: many }).obstacles).toBe(many);
  });

  it('не меняет переданное состояние', () => {
    const spawner = createSpawner(8);
    const obstacles: Obstacle[] = [];
    const copy = structuredClone(spawner);
    spawnAhead(spawner, { distance: 0, obstacles });
    expect(spawner).toEqual(copy);
    expect(obstacles).toEqual([]);
  });
});
