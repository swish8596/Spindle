// Чистые функции движения игрока: вращение по стенке с инерцией и перелёт через центр.
import { normalizeAngle } from './angle';
import {
  ANGULAR_ACCEL,
  ANGULAR_DAMPING,
  FLIP_COOLDOWN,
  FLIP_DURATION,
  FLIP_EASE_SMOOTHNESS,
  MAX_ANGULAR_SPEED,
  PLAYER_HEIGHT_OFFSET,
  TIME_EPSILON,
  TUBE_RADIUS,
} from './constants';
import type { PlayerInput, PlayerState } from './types';

import { clamp, lerp } from './math';
const smoothstep = (t: number) => t * t * (3 - 2 * t);

/**
 * Доля пути прыжка при прогрессе t: смесь линейной и smoothstep. Симметрична (середина — центр трубы),
 * стартует с ненулевой скоростью и мягко приземляется.
 */
export function flipEase(t: number): number {
  return lerp(t, smoothstep(t), FLIP_EASE_SMOOTHNESS);
}

export function createPlayer(angle = 0): PlayerState {
  return { angle, angularVelocity: 0, flip: null, flipCooldown: 0 };
}

/** Прогресс прыжка 0..1 (0, если игрок на стене) */
export function flipProgress(state: PlayerState): number {
  return state.flip ? Math.min(1, state.flip.elapsed / FLIP_DURATION) : 0;
}

/** Прыжок можно начать: игрок на стене и перезарядка кончилась */
export function canFlip(state: PlayerState): boolean {
  return state.flip === null && state.flipCooldown <= 0;
}

/**
 * Центр игрока в системе трубы. На стене — wallPosition(angle, R - PLAYER_HEIGHT_OFFSET),
 * в прыжке — точка на диаметре через центр от fromAngle к fromAngle + π.
 * out позволяет не создавать объект каждый кадр.
 */
export function playerPosition(
  state: PlayerState,
  out: { x: number; y: number } = { x: 0, y: 0 },
): { x: number; y: number } {
  const s = state.flip ? 1 - 2 * flipEase(flipProgress(state)) : 1;
  const a = state.flip ? state.flip.fromAngle : state.angle;
  const r = (TUBE_RADIUS - PLAYER_HEIGHT_OFFSET) * s;
  out.x = r * Math.sin(a);
  out.y = -r * Math.cos(a);
  return out;
}

export function stepPlayer(state: PlayerState, input: PlayerInput, dt: number): PlayerState {
  if (state.flip) return advanceFlip(state, state.flip.fromAngle, state.flip.elapsed, dt);

  // сначала отсчёт перезарядки, потом проверка: прыжок доступен ровно через FLIP_COOLDOWN
  const flipCooldown = Math.max(0, state.flipCooldown - dt);
  if (input.flip && flipCooldown <= TIME_EPSILON) {
    return advanceFlip({ ...state, flipCooldown: 0 }, state.angle, 0, dt);
  }

  const v0 = state.angularVelocity;
  const target = input.axis * MAX_ANGULAR_SPEED;
  const maxDelta = (input.axis !== 0 ? ANGULAR_ACCEL : ANGULAR_DAMPING) * dt;
  const v1 = clamp(
    v0 + clamp(target - v0, -maxDelta, maxDelta),
    -MAX_ANGULAR_SPEED,
    MAX_ANGULAR_SPEED,
  );
  // интегрируем по средней скорости за шаг: результат почти не зависит от частоты кадров
  const angle = normalizeAngle(state.angle + ((v0 + v1) / 2) * dt);
  return { angle, angularVelocity: v1, flip: null, flipCooldown };
}

function advanceFlip(
  state: PlayerState,
  fromAngle: number,
  prevElapsed: number,
  dt: number,
): PlayerState {
  const elapsed = prevElapsed + dt;
  if (elapsed >= FLIP_DURATION - TIME_EPSILON) {
    return {
      angle: normalizeAngle(fromAngle + Math.PI),
      angularVelocity: 0,
      flip: null,
      flipCooldown: FLIP_COOLDOWN,
    };
  }
  return {
    ...state,
    angle: normalizeAngle(fromAngle + Math.PI * flipEase(elapsed / FLIP_DURATION)),
    flip: { elapsed, fromAngle },
  };
}
