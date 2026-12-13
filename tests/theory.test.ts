import { describe, expect, it } from 'vitest';
import {
  ZONE_ROOTS,
  comboNote,
  cutoffForSpeed,
  noteFrequency,
  scaleNote,
  scheduleBeats,
  tempoFromSpeed,
} from '../src/audio/theory';
import { CUTOFF_MAX, CUTOFF_MIN } from '../src/audio/constants';
import { createRng } from '../src/game/rng';

describe('noteFrequency', () => {
  it('A4 = 440, октава удваивает частоту', () => {
    expect(noteFrequency(69)).toBe(440);
    expect(noteFrequency(81)).toBeCloseTo(880);
    expect(noteFrequency(57)).toBeCloseTo(220);
    expect(noteFrequency(60)).toBeCloseTo(261.63, 2);
  });
});

describe('scaleNote', () => {
  it('ступени 0..4 — интервалы пентатоники', () => {
    expect([0, 1, 2, 3, 4].map((d) => scaleNote(d, 57))).toEqual([57, 60, 62, 64, 67]);
  });
  it('ступень 5 и дальше поднимает октаву, отрицательные опускают', () => {
    expect(scaleNote(5, 57)).toBe(69);
    expect(scaleNote(7, 57)).toBe(74);
    expect(scaleNote(-1, 57)).toBe(55);
    expect(scaleNote(-5, 57)).toBe(45);
  });
  it('строго растёт со ступенью', () => {
    for (let d = -10; d < 10; d++) expect(scaleNote(d + 1, 48)).toBeGreaterThan(scaleNote(d, 48));
  });
});

describe('ZONE_ROOTS', () => {
  it('A3, F3, C3, E3', () => expect(ZONE_ROOTS).toEqual([57, 53, 48, 52]));
});

describe('tempoFromSpeed', () => {
  it('от 96 до 142 и зажат по краям', () => {
    expect(tempoFromSpeed(0)).toBe(96);
    expect(tempoFromSpeed(1)).toBe(142);
    expect(tempoFromSpeed(0.5)).toBe(119);
    expect(tempoFromSpeed(-1)).toBe(96);
    expect(tempoFromSpeed(2)).toBe(142);
  });
});

describe('comboNote', () => {
  it('строго растёт до combo 9, дальше стоит', () => {
    for (let c = 0; c < 9; c++) expect(comboNote(c + 1, 57)).toBeGreaterThan(comboNote(c, 57));
    expect(comboNote(9, 57)).toBe(comboNote(50, 57));
  });
  it('укладывается в две октавы', () => {
    expect(comboNote(9, 57) - comboNote(0, 57)).toBeLessThanOrEqual(24);
    expect(comboNote(-3, 57)).toBe(comboNote(0, 57));
  });
});

describe('cutoffForSpeed', () => {
  it('от 400 до 3200, середина — среднее геометрическое', () => {
    expect(cutoffForSpeed(0)).toBe(CUTOFF_MIN);
    expect(cutoffForSpeed(1)).toBeCloseTo(CUTOFF_MAX);
    expect(cutoffForSpeed(0.5)).toBeCloseTo(Math.sqrt(CUTOFF_MIN * CUTOFF_MAX));
    expect(cutoffForSpeed(-1)).toBe(CUTOFF_MIN);
    expect(cutoffForSpeed(5)).toBeCloseTo(CUTOFF_MAX);
  });
});

describe('scheduleBeats', () => {
  it('все доли в [now, now + lookahead)', () => {
    const { beatTimes, nextBeatTime } = scheduleBeats(10, 10, 120, 0.12);
    expect(beatTimes).toEqual([10]);
    expect(nextBeatTime).toBe(10.5);
  });

  it('догоняет отставание по сетке, не планируя прошлое', () => {
    const { beatTimes, nextBeatTime } = scheduleBeats(100.3, 10, 120, 0.12);
    expect(beatTimes).toEqual([]);
    expect(nextBeatTime).toBeCloseTo(100.5);
    const late = scheduleBeats(100.45, 10, 120, 0.12);
    expect(late.beatTimes).toHaveLength(1);
    expect(late.beatTimes[0]).toBeCloseTo(100.5);
  });

  it('длинная серия вызовов: без дублей и пропусков', () => {
    const rnd = createRng(7);
    const bpm = 240;
    const step = 60 / bpm;
    let now = 0;
    let next = 0.2;
    const all: number[] = [];
    for (let i = 0; i < 5000; i++) {
      // кадры от 1 до 100 мс: всегда чаще lookahead
      now += 0.001 + rnd() * 0.099;
      const r = scheduleBeats(now, next, bpm, 0.12);
      for (const t of r.beatTimes) {
        expect(t).toBeGreaterThanOrEqual(now - 1e-9);
        expect(t).toBeLessThan(now + 0.12);
      }
      all.push(...r.beatTimes);
      next = r.nextBeatTime;
    }
    expect(all.length).toBeGreaterThan(100);
    for (let i = 1; i < all.length; i++) expect(all[i]! - all[i - 1]!).toBeCloseTo(step, 9);
    // сетка начинается с первой доли и доходит до окна последнего вызова
    expect(all[0]).toBe(0.2);
    expect(next - all[all.length - 1]!).toBeCloseTo(step, 9);
    expect(next).toBeGreaterThanOrEqual(now + 0.12);
  });
});
