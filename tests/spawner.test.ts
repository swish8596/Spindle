import { describe, expect, it } from 'vitest';
import { angularDistance } from '../src/game/angle';
import {
  ANGULAR_ACCEL,
  CULL_BEHIND,
  FIRST_RING_DISTANCE,
  GATE_SPIN_MAX,
  GATE_SPIN_MIN,
  GAP_WIDTH_JITTER,
  GAP_WIDTH_MIN,
  GAP_WIDTH_START,
  MAX_ANGULAR_SPEED,
  MAX_MINES_ALIVE,
  MAX_RINGS_ALIVE,
  MIN_RING_SPACING,
  REACH_SAFETY,
  SPAWN_HORIZON,
  SPEED_MAX,
  SPEED_START,
  ZONE_LENGTH,
} from '../src/game/constants';
import { zoneAt } from '../src/game/difficulty';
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
import { createWorld, stepWorld } from '../src/game/world';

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

/** Все препятствия с абсолютной дистанцией меньше until; спавнер прогоняется с шагом step */
function placedUntil(seed: number, until: number, step = 7): (Obstacle & { at: number })[] {
  let spawner = createSpawner(seed);
  let obstacles: readonly Obstacle[] = [];
  const seen = new Map<number, Obstacle & { at: number }>();
  for (let distance = 0; distance < until; distance += step) {
    ({ spawner, obstacles } = spawnAhead(spawner, { distance, obstacles }));
    for (const o of obstacles) if (!seen.has(o.id)) seen.set(o.id, { ...o, at: o.z + distance });
    obstacles = obstacles
      .map((o) => ({ ...o, prevZ: o.z, z: o.z - step }))
      .filter((o) => o.z >= -CULL_BEHIND);
  }
  return [...seen.values()].filter((o) => o.at < until);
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

  it('проходимость колец и врат: нужный поворот не больше доступного с запасом REACH_SAFETY', () => {
    const random = createRng(2024);
    for (let i = 0; i < 20000; i++) {
      const difficulty = random();
      const speed = lerp(SPEED_START, SPEED_MAX, random());
      const spacing = ringSpacing(difficulty, speed);
      const prev = {
        gapCenter: (random() * 2 - 1) * PI,
        gapWidth: lerp(GAP_WIDTH_MIN * 0.95, GAP_WIDTH_START * 1.05, random()),
        gate: random() < 0.5,
      };
      const gate = random() < 0.5;
      const next = generateRing(prev, { random, difficulty, speed, spacing, gate });
      const needed = Math.max(
        0,
        angularDistance(prev.gapCenter, next.gapCenter) -
          safeHalf(prev.gapWidth, prev.gate) -
          safeHalf(next.gapWidth, gate),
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

  it('z колец строго возрастает, z всех препятствий не убывает, мин не больше MAX_MINES_ALIVE', () => {
    let spawner = createSpawner(5);
    let obstacles: readonly Obstacle[] = [];
    for (let distance = 0; distance < 6000; distance += 11) {
      obstacles = obstacles.map((o) => ({ ...o, z: o.z - 11 })).filter((o) => o.z >= -CULL_BEHIND);
      ({ spawner, obstacles } = spawnAhead(spawner, { distance, obstacles }));
      const rings = obstacles.filter((o) => o.kind === 'ring');
      for (let i = 1; i < rings.length; i++) expect(rings[i]!.z).toBeGreaterThan(rings[i - 1]!.z);
      for (let i = 1; i < obstacles.length; i++) {
        expect(obstacles[i]!.z).toBeGreaterThanOrEqual(obstacles[i - 1]!.z);
      }
      expect(obstacles.length - rings.length).toBeLessThanOrEqual(MAX_MINES_ALIVE);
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

describe('мины и врата по зонам', () => {
  const isGate = (o: Obstacle) => o.kind === 'ring' && o.gapSpin !== 0;

  it('в первых ZONE_LENGTH единицах только обычные кольца', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const zone0 = placedUntil(seed, ZONE_LENGTH);
      expect(zone0.length).toBeGreaterThan(0);
      expect(zone0.every((o) => o.kind === 'ring' && o.gapSpin === 0)).toBe(true);
    }
  });

  it('в зоне 1 есть мины, но нет врат; с зоны 2 есть и то и другое', () => {
    const all = [1, 2, 3, 4, 5].flatMap((seed) => placedUntil(seed, 4 * ZONE_LENGTH));
    const inZone = (o: { at: number }, i: number) => zoneAt(o.at).index === i;
    expect(all.some((o) => o.kind === 'mine' && inZone(o, 1))).toBe(true);
    expect(all.some((o) => isGate(o) && inZone(o, 1))).toBe(false);
    for (const i of [2, 3]) {
      expect(all.some((o) => o.kind === 'mine' && inZone(o, i))).toBe(true);
      expect(all.some((o) => isGate(o) && inZone(o, i))).toBe(true);
    }
  });

  it('частота мин в связке с кольцом в зоне 1 — 0.3 ± 0.07 на 2000 колец', () => {
    let rings = 0;
    let withMine = 0;
    for (let seed = 1; rings < 2000; seed++) {
      const placed = placedUntil(seed, 2 * ZONE_LENGTH).filter((o) => zoneAt(o.at).index === 1);
      const mines = placed.filter((o) => o.kind === 'mine').map((o) => o.at);
      for (const r of placed) {
        if (r.kind !== 'ring') continue;
        rings++;
        if (mines.some((at) => Math.abs(at - r.at) < 1e-6)) withMine++;
      }
    }
    expect(withMine / rings).toBeGreaterThan(0.23);
    expect(withMine / rings).toBeLessThan(0.37);
  });

  it('мина стоит либо на z кольца, либо ровно посередине между соседними кольцами', () => {
    for (const seed of [1, 2, 3]) {
      const placed = placedUntil(seed, 8 * ZONE_LENGTH);
      const rings = placed.filter((o) => o.kind === 'ring').map((o) => o.at);
      let mines = 0;
      for (const m of placed) {
        if (m.kind !== 'mine') continue;
        mines++;
        const i = rings.findIndex((at) => at > m.at - 1e-6);
        // следующее кольцо могло не попасть в выборку на её краю
        if (i < 0) continue;
        const onRing = Math.abs(rings[i]! - m.at) < 1e-6;
        const midway = i > 0 && Math.abs((rings[i - 1]! + rings[i]!) / 2 - m.at) < 1e-6;
        expect(onRing || midway).toBe(true);
      }
      expect(mines).toBeGreaterThan(0);
    }
  });

  it('модуль gapSpin врат в [GATE_SPIN_MIN, GATE_SPIN_MAX], встречаются оба знака', () => {
    const gates = [1, 2, 3].flatMap((seed) =>
      placedUntil(seed, 8 * ZONE_LENGTH).filter((o): o is Ring & { at: number } => isGate(o)),
    );
    expect(gates.length).toBeGreaterThan(20);
    for (const g of gates) {
      expect(Math.abs(g.gapSpin)).toBeGreaterThanOrEqual(GATE_SPIN_MIN);
      expect(Math.abs(g.gapSpin)).toBeLessThanOrEqual(GATE_SPIN_MAX);
    }
    expect(gates.some((g) => g.gapSpin > 0)).toBe(true);
    expect(gates.some((g) => g.gapSpin < 0)).toBe(true);
  });

  it('фактический центр врат при пересечении отличается от планового не больше чем на 0.03 рад', () => {
    let world = createWorld(3);
    const planned = new Map<number, number>();
    let newestId = -1;
    let checked = 0;
    while (checked < 500) {
      const r = stepWorld(world, { axis: 0, flip: false }, 1 / 60);
      world = r.world;
      // плановый центр самого нового кольца спавнер хранит в lastRing
      const newest = [...world.obstacles].reverse().find((o) => o.kind === 'ring');
      if (newest && newest.id !== newestId) {
        newestId = newest.id;
        if (isGate(newest)) planned.set(newest.id, world.spawner.lastRing!.gapCenter);
      }
      for (const e of r.events) {
        const plan = planned.get(e.id);
        if (e.kind !== 'ring' || plan === undefined) continue;
        const gate = world.obstacles.find((o) => o.id === e.id) as Ring;
        expect(angularDistance(gate.gapCenter, plan)).toBeLessThanOrEqual(0.03);
        checked++;
      }
    }
  });
});
