// Состояние забега: ожидание старта, бег, смерть. Связывает шаг мира с очками.
import { DEATH_RESTART_DELAY, HIT_STOP_TIME, TIME_EPSILON } from './constants';
import { zoneAt } from './difficulty';
import { applyRingPass, totalScore, type Feedback } from './scoring';
import type { PlayerInput } from './types';
import { createWorld, stepWorld, type WorldState } from './world';

export type RunStatus = 'ready' | 'running' | 'dead';

export interface RunState {
  status: RunStatus;
  world: WorldState;
  bonus: number;
  combo: number;
  bestComboInRun: number;
  /** Число near-miss и flip-through за забег, для статистики */
  nearMisses: number;
  flipThroughs: number;
  /** Оставшийся стоп-кадр после удара (с) */
  hitStop: number;
  /** Сколько прошло с момента смерти (с) */
  deadFor: number;
  /** Индекс текущей зоны, см. zoneAt */
  zoneIndex: number;
  /** Удары не убивают; только для режима замеров ?bench */
  immortal: boolean;
}

const NO_FEEDBACK: readonly Feedback[] = [];
// заготовки, чтобы не создавать объекты в кадре удара
const HIT_RING: readonly Feedback[] = [{ kind: 'hit', cause: 'ring' }];
const HIT_MINE: readonly Feedback[] = [{ kind: 'hit', cause: 'mine' }];

export function createRun(seed: number): RunState {
  return {
    status: 'ready',
    world: createWorld(seed),
    bonus: 0,
    combo: 0,
    bestComboInRun: 0,
    nearMisses: 0,
    flipThroughs: 0,
    hitStop: 0,
    deadFor: 0,
    zoneIndex: 0,
    immortal: false,
  };
}

export function startRun(run: RunState): RunState {
  return { ...run, status: 'running' };
}

export function runScore(run: RunState): number {
  return totalScore(run.world.distance, run.bonus);
}

export function canRestart(run: RunState): boolean {
  return run.status === 'dead' && run.deadFor >= DEATH_RESTART_DELAY - TIME_EPSILON;
}

export function stepRun(
  run: RunState,
  input: PlayerInput,
  dt: number,
): { run: RunState; feedback: readonly Feedback[] } {
  if (run.status === 'ready') return { run, feedback: NO_FEEDBACK };
  if (run.status === 'dead') {
    return {
      run: { ...run, deadFor: run.deadFor + dt, hitStop: Math.max(0, run.hitStop - dt) },
      feedback: NO_FEEDBACK,
    };
  }

  const { world, events } = stepWorld(run.world, input, dt);
  // удар важнее любых очков в том же кадре
  const hit = run.immortal ? undefined : events.find((e) => e.hit);
  if (hit) {
    return {
      run: { ...run, world, status: 'dead', hitStop: HIT_STOP_TIME, deadFor: 0 },
      feedback: hit.kind === 'mine' ? HIT_MINE : HIT_RING,
    };
  }

  let score = { bonus: run.bonus, combo: run.combo };
  let { bestComboInRun, nearMisses, flipThroughs } = run;
  const feedback: Feedback[] = [];
  for (const e of events) {
    // удар бессмертного забега не даёт ни очков, ни сброса комбо
    if (e.kind !== 'ring' || e.hit) continue;
    const r = applyRingPass(score, e.margin, e.airborne);
    score = r.state;
    bestComboInRun = Math.max(bestComboInRun, score.combo);
    if (r.feedback === 'near-miss') nearMisses++;
    else if (r.feedback === 'flip-through') flipThroughs++;
    feedback.push(r.feedback);
  }
  const zone = zoneAt(world.distance);
  if (zone.index !== run.zoneIndex)
    feedback.push({ kind: 'zone', index: zone.index, name: zone.name });
  return {
    run: {
      ...run,
      world,
      ...score,
      bestComboInRun,
      nearMisses,
      flipThroughs,
      zoneIndex: zone.index,
    },
    feedback,
  };
}
