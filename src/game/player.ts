// Чистые функции движения игрока: вращение по стенке с инерцией и перелёт через центр.
import { normalizeAngle } from './angle';
import {
  ANGULAR_ACCEL,
  ANGULAR_DAMPING,
  FLIP_COOLDOWN,
  FLIP_DURATION,
  MAX_ANGULAR_SPEED,
  TIME_EPSILON,
} from './constants';
import type { PlayerInput, PlayerState } from './types';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const smoothstep = (t: number) => t * t * (3 - 2 * t);

export function createPlayer(angle = 0): PlayerState {
  return { angle, angularVelocity: 0, flip: null, flipCooldown: 0 };
}

/** Прогресс прыжка 0..1 (0, если игрок на стене) */
export function flipProgress(state: PlayerState): number {
  return state.flip ? Math.min(1, state.flip.elapsed / FLIP_DURATION) : 0;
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
    angle: normalizeAngle(fromAngle + Math.PI * smoothstep(elapsed / FLIP_DURATION)),
    flip: { elapsed, fromAngle },
  };
}
