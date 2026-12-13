// Кривая сложности: от пройденной дистанции зависят скорость и параметры колец.
import { DIFFICULTY_RAMP_DISTANCE, SPEED_MAX, SPEED_START } from './constants';
import { clamp, lerp } from './math';

const easeOutQuad = (t: number) => 1 - (1 - t) * (1 - t);

/** Сложность 0..1: быстро растёт в начале и выходит на 1 к DIFFICULTY_RAMP_DISTANCE */
export function difficultyAt(distance: number): number {
  return easeOutQuad(clamp(distance / DIFFICULTY_RAMP_DISTANCE, 0, 1));
}

/** Скорость движения по трубе на дистанции distance (ед./с) */
export function speedAt(distance: number): number {
  return lerp(SPEED_START, SPEED_MAX, difficultyAt(distance));
}
