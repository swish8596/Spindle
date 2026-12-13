import { describe, expect, it } from 'vitest';
import { FrameStats } from '../src/platform/perf';

function fill(stats: FrameStats, ms: number, n: number): void {
  for (let i = 0; i < n; i++) stats.push(ms);
}

describe('FrameStats', () => {
  it('пустая статистика даёт нули', () => {
    const s = new FrameStats(8);
    expect(s.p50()).toBe(0);
    expect(s.p5Fps()).toBe(0);
    expect(s.avgFps()).toBe(0);
    expect(s.droppedRatio()).toBe(0);
  });

  it('ровные 60 FPS', () => {
    const s = new FrameStats(100);
    fill(s, 1000 / 60, 100);
    expect(s.p50()).toBeCloseTo(60, 3);
    expect(s.p5Fps()).toBeCloseTo(60, 3);
    expect(s.avgFps()).toBeCloseTo(60, 3);
    expect(s.droppedRatio()).toBe(0);
  });

  it('p5 по ближайшему рангу: 5 медленных из 100 не трогают его, 6 — опускают', () => {
    const s = new FrameStats(100);
    fill(s, 10, 95);
    fill(s, 50, 5);
    expect(s.p5Fps()).toBe(100);
    expect(s.p50()).toBe(100);
    expect(s.droppedRatio()).toBeCloseTo(0.05);
    s.reset();
    fill(s, 10, 94);
    fill(s, 50, 6);
    expect(s.p5Fps()).toBe(20);
  });

  it('медиана нечётного набора и среднее', () => {
    const s = new FrameStats(10);
    for (const ms of [40, 10, 20]) s.push(ms);
    expect(s.p50()).toBe(50);
    expect(s.avgFps()).toBeCloseTo(1000 / (70 / 3));
    expect(s.droppedRatio()).toBeCloseTo(1 / 3);
  });

  it('кольцевой буфер вытесняет старые кадры', () => {
    const s = new FrameStats(4);
    fill(s, 100, 4);
    fill(s, 10, 4);
    expect(s.frames).toBe(4);
    expect(s.p5Fps()).toBe(100);
    expect(s.avgFps()).toBeCloseTo(100);
    expect(s.droppedRatio()).toBe(0);
  });

  it('reset очищает', () => {
    const s = new FrameStats(4);
    fill(s, 40, 3);
    s.reset();
    s.push(20);
    expect(s.frames).toBe(1);
    expect(s.p50()).toBe(50);
    expect(s.droppedRatio()).toBe(0);
  });
});
