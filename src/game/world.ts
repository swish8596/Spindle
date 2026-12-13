// Состояние мира и его шаг: игрок, препятствия, спавнер, скорость, пройденное расстояние, время.
import { advanceObstacles, collectCrossings } from './collision';
import { CULL_BEHIND, SPEED_MAX, SPEED_START } from './constants';
import { speedAt } from './difficulty';
import { createPlayer, stepPlayer } from './player';
import { createSpawner, spawnAhead, type SpawnerState } from './spawner';
import type { CrossingEvent, Obstacle, PlayerInput, PlayerState } from './types';

export interface WorldState {
  player: PlayerState;
  /** Препятствия; z — расстояние впереди игрока, по возрастанию */
  obstacles: readonly Obstacle[];
  spawner: SpawnerState;
  /** Скорость движения по трубе (ед./с) */
  speed: number;
  /** Пройденное расстояние (ед.) */
  distance: number;
  /** Время забега (с) */
  time: number;
}

export function createWorld(seed: number): WorldState {
  return {
    player: createPlayer(),
    obstacles: [],
    spawner: createSpawner(seed),
    speed: SPEED_START,
    distance: 0,
    time: 0,
  };
}

export function stepWorld(
  world: WorldState,
  input: PlayerInput,
  dt: number,
): { world: WorldState; events: CrossingEvent[] } {
  const speed = speedAt(world.distance);
  const distance = world.distance + speed * dt;
  const player = stepPlayer(world.player, input, dt);
  const moved = advanceObstacles(world.obstacles, speed, dt);
  const events = collectCrossings(moved, player);
  const alive = moved.filter((o) => o.z >= -CULL_BEHIND);
  const spawned = spawnAhead(world.spawner, { distance, obstacles: alive });
  return {
    world: {
      player,
      obstacles: spawned.obstacles,
      spawner: spawned.spawner,
      speed: speedAt(distance),
      distance,
      time: world.time + dt,
    },
    events,
  };
}

/** Доля скорости между стартовой и максимальной, 0..1 */
export function speedRatio(speed: number): number {
  return Math.min(1, Math.max(0, (speed - SPEED_START) / (SPEED_MAX - SPEED_START)));
}
