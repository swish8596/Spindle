import { describe, expect, it } from 'vitest';
import { wallPosition } from '../src/game/angle';
import { SPEED_MAX, SPEED_START } from '../src/game/constants';
import { stepPlayer } from '../src/game/player';
import type { PlayerInput } from '../src/game/types';
import { createWorld, speedRatio, stepWorld } from '../src/game/world';

const PI = Math.PI;
const R = 6;
const right: PlayerInput = { axis: 1, flip: false };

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
  it('создаёт мир со стартовой скоростью', () => {
    const w = createWorld();
    expect(w).toMatchObject({ speed: SPEED_START, distance: 0, time: 0 });
  });

  it('двигает игрока, расстояние и время', () => {
    const w0 = createWorld();
    const w1 = stepWorld(w0, right, 0.1);
    expect(w1.player).toEqual(stepPlayer(w0.player, right, 0.1));
    expect(w1.distance).toBeCloseTo(SPEED_START * 0.1);
    expect(w1.time).toBeCloseTo(0.1);
    expect(w1.speed).toBe(SPEED_START);
  });

  it('учитывает текущую скорость и не меняет исходный мир', () => {
    const w0 = { ...createWorld(), speed: 30, distance: 100, time: 5 };
    const copy = structuredClone(w0);
    const w1 = stepWorld(w0, right, 0.5);
    expect(w1.distance).toBeCloseTo(115);
    expect(w1.time).toBeCloseTo(5.5);
    expect(w0).toEqual(copy);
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
