// Программный игрок: держит курс на центр ближайшего проёма, реагирует с задержкой и не прыгает.
// У врат целится туда, где проём окажется в момент пересечения.
// Нужен тесту проходимости и режиму наблюдения в debug-панели.
import { angleDiff } from './angle';
import {
  ANGULAR_DAMPING,
  BOT_GAIN,
  BOT_REACTION_DELAY,
  MAX_ANGULAR_SPEED,
  TIME_EPSILON,
} from './constants';
import { timeToReach } from './difficulty';
import { clamp } from './math';
import { stepPlayer } from './player';
import type { PlayerState } from './types';
import type { WorldState } from './world';

/** Очередь решений, ждущих исполнения; массивы чисел, чтобы не создавать объекты в кадре */
export interface BotState {
  times: number[];
  axes: number[];
  axis: number;
}

export function createBot(): BotState {
  return { times: [], axes: [], axis: 0 };
}

/** Ось, которую бот выбрал бы для игрока в состоянии player (по умолчанию — текущем) */
export function botDecision(world: WorldState, player: PlayerState = world.player): number {
  const target = world.obstacles.find((o) => o.kind === 'ring' && o.z > 0);
  if (!target || target.kind !== 'ring') return 0;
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
 * Возвращает ось, решённую BOT_REACTION_DELAY назад, и ставит в очередь новое решение. Меняет bot.
 * Новое решение исполнится с задержкой, поэтому бот принимает его для состояния, в котором окажется
 * к тому моменту: прогоняет через stepPlayer свои ещё не исполненные команды.
 */
export function stepBot(bot: BotState, world: WorldState): number {
  const now = world.time;
  while (bot.times.length > 0 && bot.times[0]! <= now + TIME_EPSILON) {
    bot.times.shift();
    bot.axis = bot.axes.shift()!;
  }

  let predicted = world.player;
  let from = now;
  let axis = bot.axis;
  for (let i = 0; i < bot.times.length; i++) {
    predicted = stepPlayer(predicted, { axis, flip: false }, bot.times[i]! - from);
    from = bot.times[i]!;
    axis = bot.axes[i]!;
  }
  const at = now + BOT_REACTION_DELAY;
  predicted = stepPlayer(predicted, { axis, flip: false }, at - from);

  bot.times.push(at);
  bot.axes.push(botDecision(world, predicted));
  return bot.axis;
}
