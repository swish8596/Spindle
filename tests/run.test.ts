import { describe, expect, it } from 'vitest';
import { createBot, stepBot } from '../src/game/bot';
import {
  DEATH_RESTART_DELAY,
  FLIP_DURATION,
  HIT_STOP_TIME,
  MINE_RADIUS,
  ZONE_LENGTH,
  ZONE_NAMES,
} from '../src/game/constants';
import { createRng } from '../src/game/rng';
import { canRestart, createRun, runScore, startRun, stepRun, type RunState } from '../src/game/run';
import type { Mine, Obstacle, PlayerInput, Ring } from '../src/game/types';
import { stepWorld } from '../src/game/world';

const DT = 1 / 60;
const idle: PlayerInput = { axis: 0, flip: false };

const ring = (o: Partial<Ring>): Ring => ({
  kind: 'ring',
  id: 1,
  z: 0.1,
  prevZ: 0.1,
  gapCenter: 0,
  gapWidth: 1,
  gapSpin: 0,
  ...o,
});

const mine = (o: Partial<Mine>): Mine => ({
  kind: 'mine',
  id: 100,
  z: 0.1,
  prevZ: 0.1,
  radius: MINE_RADIUS,
  ...o,
});

/** Забег в статусе running с заданными препятствиями и выключенным спавнером */
const withRings = (rings: Obstacle[]): RunState => {
  const run = startRun(createRun(1));
  return {
    ...run,
    world: {
      ...run.world,
      obstacles: rings,
      spawner: { ...run.world.spawner, nextSpawnDistance: Infinity },
    },
  };
};

const dead = (): RunState => stepRun(withRings([ring({ gapCenter: Math.PI })]), idle, DT).run;

describe('ready', () => {
  it('мир заморожен до startRun', () => {
    const run = createRun(1);
    expect(run.status).toBe('ready');
    const r = stepRun(run, { axis: 1, flip: true }, DT);
    expect(r.run.world).toBe(run.world);
    expect(r.feedback).toEqual([]);
  });

  it('startRun переводит в running, и мир начинает двигаться', () => {
    const run = startRun(createRun(1));
    expect(run.status).toBe('running');
    expect(stepRun(run, idle, DT).run.world.distance).toBeGreaterThan(0);
  });
});

describe('running', () => {
  it('hit переводит в dead', () => {
    const { run, feedback } = stepRun(withRings([ring({ gapCenter: Math.PI })]), idle, DT);
    expect(run.status).toBe('dead');
    expect(run.hitStop).toBe(HIT_STOP_TIME);
    expect(run.deadFor).toBe(0);
    expect(feedback).toEqual([{ kind: 'hit', cause: 'ring' }]);
  });

  it('hit и безопасный проход в одном кадре: смерть без очков за проход', () => {
    const before = withRings([ring({ id: 1 }), ring({ id: 2, gapCenter: Math.PI })]);
    const { run, feedback } = stepRun(before, idle, DT);
    expect(run.status).toBe('dead');
    expect(run.bonus).toBe(0);
    expect(feedback).toEqual([{ kind: 'hit', cause: 'ring' }]);
  });

  it('проход кольца даёт бонус и feedback', () => {
    const { run, feedback } = stepRun(withRings([ring({})]), idle, DT);
    expect(run.status).toBe('running');
    expect(run.bonus).toBeGreaterThan(0);
    expect(feedback).toEqual(['safe-pass']);
  });

  it('bestComboInRun помнит максимум', () => {
    // проём сдвинут так, чтобы до края осталось меньше NEAR_MISS_MARGIN
    const near = (id: number, z: number) => ring({ id, z, prevZ: z, gapCenter: 0.35 });
    let run = withRings([near(1, 0.1), near(2, 0.3)]);
    for (let i = 0; i < 3; i++) run = stepRun(run, idle, DT).run;
    expect(run.combo).toBe(2);
    expect(run.bestComboInRun).toBe(2);
    expect(run.nearMisses).toBe(2);
    expect(run.flipThroughs).toBe(0);
  });

  it('новый забег начинается с нулевой статистикой', () => {
    const run = createRun(1);
    expect(run).toMatchObject({ nearMisses: 0, flipThroughs: 0, bestComboInRun: 0 });
  });

  it('safe-pass не считается ни near-miss, ни flip-through', () => {
    const { run } = stepRun(withRings([ring({})]), idle, DT);
    expect(run).toMatchObject({ nearMisses: 0, flipThroughs: 0 });
  });

  it('пролёт кольца в прыжке считается flip-through', () => {
    const base = withRings([ring({ gapCenter: Math.PI })]);
    const flip = { elapsed: 0.5 * FLIP_DURATION - DT, fromAngle: 0 };
    const run = { ...base, world: { ...base.world, player: { ...base.world.player, flip } } };
    const r = stepRun(run, idle, DT);
    expect(r.feedback).toEqual(['flip-through']);
    expect(r.run).toMatchObject({ flipThroughs: 1, nearMisses: 0, combo: 1 });
  });
});

