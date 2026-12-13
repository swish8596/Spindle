// Музыкальная математика без Web Audio: ноты, лад, темп, фильтр и планирование долей.
import { clamp, lerp } from '../game/math';
import {
  A4_FREQUENCY,
  A4_MIDI,
  COMBO_NOTE_MAX_DEGREE,
  COMBO_NOTE_OCTAVE,
  CUTOFF_MAX,
  CUTOFF_MIN,
  PENTATONIC,
  SCHEDULE_LOOKAHEAD,
  TEMPO_MAX,
  TEMPO_MIN,
} from './constants';

export { ZONE_ROOTS } from './constants';

export function noteFrequency(midi: number): number {
  return A4_FREQUENCY * 2 ** ((midi - A4_MIDI) / 12);
}

/** MIDI-нота ступени пентатоники; каждые 5 ступеней — октава вверх, отрицательные идут вниз */
export function scaleNote(degree: number, rootMidi: number): number {
  const octave = Math.floor(degree / PENTATONIC.length);
  const step = degree - octave * PENTATONIC.length;
  return rootMidi + 12 * octave + PENTATONIC[step]!;
}

/** BPM: линейно от TEMPO_MIN до TEMPO_MAX по доле скорости 0..1 */
export function tempoFromSpeed(speedRatio: number): number {
  return lerp(TEMPO_MIN, TEMPO_MAX, clamp(speedRatio, 0, 1));
}

/** Нота отклика на combo: чем больше combo, тем выше, в пределах двух октав над корнем + октава */
export function comboNote(combo: number, rootMidi: number): number {
  return scaleNote(
    clamp(Math.floor(combo), 0, COMBO_NOTE_MAX_DEGREE),
    rootMidi + COMBO_NOTE_OCTAVE,
  );
}

/** Частота среза lowpass: логарифмически от CUTOFF_MIN до CUTOFF_MAX */
export function cutoffForSpeed(speedRatio: number): number {
  return CUTOFF_MIN * (CUTOFF_MAX / CUTOFF_MIN) ** clamp(speedRatio, 0, 1);
}

/**
 * Доли, которые надо запланировать сейчас: все из [now, now + lookahead).
 * Отставшее nextBeatTime (вкладка спала) догоняется по той же сетке, без пачки долей в прошлом.
 */
export function scheduleBeats(
  now: number,
  nextBeatTime: number,
  bpm: number,
  lookahead = SCHEDULE_LOOKAHEAD,
): { beatTimes: number[]; nextBeatTime: number } {
  const step = 60 / bpm;
  let t = nextBeatTime;
  if (t < now) t += Math.ceil((now - t) / step) * step;
  const beatTimes: number[] = [];
  const end = now + lookahead;
  while (t < end) {
    beatTimes.push(t);
    t += step;
  }
  return { beatTimes, nextBeatTime: t };
}
