// Честный генератор колец: каждый следующий проём достижим из предыдущего с запасом.
// С ростом тира зоны к кольцам добавляются мины в центре и вращающиеся врата.
import { normalizeAngle } from './angle';
import {
  ANGULAR_ACCEL,
  FIRST_RING_DISTANCE,
  GAP_OFFSET_MIN_FRACTION,
  GATE_CHANCE_BY_TIER,
  GATE_FAIRNESS_PADDING,
  GATE_SPIN_MAX,
  GATE_SPIN_MIN,
  GAP_WIDTH_JITTER,
  GAP_WIDTH_MIN,
  GAP_WIDTH_START,
  MAX_ANGULAR_SPEED,
  MAX_MINES_ALIVE,
  MAX_RINGS_ALIVE,
  MINE_CHANCE_BY_TIER,
  MINE_RADIUS,
  MIN_RING_SPACING,
  PLAYER_HALF_WIDTH,
  REACH_SAFETY,
  RING_TIME_GAP_MIN,
  RING_TIME_GAP_START,
  SPAWN_HORIZON,
  SPAWN_REACTION_TIME,
  STANDALONE_MINE_CHANCE_BY_TIER,
} from './constants';
import { difficultyAt, speedAt, timeToReach, zoneAt } from './difficulty';
import { lerp } from './math';
import { rngAdvance, rngValue } from './rng';
import type { Obstacle } from './types';

/** Форма проёма кольца */
export interface GapShape {
  gapCenter: number;
  gapWidth: number;
}

export interface SpawnerState {
  /** Состояние генератора случайных чисел */
  rngState: number;
  nextId: number;
  /** Абсолютная дистанция от старта, где встанет следующее кольцо */
  nextSpawnDistance: number;
  /** Последнее поставленное кольцо: проём в момент пересечения (для врат — плановый) и дистанция */
  lastRing: (GapShape & { distance: number; gate: boolean }) | null;
}

/** Условия, в которых генерируется кольцо */
export interface RingContext {
  random: () => number;
  difficulty: number;
  /** Скорость, с которой игрок пройдёт отрезок до кольца (ед./с) */
  speed: number;
  /** Расстояние от предыдущего кольца (ед.) */
  spacing: number;
  /** Новое кольцо — вращающиеся врата */
  gate?: boolean;
}

export function createSpawner(seed: number): SpawnerState {
  return {
    rngState: seed >>> 0,
    nextId: 1,
    nextSpawnDistance: FIRST_RING_DISTANCE,
    lastRing: null,
  };
}

/** Наибольший угол, на который игрок провернётся за время t, стартуя из покоя */
export function reachableTravel(t: number): number {
  const ta = MAX_ANGULAR_SPEED / ANGULAR_ACCEL;
  if (t <= ta) return 0.5 * ANGULAR_ACCEL * t * t;
  return 0.5 * ANGULAR_ACCEL * ta * ta + MAX_ANGULAR_SPEED * (t - ta);
}

/**
 * Безопасная полуширина проёма: насколько центр игрока может отойти от центра проёма.
 * У врат она меньше на GATE_FAIRNESS_PADDING: фактический центр при пересечении чуть отличается от планового.
 */
export function safeHalf(gapWidth: number, gate = false): number {
  return gapWidth / 2 - PLAYER_HALF_WIDTH - (gate ? GATE_FAIRNESS_PADDING : 0);
}

/** Расстояние до следующего кольца при данной сложности и скорости */
export function ringSpacing(difficulty: number, speed: number): number {
  return Math.max(
    MIN_RING_SPACING,
    speed * lerp(RING_TIME_GAP_START, RING_TIME_GAP_MIN, difficulty),
  );
}

