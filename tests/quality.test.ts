import { describe, expect, it } from 'vitest';
import {
  AUTO_QUALITY_COOLDOWN,
  AUTO_QUALITY_GRACE,
  explicitQuality,
  initialQuality,
  nextQuality,
  settingsFor,
  type FrameSample,
} from '../src/platform/quality';

describe('settingsFor', () => {
  it('high: dpr 2 и всё включено', () => {
    expect(settingsFor('high')).toEqual({
      dprMax: 2,
      bloom: true,
      vignette: true,
      chroma: true,
      particles: 200,
      speedLines: 80,
      snow: 400,
    });
  });

  it('medium: dpr 1.5, bloom и vignette без аберрации', () => {
    expect(settingsFor('medium')).toEqual({
      dprMax: 1.5,
      bloom: true,
      vignette: true,
      chroma: false,
      particles: 100,
      speedLines: 50,
      snow: 250,
    });
  });

  it('low: dpr 1 и без постобработки', () => {
    expect(settingsFor('low')).toEqual({
      dprMax: 1,
      bloom: false,
      vignette: false,
      chroma: false,
      particles: 40,
      speedLines: 24,
      snow: 120,
    });
  });
});

describe('explicitQuality', () => {
  it('auto без ?quality — null, явный выбор — уровень', () => {
    expect(explicitQuality('', 'auto')).toBeNull();
    expect(explicitQuality('?quality=low', 'auto')).toBe('low');
    expect(explicitQuality('', 'medium')).toBe('medium');
    expect(explicitQuality('?quality=junk', 'low')).toBe('low');
    expect(explicitQuality('?quality=ultra', 'auto')).toBeNull();
  });

  it('?quality в адресе важнее настройки', () => {
    expect(explicitQuality('?quality=high', 'low')).toBe('high');
    expect(explicitQuality('?debug&quality=medium', 'low')).toBe('medium');
  });
});

describe('nextQuality', () => {
  const ok: FrameSample = { p5Fps: 58, droppedRatio: 0, sinceActive: 10, sinceDrop: 10 };
  const slow: FrameSample = { ...ok, p5Fps: 30 };

  it('понижает на один уровень при низком p5 или частых просадках', () => {
    expect(nextQuality('high', slow)).toBe('medium');
    expect(nextQuality('medium', slow)).toBe('low');
    expect(nextQuality('low', slow)).toBe('low');
    expect(nextQuality('high', { ...ok, droppedRatio: 0.2 })).toBe('medium');
  });

  it('никогда не повышает', () => {
    expect(nextQuality('low', ok)).toBe('low');
    expect(nextQuality('medium', ok)).toBe('medium');
  });

  it('ждёт паузу между понижениями', () => {
    expect(nextQuality('high', { ...slow, sinceDrop: AUTO_QUALITY_COOLDOWN - 0.1 })).toBe('high');
    expect(nextQuality('high', { ...slow, sinceDrop: AUTO_QUALITY_COOLDOWN })).toBe('medium');
  });

  it('не оценивает первые секунды после старта и паузы', () => {
    expect(nextQuality('high', { ...slow, sinceActive: AUTO_QUALITY_GRACE - 0.1 })).toBe('high');
    expect(nextQuality('high', { ...slow, sinceActive: AUTO_QUALITY_GRACE })).toBe('medium');
  });
});

describe('initialQuality', () => {
  const strong = { cores: 8, memoryGb: 8, touch: false, screenWidth: 1440 };
  it('сильное устройство и неизвестные параметры — high', () => {
    expect(initialQuality(strong)).toBe('high');
    expect(initialQuality({ touch: false, screenWidth: 1440 })).toBe('high');
    expect(initialQuality({ ...strong, touch: true, screenWidth: 800 })).toBe('high');
  });
  it('мало ядер, мало памяти или узкий тач-экран — low', () => {
    expect(initialQuality({ ...strong, cores: 4 })).toBe('low');
    expect(initialQuality({ ...strong, memoryGb: 4 })).toBe('low');
    expect(initialQuality({ ...strong, touch: true, screenWidth: 390 })).toBe('low');
  });
});
