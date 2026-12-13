// Пауза забега: play → paused → resuming (отсчёт 3, 2, 1) → play. Во время отсчёта сим стоит и ввод игнорируется.
import { RESUME_COUNTDOWN, TIME_EPSILON } from './constants';

export type PauseMode = 'play' | 'paused' | 'resuming';

export interface PauseState {
  mode: PauseMode;
  /** Оставшееся время отсчёта (с); вне resuming — 0 */
  countdown: number;
}

export const PLAYING: Readonly<PauseState> = { mode: 'play', countdown: 0 };
const PAUSED: Readonly<PauseState> = { mode: 'paused', countdown: 0 };

/** Пауза из любого состояния, в том числе посреди отсчёта */
export function pause(state: PauseState): PauseState {
  return state.mode === 'paused' ? state : PAUSED;
}

/** Из паузы начинается отсчёт; в остальных состояниях ничего не меняется */
export function requestResume(state: PauseState): PauseState {
  return state.mode === 'paused' ? { mode: 'resuming', countdown: RESUME_COUNTDOWN } : state;
}

export function stepPause(state: PauseState, dt: number): PauseState {
  if (state.mode !== 'resuming') return state;
  const countdown = state.countdown - dt;
  return countdown <= TIME_EPSILON ? PLAYING : { mode: 'resuming', countdown };
}

/** Шагает ли мир и читается ли ввод */
export function isSimActive(state: PauseState): boolean {
  return state.mode === 'play';
}
