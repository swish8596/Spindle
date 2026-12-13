import { describe, expect, it } from 'vitest';
import { wallPosition } from '../src/game/angle';
import { CULL_BEHIND, SPEED_MAX, SPEED_START } from '../src/game/constants';
import { speedAt } from '../src/game/difficulty';
import { stepPlayer } from '../src/game/player';
import { createSpawner } from '../src/game/spawner';
import type { PlayerInput, Ring } from '../src/game/types';
import { createWorld, speedRatio, stepWorld } from '../src/game/world';

const PI = Math.PI;
const R = 6;
const right: PlayerInput = { axis: 1, flip: false };
const idle: PlayerInput = { axis: 0, flip: false };

describe('wallPosition', () => {
  const cases: [number, number, number][] = [
    [0, 0, -R],
    [PI / 2, R, 0],
    [PI, 0, R],
    [-PI / 2, -R, 0],
  ];
  it.each(cases)('угол %f → (%f, %f)', (a, x, y) => {
    const p = wallPosition(a, R);
    expect(p.x).toBeCloseTo(x);
    expect(p.y).toBeCloseTo(y);
  });
});

describe('stepWorld', () => {
  it('создаёт мир со стартовой скоростью, пустыми препятствиями и спавнером', () => {
    const w = createWorld(1);
    expect(w).toMatchObject({ speed: SPEED_START, distance: 0, time: 0, obstacles: [] });
    expect(w.spawner).toEqual(createSpawner(1));
  });

  it('двигает игрока, расстояние и время', () => {
    const w0 = createWorld(1);
    const { world: w1 } = stepWorld(w0, right, 0.1);
    expect(w1.player).toEqual(stepPlayer(w0.player, right, 0.1));
    expect(w1.distance).toBeCloseTo(SPEED_START * 0.1);
    expect(w1.time).toBeCloseTo(0.1);
  });

  it('скорость берётся из кривой сложности, исходный мир не меняется', () => {
    const w0 = { ...createWorld(1), distance: 1000, time: 5 };
    const copy = structuredClone(w0);
    const { world: w1 } = stepWorld(w0, right, 0.5);
    expect(w1.distance).toBeCloseTo(1000 + speedAt(1000) * 0.5);
    expect(w1.speed).toBeCloseTo(speedAt(w1.distance));
    expect(w1.time).toBeCloseTo(5.5);
    expect(w0).toEqual(copy);
  });

  it('ставит кольца впереди в первом же кадре', () => {
    const { world } = stepWorld(createWorld(1), idle, 1 / 60);
    expect(world.obstacles.length).toBeGreaterThan(0);
    expect(world.obstacles[0]!.z).toBeGreaterThan(0);
  });

  it('сдвигает кольца, отдаёт события пересечения и удаляет кольца позади', () => {
    const ring: Ring = {
      kind: 'ring',
      id: 99,
      z: 0.1,
      prevZ: 0.1,
      gapCenter: 0,
      gapWidth: 1,
      gapSpin: 0,
    };
    const w0 = { ...createWorld(1), obstacles: [ring] };
    const { world: w1, events } = stepWorld(w0, idle, 1 / 60);
    expect(events).toMatchObject([{ kind: 'ring', id: 99, hit: false, airborne: false }]);
    expect(w1.obstacles.find((o) => o.id === 99)).toBeDefined();

    const far = {
      ...w0,
      obstacles: [{ ...ring, z: -CULL_BEHIND + 0.01, prevZ: -CULL_BEHIND + 0.02 }],
    };
    const { world: w2, events: none } = stepWorld(far, idle, 1 / 60);
    expect(none).toEqual([]);
    expect(w2.obstacles.find((o) => o.id === 99)).toBeUndefined();
  });

  it('промах мимо проёма даёт hit', () => {
    const ring: Ring = {
      kind: 'ring',
      id: 7,
      z: 0.1,
      prevZ: 0.1,
      gapCenter: PI,
      gapWidth: 1,
      gapSpin: 0,
    };
    const { events } = stepWorld({ ...createWorld(1), obstacles: [ring] }, idle, 1 / 60);
    expect(events).toMatchObject([{ id: 7, hit: true }]);
  });
});

describe('speedRatio', () => {
  it('0 на старте и 1 на максимуме', () => {
    expect(speedRatio(SPEED_START)).toBe(0);
    expect(speedRatio(SPEED_MAX)).toBe(1);
    expect(speedRatio((SPEED_START + SPEED_MAX) / 2)).toBeCloseTo(0.5);
  });
  it('ограничена 0..1', () => {
    expect(speedRatio(0)).toBe(0);
    expect(speedRatio(SPEED_MAX * 2)).toBe(1);
  });
});
