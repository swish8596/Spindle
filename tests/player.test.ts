import { describe, expect, it } from 'vitest';
import { angleDiff, angularDistance, normalizeAngle, wallPosition } from '../src/game/angle';
import {
  ANGULAR_ACCEL,
  FLIP_COOLDOWN,
  FLIP_DURATION,
  FLIP_MINE_DANGER_START,
  FLIP_WALL_SAFE_START,
  MAX_ANGULAR_SPEED,
  PLAYER_HEIGHT_OFFSET,
  TUBE_RADIUS,
} from '../src/game/constants';
import {
  canFlip,
  createPlayer,
  flipEase,
  flipProgress,
  playerPosition,
  stepPlayer,
} from '../src/game/player';
import type { PlayerInput, PlayerState } from '../src/game/types';

const PI = Math.PI;
const idle: PlayerInput = { axis: 0, flip: false };
const right: PlayerInput = { axis: 1, flip: false };
const left: PlayerInput = { axis: -1, flip: false };
const jump: PlayerInput = { axis: 0, flip: true };

// Прогоняет n шагов с одинаковым вводом
function run(state: PlayerState, input: PlayerInput, dt: number, n: number): PlayerState {
  let s = state;
  for (let i = 0; i < n; i++) s = stepPlayer(s, input, dt);
  return s;
}

describe('createPlayer', () => {
  it('создаёт игрока в покое', () => {
    expect(createPlayer()).toEqual({ angle: 0, angularVelocity: 0, flip: null, flipCooldown: 0 });
    expect(createPlayer(1.5).angle).toBe(1.5);
  });
});

describe('stepPlayer: вращение', () => {
  it('разгон не превышает MAX_ANGULAR_SPEED', () => {
    let s = createPlayer();
    for (let i = 0; i < 120; i++) {
      s = stepPlayer(s, right, 1 / 60);
      expect(Math.abs(s.angularVelocity)).toBeLessThanOrEqual(MAX_ANGULAR_SPEED);
    }
    expect(s.angularVelocity).toBe(MAX_ANGULAR_SPEED);
  });

  it('разгон идёт с ускорением ANGULAR_ACCEL', () => {
    const s = stepPlayer(createPlayer(), right, 0.1);
    expect(s.angularVelocity).toBeCloseTo(ANGULAR_ACCEL * 0.1);
  });

  it('частичный ввод задаёт частичную целевую скорость', () => {
    const s = run(createPlayer(), { axis: 0.5, flip: false }, 1 / 60, 120);
    expect(s.angularVelocity).toBeCloseTo(MAX_ANGULAR_SPEED / 2);
  });

  it('торможение до нуля без перестрела', () => {
    for (const v0 of [MAX_ANGULAR_SPEED, -MAX_ANGULAR_SPEED]) {
      let s: PlayerState = { ...createPlayer(), angularVelocity: v0 };
      for (let i = 0; i < 60; i++) {
        const next = stepPlayer(s, idle, 1 / 60);
        expect(Math.abs(next.angularVelocity)).toBeLessThanOrEqual(Math.abs(s.angularVelocity));
        expect(Math.sign(next.angularVelocity) * Math.sign(v0)).toBeGreaterThanOrEqual(0);
        s = next;
      }
      expect(s.angularVelocity).toBe(0);
      // огромный шаг тоже не перескакивает ноль
      expect(stepPlayer({ ...createPlayer(), angularVelocity: v0 }, idle, 5).angularVelocity).toBe(
        0,
      );
    }
  });

  it('смена направления', () => {
    let s: PlayerState = { ...createPlayer(), angularVelocity: MAX_ANGULAR_SPEED };
    s = stepPlayer(s, left, 0.1);
    expect(s.angularVelocity).toBeCloseTo(MAX_ANGULAR_SPEED - ANGULAR_ACCEL * 0.1);
    s = run(s, left, 1 / 60, 60);
    expect(s.angularVelocity).toBe(-MAX_ANGULAR_SPEED);
  });

  it('угол всегда в [-π, π)', () => {
    let s = createPlayer();
    for (let i = 0; i < 600; i++) {
      s = stepPlayer(s, i < 300 ? right : left, 1 / 60);
      expect(s.angle).toBeGreaterThanOrEqual(-PI);
      expect(s.angle).toBeLessThan(PI);
    }
  });

  it('независимость от частоты кадров: 1 с при 30, 60 и 144 fps', () => {
    const travelled = (fps: number) => {
      let s = createPlayer();
      let total = 0;
      for (let i = 0; i < fps; i++) {
        const next = stepPlayer(s, right, 1 / fps);
        total += angleDiff(s.angle, next.angle);
        s = next;
      }
      return total;
    };
    const ref = travelled(144);
    expect(ref).toBeGreaterThan(2);
    for (const fps of [30, 60]) {
      expect(Math.abs(travelled(fps) - ref) / ref).toBeLessThan(0.03);
    }
  });
});

