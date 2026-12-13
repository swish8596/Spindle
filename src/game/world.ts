// Состояние мира и его шаг: игрок, скорость, пройденное расстояние, время.
import { SPEED_MAX, SPEED_START } from './constants';
import { createPlayer, stepPlayer } from './player';
import type { PlayerInput, PlayerState } from './types';

export interface WorldState {
  player: PlayerState;
  /** Скорость движения по трубе (ед./с) */
  speed: number;
  /** Пройденное расстояние (ед.) */
  distance: number;
  /** Время забега (с) */
  time: number;
}

export function createWorld(): WorldState {
  return { player: createPlayer(), speed: SPEED_START, distance: 0, time: 0 };
}

export function stepWorld(world: WorldState, input: PlayerInput, dt: number): WorldState {
  return {
    player: stepPlayer(world.player, input, dt),
    speed: world.speed,
    distance: world.distance + world.speed * dt,
    time: world.time + dt,
  };
}

/** Доля скорости между стартовой и максимальной, 0..1 */
export function speedRatio(speed: number): number {
  return Math.min(1, Math.max(0, (speed - SPEED_START) / (SPEED_MAX - SPEED_START)));
}