describe('мины', () => {
  /** Кольцо с проёмом напротив игрока и мина на том же z; игрок в прыжке на прогрессе progress */
  const flying = (progress: number): RunState => {
    const run = withRings([ring({ gapCenter: Math.PI }), mine({})]);
    // шаг сначала двигает прыжок на DT, потом проверяет пересечение
    const flip = { elapsed: progress * FLIP_DURATION - DT, fromAngle: 0 };
    return { ...run, world: { ...run.world, player: { ...run.world.player, flip } } };
  };

  it('в полёте на прогрессе 0.5 убивает мина, кольцо не бьёт', () => {
    const run = flying(0.5);
    const { events } = stepWorld(run.world, idle, DT);
    expect(events.find((e) => e.kind === 'ring')?.hit).toBe(false);
    const r = stepRun(run, idle, DT);
    expect(r.run.status).toBe('dead');
    expect(r.feedback).toEqual([{ kind: 'hit', cause: 'mine' }]);
  });

  it('на стене в проёме игрок проходит мимо мины живым', () => {
    const r = stepRun(withRings([ring({}), mine({})]), idle, DT);
    expect(r.run.status).toBe('running');
    expect(r.feedback).toEqual(['safe-pass']);
  });

  it('на прогрессе 0.1 при кольце вне проёма убивает кольцо', () => {
    const r = stepRun(flying(0.1), idle, DT);
    expect(r.run.status).toBe('dead');
    expect(r.feedback).toEqual([{ kind: 'hit', cause: 'ring' }]);
  });
});

describe('бессмертие', () => {
  it('удар кольцом не убивает и не даёт очков', () => {
    const run = { ...withRings([ring({ gapCenter: Math.PI })]), immortal: true, combo: 3 };
    const r = stepRun(run, idle, DT);
    expect(r.run.status).toBe('running');
    expect(r.run.combo).toBe(3);
    expect(r.feedback).toEqual([]);
  });

  it('по умолчанию забег смертен', () => {
    expect(createRun(1).immortal).toBe(false);
  });
});

describe('зоны', () => {
  it('забег начинается в зоне 0', () => {
    expect(createRun(1).zoneIndex).toBe(0);
  });

  it('при смене зоны один раз отдаёт feedback zone', () => {
    const start = withRings([]);
    let run: RunState = { ...start, world: { ...start.world, distance: ZONE_LENGTH - 0.01 } };
    const first = stepRun(run, idle, DT);
    run = first.run;
    expect(run.zoneIndex).toBe(1);
    expect(first.feedback).toEqual([{ kind: 'zone', index: 1, name: ZONE_NAMES[1] }]);
    expect(stepRun(run, idle, DT).feedback).toEqual([]);
  });
});

describe('dead', () => {
  it('мир заморожен, deadFor растёт, hitStop убывает', () => {
    const d = dead();
    const r = stepRun(d, { axis: 1, flip: true }, DT);
    expect(r.run.world).toBe(d.world);
    expect(r.run.deadFor).toBeCloseTo(DT);
    expect(r.run.hitStop).toBeCloseTo(HIT_STOP_TIME - DT);
    expect(r.feedback).toEqual([]);
  });

  it('canRestart ложь до DEATH_RESTART_DELAY и истина после', () => {
    let d = dead();
    expect(canRestart(d)).toBe(false);
    while (d.deadFor < DEATH_RESTART_DELAY - 0.05) {
      d = stepRun(d, idle, DT).run;
      expect(canRestart(d)).toBe(false);
    }
    // 0.05 = три кадра, сумма dt может недотянуть на ошибку округления
    for (let i = 0; i < 3; i++) d = stepRun(d, idle, DT).run;
    expect(canRestart(d)).toBe(true);
    expect(canRestart(stepRun(dead(), idle, DEATH_RESTART_DELAY).run)).toBe(true);
  });

  it('canRestart ложь вне dead', () => {
    expect(canRestart(createRun(1))).toBe(false);
    expect(canRestart({ ...startRun(createRun(1)), deadFor: 10 })).toBe(false);
  });
});

describe('очки', () => {
  it('никогда не убывают при случайном вводе', () => {
    const rnd = createRng(7);
    let run = startRun(createRun(3));
    let prev = 0;
    for (let i = 0; i < 20000 && run.status === 'running'; i++) {
      run = stepRun(run, { axis: rnd() * 2 - 1, flip: rnd() < 0.05 }, DT).run;
      const s = runScore(run);
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
  });

  it('бот проходит 500 колец с растущими очками и без смерти', () => {
    const bot = createBot();
    let run = startRun(createRun(11));
    let passed = 0;
    let prev = 0;
    while (passed < 500) {
      const step = stepRun(run, { axis: stepBot(bot, run.world), flip: false }, DT);
      run = step.run;
      expect(run.status).toBe('running');
      const s = runScore(run);
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
      passed += step.feedback.length;
    }
    expect(run.bonus).toBeGreaterThan(0);
    expect(prev).toBeGreaterThan(run.world.distance);
  });
});