/** Проём нового кольца; без предыдущего кольца центр всегда 0 (игрок стартует на угле 0) */
export function generateRing(
  prev: (GapShape & { gate?: boolean }) | null,
  ctx: RingContext,
): GapShape {
  const jitter = 1 + GAP_WIDTH_JITTER * (2 * ctx.random() - 1);
  const gapWidth = lerp(GAP_WIDTH_START, GAP_WIDTH_MIN, ctx.difficulty) * jitter;
  if (!prev) return { gapCenter: 0, gapWidth };

  const maxCenterDistance = Math.min(
    Math.PI,
    // первые SPAWN_REACTION_TIME игрок только замечает новое кольцо
    reachableTravel(Math.max(0, ctx.spacing / ctx.speed - SPAWN_REACTION_TIME)) * REACH_SAFETY +
      safeHalf(prev.gapWidth, prev.gate) +
      safeHalf(gapWidth, ctx.gate),
  );
  const sign = ctx.random() < 0.5 ? -1 : 1;
  // при большой сложности проёмы чаще стоят на пределе доступного
  const fraction = lerp(GAP_OFFSET_MIN_FRACTION, 1, ctx.difficulty * ctx.random());
  return {
    gapCenter: normalizeAngle(prev.gapCenter + sign * maxCenterDistance * fraction),
    gapWidth,
  };
}

const mineAt = (id: number, z: number): Obstacle => ({
  kind: 'mine',
  id,
  z,
  prevZ: z,
  radius: MINE_RADIUS,
});

/**
 * Ставит кольца впереди, пока они не заполнят SPAWN_HORIZON или не кончится лимит живых колец.
 * Вместе с кольцом могут встать одиночная мина посередине от предыдущего кольца и мина на его z.
 * Тир каждого препятствия берётся по его собственной дистанции.
 */
export function spawnAhead(
  spawner: SpawnerState,
  world: { distance: number; obstacles: readonly Obstacle[] },
): { spawner: SpawnerState; obstacles: readonly Obstacle[] } {
  let alive = 0;
  let mines = 0;
  for (const o of world.obstacles) {
    if (o.kind === 'ring') alive++;
    else mines++;
  }
  const wants = (next: number) => next - world.distance < SPAWN_HORIZON && alive < MAX_RINGS_ALIVE;
  // обычный кадр: ставить нечего, ничего не создаём
  if (!wants(spawner.nextSpawnDistance)) return { spawner, obstacles: world.obstacles };

  let rngState = spawner.rngState;
  const random = () => rngValue((rngState = rngAdvance(rngState)));
  // бросок делается всегда, чтобы последовательность rng не зависела от лимита мин
  const rollMine = (chance: number) => random() < chance && mines < MAX_MINES_ALIVE;
  const obstacles = world.obstacles.slice();
  let { nextId, nextSpawnDistance, lastRing } = spawner;

  while (wants(nextSpawnDistance)) {
    const at = nextSpawnDistance;
    const tier = zoneAt(at).tier;
    const gate = lastRing !== null && random() < GATE_CHANCE_BY_TIER[tier]!;
    // скорость растёт с дистанцией, поэтому скорость в точке нового кольца — наибольшая на отрезке
    const gap = generateRing(lastRing, {
      random,
      difficulty: difficultyAt(at),
      speed: speedAt(at),
      spacing: lastRing ? at - lastRing.distance : at,
      gate,
    });

    if (lastRing) {
      const mid = (lastRing.distance + at) / 2;
      if (rollMine(STANDALONE_MINE_CHANCE_BY_TIER[zoneAt(mid).tier]!)) {
        obstacles.push(mineAt(nextId++, mid - world.distance));
        mines++;
      }
    }

    let gapSpin = 0;
    let gapCenter = gap.gapCenter;
    if (gate) {
      const sign = random() < 0.5 ? -1 : 1;
      gapSpin = sign * lerp(GATE_SPIN_MIN, GATE_SPIN_MAX, random());
      // проём довернётся до планового центра ровно к моменту пересечения
      gapCenter = normalizeAngle(gapCenter - gapSpin * timeToReach(world.distance, at));
    }
    const z = at - world.distance;
    obstacles.push({
      kind: 'ring',
      id: nextId++,
      z,
      prevZ: z,
      gapSpin,
      gapCenter,
      gapWidth: gap.gapWidth,
    });
    alive++;

    if (rollMine(MINE_CHANCE_BY_TIER[tier]!)) {
      obstacles.push(mineAt(nextId++, z));
      mines++;
    }

    lastRing = { ...gap, distance: at, gate };
    nextSpawnDistance = at + ringSpacing(difficultyAt(at), speedAt(at));
  }

  return { spawner: { rngState, nextId, nextSpawnDistance, lastRing }, obstacles };
}