describe('stepPlayer: прыжок', () => {
  const steps = 19;
  const dt = FLIP_DURATION / steps;

  it('не стартует при cooldown > 0', () => {
    const s = stepPlayer({ ...createPlayer(), flipCooldown: 0.2 }, jump, 1 / 60);
    expect(s.flip).toBeNull();
  });

  it('заканчивается ровно за FLIP_DURATION на fromAngle + π', () => {
    const from = 0.5;
    const before = run(createPlayer(from), jump, dt, steps - 1);
    expect(before.flip).not.toBeNull();
    expect(before.flip?.fromAngle).toBe(from);

    const landed = stepPlayer(before, jump, dt);
    expect(landed.flip).toBeNull();
    expect(angularDistance(landed.angle, normalizeAngle(from + PI))).toBeCloseTo(0, 9);
    expect(landed.angularVelocity).toBe(0);
    expect(landed.flipCooldown).toBe(FLIP_COOLDOWN);
  });

  it('прыжок из 0 приземляется на -π (нормализованный угол)', () => {
    const landed = run(createPlayer(0), jump, dt, steps);
    expect(landed.angle).toBeCloseTo(-PI);
  });

  it('во время прыжка axis игнорируется', () => {
    let a = stepPlayer(createPlayer(1), jump, dt);
    let b = a;
    for (let i = 1; i < steps; i++) {
      a = stepPlayer(a, right, dt);
      b = stepPlayer(b, left, dt);
      expect(a.angle).toBe(b.angle);
    }
  });

  it('повторный flip во время прыжка игнорируется', () => {
    const started = stepPlayer(createPlayer(1), jump, dt);
    const mid = run(started, jump, dt, 5);
    expect(mid.flip?.fromAngle).toBe(1);
    expect(mid.flip?.elapsed).toBeCloseTo(6 * dt);
  });

  it('flipProgress: 0 вне прыжка, растёт во время прыжка', () => {
    expect(flipProgress(createPlayer())).toBe(0);
    const mid = run(createPlayer(), jump, dt, 10);
    expect(flipProgress(mid)).toBeCloseTo(10 / 19);
  });

  it('следующий прыжок доступен ровно через FLIP_COOLDOWN после приземления', () => {
    const landed = run(createPlayer(), jump, dt, steps);
    expect(landed.flip).toBeNull();
    const cdSteps = 9;
    const cdDt = FLIP_COOLDOWN / cdSteps;
    let s = landed;
    for (let i = 0; i < cdSteps - 1; i++) {
      s = stepPlayer(s, jump, cdDt);
      expect(s.flip).toBeNull();
    }
    s = stepPlayer(s, jump, cdDt);
    expect(s.flip).not.toBeNull();
  });
});

describe('canFlip', () => {
  it('доступен на стене без перезарядки', () => {
    expect(canFlip(createPlayer())).toBe(true);
  });
  it('недоступен при перезарядке и в прыжке', () => {
    expect(canFlip({ ...createPlayer(), flipCooldown: 0.01 })).toBe(false);
    expect(canFlip({ ...createPlayer(), flip: { elapsed: 0.1, fromAngle: 0 } })).toBe(false);
  });
});

describe('playerPosition', () => {
  const r = TUBE_RADIUS - PLAYER_HEIGHT_OFFSET;
  const from = 0.7;
  const inFlip = (progress: number): PlayerState => ({
    ...createPlayer(from),
    flip: { elapsed: progress * FLIP_DURATION, fromAngle: from },
  });

  it('на стене совпадает с wallPosition', () => {
    const p = playerPosition(createPlayer(1.2));
    const w = wallPosition(1.2, r);
    expect(p.x).toBeCloseTo(w.x);
    expect(p.y).toBeCloseTo(w.y);
  });

  it('в прыжке: 0 — стенка в fromAngle, 0.5 — центр, 1 — стенка в fromAngle + π', () => {
    const start = playerPosition(inFlip(0));
    const w0 = wallPosition(from, r);
    expect(start.x).toBeCloseTo(w0.x);
    expect(start.y).toBeCloseTo(w0.y);

    const mid = playerPosition(inFlip(0.5));
    expect(mid.x).toBeCloseTo(0);
    expect(mid.y).toBeCloseTo(0);

    const end = playerPosition(inFlip(1));
    const w1 = wallPosition(from + PI, r);
    expect(end.x).toBeCloseTo(w1.x);
    expect(end.y).toBeCloseTo(w1.y);
  });

  it('пишет в переданный out и возвращает его', () => {
    const out = { x: 0, y: 0 };
    expect(playerPosition(createPlayer(), out)).toBe(out);
    expect(out.y).toBeCloseTo(-r);
  });
});

describe('flipEase', () => {
  it('0 и 1 на концах, 0.5 в середине, симметрична', () => {
    expect(flipEase(0)).toBe(0);
    expect(flipEase(1)).toBe(1);
    expect(flipEase(0.5)).toBeCloseTo(0.5);
    for (const t of [0.1, 0.25, 0.4]) expect(flipEase(t) + flipEase(1 - t)).toBeCloseTo(1);
  });

  it('стартует быстрее smoothstep: через 50 мс игрок ушёл от стены заметнее', () => {
    const t = 0.05 / FLIP_DURATION;
    expect(flipEase(t)).toBeGreaterThan(1.5 * t * t * (3 - 2 * t));
  });

  it('монотонно растёт', () => {
    for (let t = 0; t < 1; t += 0.01) expect(flipEase(t + 0.01)).toBeGreaterThan(flipEase(t));
  });

  it('на границах окон игрок там же, где при прежней кривой smoothstep (окна 0.2 и 0.3)', () => {
    const ss = (t: number) => t * t * (3 - 2 * t);
    expect(flipEase(FLIP_WALL_SAFE_START)).toBeCloseTo(ss(0.2), 2);
    expect(flipEase(FLIP_MINE_DANGER_START)).toBeCloseTo(ss(0.3), 2);
  });
});
