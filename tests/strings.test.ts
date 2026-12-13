import { describe, expect, it } from 'vitest';
import { STRINGS, formatShareText, resolveLang, t, type RunStats } from '../src/ui/strings';

describe('strings', () => {
  it('словари ru и en имеют одинаковый набор ключей и не пусты', () => {
    expect(Object.keys(STRINGS.en).sort()).toEqual(Object.keys(STRINGS.ru).sort());
    for (const dict of Object.values(STRINGS))
      for (const v of Object.values(dict)) expect(v.trim()).not.toBe('');
  });

  it('плейсхолдеры совпадают в ru и en', () => {
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(STRINGS.ru) as (keyof typeof STRINGS.ru)[])
      expect(vars(STRINGS.en[k])).toEqual(vars(STRINGS.ru[k]));
  });

  it.each([
    ['ru-RU', 'ru'],
    ['ru', 'ru'],
    ['RU', 'ru'],
    ['en-US', 'en'],
    ['de', 'en'],
    ['', 'en'],
  ])('auto для %j даёт %s', (nav, lang) => {
    expect(resolveLang('auto', nav)).toBe(lang);
  });

  it('явный язык важнее navigator.language', () => {
    expect(resolveLang('en', 'ru-RU')).toBe('en');
    expect(resolveLang('ru', 'en-US')).toBe('ru');
  });

  it('t подставляет переменные, неизвестные оставляет как есть', () => {
    expect(t('zoneBanner', 'ru', { n: 2, name: 'EMBER' })).toBe('ЗОНА 2 · EMBER');
    expect(t('zoneBanner', 'en', { n: 3 })).toBe('ZONE 3 · {name}');
    expect(t('pause', 'en')).toBe('Pause');
  });
});

describe('formatShareText', () => {
  const stats: RunStats = {
    score: 1234,
    distance: 987.6,
    bestCombo: 6,
    nearMisses: 12,
    flipThroughs: 3,
    zone: 2,
    zoneName: 'Ember',
  };

  it('ru: все числа на месте, дистанция округлена вниз', () => {
    expect(formatShareText(stats, 'ru')).toBe(
      'SPINDLE · счёт 1234 · 987 м · зона 2 EMBER · макс. комбо 6 · near miss 12 · flip 3',
    );
  });

  it('en: без незаменённых плейсхолдеров', () => {
    const s = formatShareText(stats, 'en');
    expect(s).toContain('score 1234');
    expect(s).toContain('987 m');
    expect(s).not.toMatch(/[{}]/);
  });
});
