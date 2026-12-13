import { describe, expect, it } from 'vitest';
import { botDecision, botFlipDecision, createBot, stepBot, type BotState } from '../src/game/bot';
import { BOT_REACTION_DELAY, MAX_ANGULAR_SPEED } from '../src/game/constants';
import type { Ring } from '../src/game/types';
import { createWorld, stepWorld, type WorldState } from '../src/game/world';

const DT = 1 / 60;

const ring = (o: Partial<Ring>): Ring => ({
  kind: 'ring',
  id: 1,
  z: 10,
  prevZ: 10,
  gapCenter: 0,
  gapWidth: 1,
  gapSpin: 0,
  ...o,
});

const withRings = (rings: Ring[]): WorldState => ({ ...createWorld(1), obstacles: rings });

describe('botDecision', () => {
  it('без колец впереди не крутит', () => {
    expect(botDecision(withRings([ring({ z: -1 })]))).toBe(0);
  });

  it('тянется к ближайшему кольцу впереди, а не к уже пройденному', () => {
    const w = withRings([ring({ z: -1, gapCenter: -2 }), ring({ z: 5, gapCenter: 1 })]);
    expect(botDecision(w)).toBe(1);
  });

  it('в центре проёма и в покое не крутит', () => {
    expect(botDecision(withRings([ring({ gapCenter: 0 })]))).toBe(0);
  });

  it('тормозит, когда летит к цели слишком быстро', () => {
    const w = withRings([ring({ gapCenter: 0.05 })]);
    const fast = { ...w, player: { ...w.player, angularVelocity: MAX_ANGULAR_SPEED } };
    expect(botDecision(fast)).toBe(-1);
  });
});

describe('stepBot', () => {
  it('исполняет решение с задержкой реакции', () => {
    const bot = createBot();
    let w = withRings([ring({ gapCenter: 2, z: 1000, prevZ: 1000 })]);
    const axes: number[] = [];
    while (w.time < BOT_REACTION_DELAY + 0.1) {
      axes.push(stepBot(bot, w));
      w = { ...w, time: w.time + DT };
    }
    const delayFrames = Math.round(BOT_REACTION_DELAY / DT);
    expect(axes.slice(0, delayFrames).every((a) => a === 0)).toBe(true);
    expect(axes[delayFrames]).toBe(1);
  });
});

describe('устойчивость', () => {
  it.each([0.3, 2])('успокаивается на неподвижной цели %f, несмотря на задержку', (goal) => {
    const bot = createBot();
    const target = ring({ gapCenter: goal, z: 1e9, prevZ: 1e9 });
    const w0 = withRings([target]);
    // спавнер отключён, чтобы впереди было только одно кольцо
    let w: WorldState = { ...w0, spawner: { ...w0.spawner, nextSpawnDistance: Infinity } };
    let worst = 0;
    for (let i = 0; i < 600; i++) {
      w = stepWorld(w, { axis: stepBot(bot, w), flip: false }, DT).world;
      if (w.time > 3) worst = Math.max(worst, Math.abs(w.player.angle - goal));
    }
    expect(worst).toBeLessThan(0.05);
  });
});

describe('бот', () => {
  it.each([1, 2, 3, 4, 5])('seed %i: 3000 колец с минами и вратами без единого hit', (seed) => {
    const bot = createBot();
    let world = createWorld(seed);
    let passed = 0;
    let gates = 0;
    let mines = 0;
    let hits = 0;
    while (passed < 3000) {
      const axis = stepBot(bot, world);
      const before = world.obstacles;
      const r = stepWorld(world, { axis, flip: false }, DT);
      world = r.world;
      for (const e of r.events) {
        if (e.hit) hits++;
        if (e.kind === 'mine') {
          mines++;
          continue;
        }
        passed++;
        const o = before.find((x) => x.id === e.id);
        if (o?.kind === 'ring' && o.gapSpin !== 0) gates++;
      }
    }
    expect(hits).toBe(0);
    expect(gates).toBeGreaterThan(500);
    expect(mines).toBeGreaterThan(500);
  });
});

