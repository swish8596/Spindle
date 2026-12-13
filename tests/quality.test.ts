import { describe, expect, it } from 'vitest';
import { qualityFromSearch, settingsFor } from '../src/platform/quality';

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

describe('qualityFromSearch', () => {
  it('без ?quality берётся настройка, auto — high', () => {
    expect(qualityFromSearch('', 'low')).toBe('low');
    expect(qualityFromSearch('', 'medium')).toBe('medium');
    expect(qualityFromSearch('', 'auto')).toBe('high');
    expect(qualityFromSearch('?quality=junk', 'low')).toBe('low');
  });

  it('?quality в адресе важнее настройки', () => {
    expect(qualityFromSearch('?quality=high', 'low')).toBe('high');
    expect(qualityFromSearch('?quality=low', 'high')).toBe('low');
  });

  it('читает ?quality, по умолчанию и при мусоре — high', () => {
    expect(qualityFromSearch('?quality=low')).toBe('low');
    expect(qualityFromSearch('?debug&quality=medium')).toBe('medium');
    expect(qualityFromSearch('?quality=high')).toBe('high');
    expect(qualityFromSearch('')).toBe('high');
    expect(qualityFromSearch('?quality=ultra')).toBe('high');
  });
});
