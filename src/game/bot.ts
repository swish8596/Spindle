// Программный игрок: держит курс на центр ближайшего проёма, реагирует с задержкой и не прыгает.
// Нужен тесту проходимости и режиму наблюдения в debug-панели.
import { angleDiff } from './angle';
import {
  ANGULAR_DAMPING,
  BOT_GAIN,
  BOT_REACTION_DELAY,
  MAX_ANGULAR_SPEED,
  TIME_EPSILON,
} from './constants';
import { clamp } from './math';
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

/** Ось, которую бот выбрал бы прямо сейчас */
export function botDecision(world: WorldState): number {
  const target = world.obstacles.find((o) => o.kind === 'ring' && o.z > 0);
  if (!target || target.kind !== 'ring') return 0;
  const { angle, angularVelocity } = world.player;
  const err = angleDiff(angle, target.gapCenter);
  // скорость, с которой ещё можно затормозить ровно в цели
  const wanted =
    Math.sign(err) * Math.min(MAX_ANGULAR_SPEED, Math.sqrt(2 * ANGULAR_DAMPING * Math.abs(err)));
  return clamp((wanted - angularVelocity) * BOT_GAIN, -1, 1);
}

/** Запоминает решение на этот момент и возвращает ось, решённую BOT_REACTION_DELAY назад. Меняет bot */
export function stepBot(bot: BotState, world: WorldState): number {
  bot.times.push(world.time + BOT_REACTION_DELAY);
  bot.axes.push(botDecision(world));
  while (bot.times.length > 0 && bot.times[0]! <= world.time + TIME_EPSILON) {
    bot.times.shift();
    bot.axis = bot.axes.shift()!;
  }
  return bot.axis;
}
