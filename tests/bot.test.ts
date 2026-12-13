import { describe, expect, it } from 'vitest';
import { createBot, botDecision, stepBot } from '../src/game/bot';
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

describe('botDecision для врат', () => {
  it('целится в центр проёма в момент пересечения, а не в текущий', () => {
    const w = withRings([ring({ gapCenter: 0, gapSpin: 1, z: 32 })]);
    // на стартовой скорости 16 ед./с до кольца 2 с, проём повернётся на +2 рад
    expect(botDecision(w)).toBe(1);
    const back = withRings([ring({ gapCenter: 0, gapSpin: -1, z: 32 })]);
    expect(botDecision(back)).toBe(-1);
  });
});
