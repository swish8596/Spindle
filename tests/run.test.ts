import { describe, expect, it } from 'vitest';
import { createBot, stepBot } from '../src/game/bot';
import { DEATH_RESTART_DELAY, HIT_STOP_TIME } from '../src/game/constants';
import { createRng } from '../src/game/rng';
import { canRestart, createRun, runScore, startRun, stepRun, type RunState } from '../src/game/run';
import type { PlayerInput, Ring } from '../src/game/types';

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

/** Забег в статусе running с заданными кольцами и выключенным спавнером */
const withRings = (rings: Ring[]): RunState => {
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
    expect(feedback).toEqual(['hit']);
  });

  it('hit и безопасный проход в одном кадре: смерть без очков за проход', () => {
    const before = withRings([ring({ id: 1 }), ring({ id: 2, gapCenter: Math.PI })]);
    const { run, feedback } = stepRun(before, idle, DT);
    expect(run.status).toBe('dead');
    expect(run.bonus).toBe(0);
    expect(feedback).toEqual(['hit']);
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
