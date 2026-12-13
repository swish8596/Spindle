import { describe, expect, it } from 'vitest';
import { STRINGS, resolveLang, t } from '../src/ui/strings';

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