// полный прогон честности: npm run balance (около минуты, поэтому не в обычном наборе)
describe.runIf(import.meta.env.BALANCE)('бот на 200 seed', () => {
  it('200 seed по 3000 колец без единого hit', () => {
    const failed: number[] = [];
    for (let seed = 1; seed <= 200; seed++) {
      const bot = createBot();
      let world = createWorld(seed);
      let passed = 0;
      let hits = 0;
      while (passed < 3000) {
        const r = stepWorld(world, { axis: stepBot(bot, world), flip: false }, DT);
        world = r.world;
        for (const e of r.events) {
          if (e.hit) hits++;
          if (e.kind !== 'mine') passed++;
        }
      }
      if (hits > 0) failed.push(seed);
    }
    expect(failed).toEqual([]);
  }, 600_000);
});

describe('botDecision для врат', () => {
  it('целится в центр проёма в момент пересечения, а не в текущий', () => {
    const w = withRings([ring({ gapCenter: 0, gapSpin: 1, z: 32 })]);
    // на стартовой скорости 16 ед./с до кольца 2 с, проём повернётся на +2 рад
    expect(botDecision(w)).toBe(1);
    const back = withRings([ring({ gapCenter: 0, gapSpin: -1, z: 32 })]);
    expect(botDecision(back)).toBe(-1);
  });
});

describe('параметры бота', () => {
  it('по умолчанию задержка BOT_REACTION_DELAY и без прыжков', () => {
    const bot = createBot();
    expect(bot.delay).toBe(BOT_REACTION_DELAY);
    expect(bot.mode).toBe('none');
  });

  it.each([0.08, 0.3])('исполняет решение с заданной задержкой %f', (delay) => {
    const bot = createBot({ delay });
    let w = withRings([ring({ gapCenter: 2, z: 1000, prevZ: 1000 })]);
    const axes: number[] = [];
    while (w.time < delay + 0.1) {
      axes.push(stepBot(bot, w));
      w = { ...w, time: w.time + DT };
    }
    const delayFrames = Math.round(delay / DT);
    expect(axes.slice(0, delayFrames).every((a) => a === 0)).toBe(true);
    expect(axes[delayFrames]).toBe(1);
  });
});

/** Гонит мир с ботом, пока не пройдёт n колец; возвращает события колец и число прыжков */
function drive(bot: BotState, seed: number, n: number) {
  let world = createWorld(seed);
  const rings: { airborne: boolean; hit: boolean }[] = [];
  let flips = 0;
  while (rings.length < n) {
    const axis = stepBot(bot, world);
    const r = stepWorld(world, { axis, flip: bot.flip }, DT);
    if (!world.player.flip && r.world.player.flip) flips++;
    world = r.world;
    for (const e of r.events) if (e.kind === 'ring') rings.push(e);
  }
  return { rings, flips };
}

describe('прыжки бота', () => {
  it('steer+flip без разброса не бьётся в первой зоне, и каждый прыжок проходит кольцо', () => {
    const { rings, flips } = drive(createBot({ flips: 'steer+flip' }), 3, 12);
    expect(rings.every((e) => !e.hit)).toBe(true);
    expect(flips).toBeGreaterThan(0);
    expect(flips).toBe(rings.filter((e) => e.airborne).length);
  });

  it('flip-only не крутит ось', () => {
    const bot = createBot({ flips: 'flip-only' });
    const w = withRings([ring({ gapCenter: 2, z: 1000, prevZ: 1000 })]);
    for (let t = 0; t < 1; t += DT) stepBot(bot, { ...w, time: t });
    expect(bot.axes.every((a) => a === 0)).toBe(true);
  });

  it('не прыгает через кольцо с миной на его z', () => {
    const bot = createBot({ flips: 'steer+flip', delay: 0 });
    const base = withRings([ring({ z: 1 })]);
    const w: WorldState = {
      ...base,
      obstacles: [...base.obstacles, { kind: 'mine', id: 2, z: 1, prevZ: 1, radius: 1 }],
    };
    expect(botFlipDecision(bot, w, w.player)).toBe(false);
    // решение по кольцу принято, повторно не пересматривается
    expect(bot.decidedRingId).toBe(1);
  });

  it('разброс сдвигает момент нажатия в пределах ±flipJitter', () => {
    const bot = createBot({ flips: 'steer+flip', flipJitter: 0.1, seed: 7 });
    for (let id = 1; id <= 50; id++) {
      botFlipDecision(bot, withRings([ring({ id, z: 1000, prevZ: 1000 })]), createWorld(1).player);
      expect(Math.abs(bot.flipOffset)).toBeLessThanOrEqual(0.1);
    }
  });
});
