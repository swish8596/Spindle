// Кривая сложности: от пройденной дистанции зависят скорость, параметры колец и зона.
import {
  DIFFICULTY_RAMP_DISTANCE,
  MAX_TIER,
  SPEED_MAX,
  SPEED_START,
  ZONE_LENGTH,
  ZONE_NAMES,
} from './constants';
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

export interface Zone {
  index: number;
  /** Тир правил спавна, 0..MAX_TIER */
  tier: number;
  paletteIndex: number;
  name: string;
}

/** Зона на дистанции distance: каждые ZONE_LENGTH единиц новая, палитры идут по кругу */
export function zoneAt(distance: number): Zone {
  const index = Math.floor(distance / ZONE_LENGTH);
  const paletteIndex = index % ZONE_NAMES.length;
  return { index, tier: Math.min(index, MAX_TIER), paletteIndex, name: ZONE_NAMES[paletteIndex]! };
}

/** Время, за которое игрок проедет от fromDistance до toDistance с растущей скоростью speedAt (с) */
export function timeToReach(fromDistance: number, toDistance: number): number {
  let t = 0;
  // шаг 1 ед., скорость берётся в середине шага
  for (let d = fromDistance; d < toDistance; d += 1) {
    const step = Math.min(1, toDistance - d);
    t += step / speedAt(d + step / 2);
  }
  return t;
}
