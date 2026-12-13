// Программный игрок: держит курс на центр ближайшего проёма и реагирует с задержкой.
// У врат целится туда, где проём окажется в момент пересечения.
// По умолчанию не прыгает; режимы с прыжком нужны симуляции баланса (scripts/balance.ts).
// Нужен тесту проходимости, режиму наблюдения в debug-панели и замеру ?bench.
import { angleDiff } from './angle';
import {
  ANGULAR_DAMPING,
  BOT_GAIN,
  BOT_REACTION_DELAY,
  FLIP_DURATION,
  FLIP_WALL_SAFE_END,
  FLIP_WALL_SAFE_START,
  MAX_ANGULAR_SPEED,
  TIME_EPSILON,
} from './constants';
import { timeToReach } from './difficulty';
import { clamp } from './math';
import { canFlip, stepPlayer } from './player';
import { rngAdvance, rngValue } from './rng';
import type { PlayerState, Ring } from './types';
import type { WorldState } from './world';

/**
 * none — только руль; steer+flip — рулит и перелетает кольца, на z которых нет мины;
 * flip-only — не рулит, только перелетает кольца
 */
export type BotFlipMode = 'none' | 'steer+flip' | 'flip-only';

export interface BotOptions {
  /** Задержка реакции (с) */
  delay?: number;
  flips?: BotFlipMode;
  /** Разброс момента нажатия прыжка: равномерно в ±flipJitter (с) */
  flipJitter?: number;
  /** Seed разброса прыжков */
  seed?: number;
}

/** Очередь решений, ждущих исполнения; массивы чисел, чтобы не создавать объекты в кадре */
export interface BotState {
  times: number[];
  axes: number[];
  flips: boolean[];
  /** Ось и нажатие прыжка, исполняемые в текущем кадре */
  axis: number;
  flip: boolean;
  delay: number;
  mode: BotFlipMode;
  flipJitter: number;
  rngState: number;
  /** Кольцо, о прыжке через которое бот уже решил, и сдвиг момента нажатия для текущего кольца */
  decidedRingId: number;
  offsetRingId: number;
  flipOffset: number;
}

export function createBot(options: BotOptions = {}): BotState {
  return {
    times: [],
    axes: [],
    flips: [],
    axis: 0,
    flip: false,
    delay: options.delay ?? BOT_REACTION_DELAY,
    mode: options.flips ?? 'none',
    flipJitter: options.flipJitter ?? 0,
    rngState: (options.seed ?? 1) >>> 0,
    decidedRingId: -1,
    offsetRingId: -1,
    flipOffset: 0,
  };
}

const nextRing = (world: WorldState): Ring | undefined =>
  world.obstacles.find((o): o is Ring => o.kind === 'ring' && o.z > 0);

/** Ось, которую бот выбрал бы для игрока в состоянии player (по умолчанию — текущем) */
export function botDecision(world: WorldState, player: PlayerState = world.player): number {
  const target = nextRing(world);
  if (!target) return 0;
  const { angle, angularVelocity } = player;
  const goal =
    target.gapSpin === 0
      ? target.gapCenter
      : target.gapCenter + target.gapSpin * timeToReach(world.distance, world.distance + target.z);
  const err = angleDiff(angle, goal);
  // скорость, с которой ещё можно затормозить ровно в цели
  const wanted =
    Math.sign(err) * Math.min(MAX_ANGULAR_SPEED, Math.sqrt(2 * ANGULAR_DAMPING * Math.abs(err)));
  return clamp((wanted - angularVelocity) * BOT_GAIN, -1, 1);
}

/**
 * Решение о прыжке для состояния player, в котором бот окажется через delay. Меняет bot.
 * Цель — пересечь кольцо в середине безопасного окна (плюс случайный сдвиг). Решение по кольцу
 * принимается один раз, в первом кадре, когда пора нажимать: опоздавший прыжок не делается.
 */
export function botFlipDecision(bot: BotState, world: WorldState, player: PlayerState): boolean {
  if (bot.mode === 'none') return false;
  const target = nextRing(world);
  if (!target || target.id === bot.decidedRingId) return false;
  if (target.id !== bot.offsetRingId) {
    bot.offsetRingId = target.id;
    bot.rngState = rngAdvance(bot.rngState);
    bot.flipOffset = bot.flipJitter * (2 * rngValue(bot.rngState) - 1);
  }
  const eta = timeToReach(world.distance, world.distance + target.z) - bot.delay;
  const pressAt =
    ((FLIP_WALL_SAFE_START + FLIP_WALL_SAFE_END) / 2) * FLIP_DURATION + bot.flipOffset;
  if (eta > pressAt) return false;
  bot.decidedRingId = target.id;
  // мина на z кольца опасна в середине прыжка
  const mined = world.obstacles.some((o) => o.kind === 'mine' && o.z === target.z);
  return !mined && canFlip(player);
}

/**
 * Возвращает ось, решённую bot.delay назад, и ставит в очередь новое решение. Меняет bot;
 * нажатие прыжка этого кадра — в bot.flip.
 * Новое решение исполнится с задержкой, поэтому бот принимает его для состояния, в котором окажется
 * к тому моменту: прогоняет через stepPlayer свои ещё не исполненные команды.
 */
export function stepBot(bot: BotState, world: WorldState): number {
  const now = world.time;
  bot.flip = false;
  while (bot.times.length > 0 && bot.times[0]! <= now + TIME_EPSILON) {
    bot.times.shift();
    bot.axis = bot.axes.shift()!;
    // нажатие, созревшее в любом из пропущенных шагов, не теряется
    bot.flip = bot.flips.shift()! || bot.flip;
  }

  let predicted = world.player;
  let from = now;
  let axis = bot.axis;
  let flip = bot.flip;
  for (let i = 0; i < bot.times.length; i++) {
    predicted = stepPlayer(predicted, { axis, flip }, bot.times[i]! - from);
    from = bot.times[i]!;
    axis = bot.axes[i]!;
    flip = bot.flips[i]!;
  }
  const at = now + bot.delay;
  predicted = stepPlayer(predicted, { axis, flip }, at - from);

  bot.times.push(at);
  bot.axes.push(bot.mode === 'flip-only' ? 0 : botDecision(world, predicted));
  bot.flips.push(botFlipDecision(bot, world, predicted));
  return bot.axis;
}
