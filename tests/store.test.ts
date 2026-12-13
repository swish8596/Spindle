import { describe, expect, it } from 'vitest';
import { multiplier } from '../src/game/scoring';
import { createGameStore } from '../src/game/store';

const watch = () => {
  const store = createGameStore();
  let calls = 0;
  store.subscribe(() => calls++);
  return { store, calls: () => calls };
};

describe('store.sync', () => {
  it('не обновляет стор при неизменных значениях', () => {
    const { store, calls } = watch();
    store.getState().sync({ status: 'running', score: 10, combo: 0 });
    expect(calls()).toBe(1);
    store.getState().sync({ status: 'running', score: 10, combo: 0 });
    store.getState().sync({ status: 'running', score: 10.7, combo: 0 });
    expect(calls()).toBe(1);
  });

  it('обновляет при смене целой части счёта, combo или статуса', () => {
    const { store, calls } = watch();
    const { sync } = store.getState();
    sync({ status: 'running', score: 10, combo: 0 });
    sync({ status: 'running', score: 11, combo: 0 });
    sync({ status: 'running', score: 11, combo: 2 });
    sync({ status: 'dead', score: 11, combo: 2 });
    expect(calls()).toBe(4);
    expect(store.getState()).toMatchObject({ score: 11, combo: 2, multiplier: multiplier(2) });
  });

  it('при смерти с рекордом выставляет best и newBest, новый забег сбрасывает newBest', () => {
    const store = createGameStore();
    const { sync, setBest } = store.getState();
    setBest(50);
    sync({ status: 'running', score: 80, combo: 0 });
    expect(store.getState()).toMatchObject({ best: 50, newBest: false });
    sync({ status: 'dead', score: 80, combo: 0 });
    expect(store.getState()).toMatchObject({ best: 80, newBest: true });
    sync({ status: 'running', score: 0, combo: 0 });
    expect(store.getState()).toMatchObject({ best: 80, newBest: false });
  });

  it('смерть без рекорда не трогает best', () => {
    const store = createGameStore();
    store.getState().setBest(100);
    store.getState().sync({ status: 'dead', score: 100, combo: 0 });
    expect(store.getState()).toMatchObject({ best: 100, newBest: false });
  });
});

describe('store: пауза и выход в меню', () => {
  it('пауза только во время бега', () => {
    const store = createGameStore();
    store.getState().pauseGame();
    expect(store.getState().pause.mode).toBe('play');
    store.getState().sync({ status: 'running', score: 0, combo: 0 });
    store.getState().pauseGame();
    expect(store.getState().pause.mode).toBe('paused');
  });

  it('resumeGame запускает отсчёт, exitToMenu снимает паузу и ставит команду', () => {
    const store = createGameStore();
    store.getState().sync({ status: 'running', score: 0, combo: 0 });
    store.getState().pauseGame();
    store.getState().resumeGame();
    expect(store.getState().pause.mode).toBe('resuming');
    store.getState().pauseGame();
    store.getState().exitToMenu();
    expect(store.getState()).toMatchObject({ pause: { mode: 'play' }, command: 'menu' });
  });
});

describe('store: потеря WebGL-контекста', () => {
  it('потеря ставит паузу и не даёт продолжить, восстановление запускает отсчёт', () => {
    const store = createGameStore();
    store.getState().sync({ status: 'running', score: 0, combo: 0 });
    store.getState().setContextLost(true);
    expect(store.getState()).toMatchObject({ contextLost: true, pause: { mode: 'paused' } });
    store.getState().resumeGame();
    expect(store.getState().pause.mode).toBe('paused');
    store.getState().setContextLost(false);
    expect(store.getState()).toMatchObject({ contextLost: false, pause: { mode: 'resuming' } });
  });

  it('вне забега потеря только отмечается', () => {
    const store = createGameStore();
    store.getState().setContextLost(true);
    expect(store.getState()).toMatchObject({ contextLost: true, pause: { mode: 'play' } });
    store.getState().setContextLost(false);
    expect(store.getState().pause.mode).toBe('play');
  });
});
