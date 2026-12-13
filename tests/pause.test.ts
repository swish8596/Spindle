import { describe, expect, it } from 'vitest';
import { RESUME_COUNTDOWN } from '../src/game/constants';
import {
  PLAYING,
  isSimActive,
  pause,
  requestResume,
  stepPause,
  type PauseState,
} from '../src/game/pause';

const run = (s: PauseState, steps: number, dt: number) => {
  for (let i = 0; i < steps; i++) s = stepPause(s, dt);
  return s;
};

describe('pause', () => {
  it('play → paused → resuming → play', () => {
    const paused = pause(PLAYING);
    expect(paused.mode).toBe('paused');
    const resuming = requestResume(paused);
    expect(resuming).toEqual({ mode: 'resuming', countdown: RESUME_COUNTDOWN });
    expect(stepPause(resuming, RESUME_COUNTDOWN)).toEqual(PLAYING);
  });

  it('отсчёт длится ровно 3 секунды по секунде на цифру', () => {
    expect(RESUME_COUNTDOWN).toBe(3);
    const dt = 1 / 60;
    const start = requestResume(pause(PLAYING));
    expect(Math.ceil(run(start, 1, dt).countdown)).toBe(3);
    expect(Math.ceil(run(start, 61, dt).countdown)).toBe(2);
    expect(Math.ceil(run(start, 121, dt).countdown)).toBe(1);
    expect(run(start, 179, dt).mode).toBe('resuming');
    expect(run(start, 180, dt)).toEqual(PLAYING);
  });

  it('пауза посреди отсчёта возвращает в paused', () => {
    const s = stepPause(requestResume(pause(PLAYING)), 1.5);
    expect(pause(s)).toEqual({ mode: 'paused', countdown: 0 });
  });

  it('requestResume вне паузы ничего не меняет, повторная пауза тоже', () => {
    expect(requestResume(PLAYING)).toBe(PLAYING);
    const resuming = requestResume(pause(PLAYING));
    expect(requestResume(resuming)).toBe(resuming);
    const paused = pause(PLAYING);
    expect(pause(paused)).toBe(paused);
  });

  it('stepPause двигает только отсчёт', () => {
    expect(stepPause(PLAYING, 1)).toBe(PLAYING);
    const paused = pause(PLAYING);
    expect(stepPause(paused, 100)).toBe(paused);
  });

  it('isSimActive только в play', () => {
    expect(isSimActive(PLAYING)).toBe(true);
    expect(isSimActive(pause(PLAYING))).toBe(false);
    expect(isSimActive(requestResume(pause(PLAYING)))).toBe(false);
  });
});
