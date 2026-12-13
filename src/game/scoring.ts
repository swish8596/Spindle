// Подсчёт очков: дистанция плюс бонус за кольца, комбо за near miss и пролёт в прыжке.
import {
  COMBO_KEEP_MARGIN,
  COMBO_MAX,
  COMBO_STEP,
  FLIP_THROUGH_POINTS,
  NEAR_MISS_MARGIN,
  RING_BASE_POINTS,
} from './constants';

/** Отклик на проход кольца */
export type PassFeedback = 'near-miss' | 'flip-through' | 'safe-pass' | 'combo-break';

/** Отклик на событие забега: на него подписываются звук, частицы и интерфейс */
export type Feedback =
  | PassFeedback
  | { kind: 'hit'; cause: 'ring' | 'mine' }
  | { kind: 'zone'; index: number; name: string };

export interface ScoreState {
  bonus: number;
  combo: number;
}

export function multiplier(combo: number): number {
  return 1 + combo * COMBO_STEP;
}

/** Начисляет очки за пройденное без удара кольцо; множитель берётся от уже обновлённого combo */
export function applyRingPass(
  state: ScoreState,
  margin: number,
  airborne: boolean,
): { state: ScoreState; feedback: PassFeedback } {
  const up = Math.min(COMBO_MAX, state.combo + 1);
  if (airborne) {
    return {
      state: { combo: up, bonus: state.bonus + FLIP_THROUGH_POINTS * multiplier(up) },
      feedback: 'flip-through',
    };
  }
  if (margin < NEAR_MISS_MARGIN) {
    return {
      state: { combo: up, bonus: state.bonus + RING_BASE_POINTS * multiplier(up) },
      feedback: 'near-miss',
    };
  }
  if (margin < COMBO_KEEP_MARGIN) {
    return {
      state: {
        combo: state.combo,
        bonus: state.bonus + RING_BASE_POINTS * multiplier(state.combo),
      },
      feedback: 'safe-pass',
    };
  }
  return {
    state: { combo: 0, bonus: state.bonus + RING_BASE_POINTS },
    feedback: state.combo > 0 ? 'combo-break' : 'safe-pass',
  };
}

export function totalScore(distance: number, bonus: number): number {
  return Math.floor(distance) + Math.floor(bonus);
}
