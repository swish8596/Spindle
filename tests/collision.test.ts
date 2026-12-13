import { describe, expect, it } from 'vitest';
import {
  advanceObstacles,
  collectCrossings,
  isMineCollisionActive,
  isWallCollisionActive,
} from '../src/game/collision';
import { FLIP_DURATION, FLIP_MINE_DANGER_END, FLIP_MINE_DANGER_START } from '../src/game/constants';
import { createPlayer } from '../src/game/player';
import type { Mine, Obstacle, PlayerState, Ring } from '../src/game/types';

const PI = Math.PI;

const ring = (o: Partial<Ring> = {}): Ring => ({
  kind: 'ring',
  id: 1,
  z: -1,
  prevZ: 1,
  gapCenter: 0,
  gapWidth: 1,
  gapSpin: 0,
  ...o,
});

const mine = (o: Partial<Mine> = {}): Mine => ({
  kind: 'mine',
  id: 2,
  z: -1,
  prevZ: 1,
  radius: 0.5,
  ...o,
});

// Игрок в прыжке с заданным прогрессом
const flying = (progress: number, angle = 0): PlayerState => ({
  ...createPlayer(angle),
  flip: { elapsed: progress * FLIP_DURATION, fromAngle: angle },
});

describe('окна опасности', () => {
  it('стены опасны на стене и в начале/конце прыжка, безопасны в середине', () => {
    expect(isWallCollisionActive(createPlayer())).toBe(true);
    expect(isWallCollisionActive(flying(0.1))).toBe(true);
    expect(isWallCollisionActive(flying(0.5))).toBe(false);
    expect(isWallCollisionActive(flying(0.9))).toBe(true);
  });

  it('мины опасны только в середине прыжка', () => {
    expect(isMineCollisionActive(createPlayer())).toBe(false);
    const [from, to] = [FLIP_MINE_DANGER_START, FLIP_MINE_DANGER_END];
    for (const p of [0.05, from - 0.01, to + 0.01, 0.95])
      expect(isMineCollisionActive(flying(p))).toBe(false);
    for (const p of [from + 0.01, 0.5, to - 0.01])
      expect(isMineCollisionActive(flying(p))).toBe(true);
  });
});

describe('advanceObstacles', () => {
  it('сдвигает z и запоминает prevZ, не меняя исходный массив', () => {
    const src: Obstacle[] = [ring({ z: 10, prevZ: 11 }), mine({ z: 5, prevZ: 6 })];
    const out = advanceObstacles(src, 20, 0.1);
    expect(out[0]).toMatchObject({ z: 8, prevZ: 10, gapCenter: 0 });
    expect(out[1]).toMatchObject({ z: 3, prevZ: 5, radius: 0.5 });
    expect(src[0]).toMatchObject({ z: 10, prevZ: 11 });
  });

  it('врата вращаются со скоростью gapSpin', () => {
    const [g] = advanceObstacles([ring({ gapCenter: 0.2, gapSpin: 2 })], 0, 0.25);
    expect(g?.kind === 'ring' && g.gapCenter).toBeCloseTo(0.7);
  });

  it('проём врат через ±π нормализуется', () => {
    const [g] = advanceObstacles([ring({ gapCenter: PI - 0.1, gapSpin: 1 })], 0, 0.2);
    expect(g?.kind === 'ring' && g.gapCenter).toBeCloseTo(-PI + 0.1);
  });
});

describe('collectCrossings', () => {
  it('игрок внутри проёма: hit false, margin > 0', () => {
    const [e] = collectCrossings([ring()], createPlayer(0));
    expect(e).toMatchObject({ kind: 'ring', id: 1, hit: false, airborne: false });
    expect(e?.kind === 'ring' && e.margin).toBeGreaterThan(0);
  });

  it('игрок вне проёма: hit true', () => {
    const [e] = collectCrossings([ring()], createPlayer(2));
    expect(e).toMatchObject({ kind: 'ring', hit: true });
    expect(e?.kind === 'ring' && e.margin).toBeLessThan(0);
  });

  it('нет события, пока препятствие впереди', () => {
    expect(collectCrossings([ring({ prevZ: 5, z: 3 })], createPlayer())).toEqual([]);
  });

  it('нет события для уже пройденного препятствия', () => {
    expect(collectCrossings([ring({ prevZ: -1, z: -3 })], createPlayer())).toEqual([]);
  });

  it('событие пересечения происходит ровно один раз за пролёт', () => {
    let obs: Obstacle[] = [ring({ z: 10, prevZ: 10 }), mine({ z: 12, prevZ: 12 })];
    const player = createPlayer();
    let count = 0;
    for (let i = 0; i < 120; i++) {
      obs = advanceObstacles(obs, 16, 1 / 60);
      count += collectCrossings(obs, player).length;
    }
    expect(count).toBe(2);
  });

  it('пересечение ровно в z = 0 засчитывается', () => {
    expect(collectCrossings([ring({ prevZ: 1, z: 0 })], createPlayer())).toHaveLength(1);
  });

  it('большой dt не даёт пролететь сквозь игрока', () => {
    expect(collectCrossings([ring({ prevZ: 3, z: -5 })], createPlayer(2))).toMatchObject([
      { hit: true },
    ]);
    const moved = advanceObstacles([ring({ z: 3 })], 16, 0.5);
    expect(collectCrossings(moved, createPlayer(2))).toHaveLength(1);
  });

  it('в середине прыжка кольцо не бьёт даже вне проёма', () => {
    expect(collectCrossings([ring()], flying(0.5, 2))).toMatchObject([
      { hit: false, airborne: true },
    ]);
  });

  it('в начале и конце прыжка кольцо бьёт вне проёма', () => {
    expect(collectCrossings([ring()], flying(0.1, 2))).toMatchObject([
      { hit: true, airborne: false },
    ]);
    expect(collectCrossings([ring()], flying(0.9, 2))).toMatchObject([{ hit: true }]);
  });

  it('мина бьёт только в окне [0.3, 0.7] и не бьёт игрока на стене', () => {
    expect(collectCrossings([mine()], createPlayer())).toEqual([
      { kind: 'mine', id: 2, hit: false },
    ]);
    expect(collectCrossings([mine()], flying(0.5))).toEqual([{ kind: 'mine', id: 2, hit: true }]);
    expect(collectCrossings([mine()], flying(0.2))).toMatchObject([{ hit: false }]);
    expect(collectCrossings([mine()], flying(0.8))).toMatchObject([{ hit: false }]);
  });
});
