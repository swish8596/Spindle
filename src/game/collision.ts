// Движение препятствий и проверка их пересечения с игроком в плоскости z = 0.
import { gapMargin, normalizeAngle } from './angle';
import {
  FLIP_MINE_DANGER_END,
  FLIP_MINE_DANGER_START,
  FLIP_WALL_SAFE_END,
  FLIP_WALL_SAFE_START,
  PLAYER_HALF_WIDTH,
} from './constants';
import { flipProgress } from './player';
import type { CrossingEvent, Obstacle, PlayerState } from './types';

/** Опасны ли стены и кольца: на стене и в начале/конце прыжка */
export function isWallCollisionActive(player: PlayerState): boolean {
  if (!player.flip) return true;
  const p = flipProgress(player);
  return p < FLIP_WALL_SAFE_START || p > FLIP_WALL_SAFE_END;
}

/** Опасны ли мины в центре: только в середине прыжка */
export function isMineCollisionActive(player: PlayerState): boolean {
  if (!player.flip) return false;
  const p = flipProgress(player);
  return p >= FLIP_MINE_DANGER_START && p <= FLIP_MINE_DANGER_END;
}

/** Сдвигает препятствия к игроку и вращает врата */
export function advanceObstacles(
  obstacles: readonly Obstacle[],
  speed: number,
  dt: number,
): Obstacle[] {
  return obstacles.map((o) => {
    const moved = { ...o, prevZ: o.z, z: o.z - speed * dt };
    if (moved.kind === 'ring' && moved.gapSpin !== 0) {
      moved.gapCenter = normalizeAngle(moved.gapCenter + moved.gapSpin * dt);
    }
    return moved;
  });
}

/** События для препятствий, пересёкших игрока в этом кадре (по prevZ и z, чтобы большой dt не пропускал их) */
export function collectCrossings(
  obstacles: readonly Obstacle[],
  player: PlayerState,
): CrossingEvent[] {
  const events: CrossingEvent[] = [];
  for (const o of obstacles) {
    if (!(o.prevZ > 0 && o.z <= 0)) continue;
    if (o.kind === 'ring') {
      const margin = gapMargin(player.angle, PLAYER_HALF_WIDTH, o.gapCenter, o.gapWidth);
      const airborne = !isWallCollisionActive(player);
      events.push({ kind: 'ring', id: o.id, hit: !airborne && margin < 0, margin, airborne });
    } else {
      events.push({ kind: 'mine', id: o.id, hit: isMineCollisionActive(player) });
    }
  }
  return events;
}
