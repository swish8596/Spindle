import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, loadSettings, validateSettings } from '../src/platform/settings';
import { createStorage, type StorageBackend } from '../src/platform/storage';
import { TOUCH_SENSITIVITY_MAX, TOUCH_SENSITIVITY_MIN } from '../src/game/constants';

const memory = (): StorageBackend & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
};

describe('validateSettings', () => {
  it.each([null, undefined, 5, 'abc', [], true, NaN])(
    'мусор %j даёт значения по умолчанию',
    (raw) => {
      expect(validateSettings(raw)).toEqual(DEFAULT_SETTINGS);
    },
  );

  it('частично заполненный объект: заданное сохраняется, остальное по умолчанию', () => {
    expect(validateSettings({ muted: true, language: 'en' })).toEqual({
      ...DEFAULT_SETTINGS,
      muted: true,
      language: 'en',
    });
  });

  it('значения вне диапазона зажимаются', () => {
    const s = validateSettings({ volume: 7, touchSensitivity: 100 });
    expect(s.volume).toBe(1);
    expect(s.touchSensitivity).toBe(TOUCH_SENSITIVITY_MAX);
    const low = validateSettings({ volume: -1, touchSensitivity: 0 });
    expect(low.volume).toBe(0);
    expect(low.touchSensitivity).toBe(TOUCH_SENSITIVITY_MIN);
  });

  it('неверные типы и неизвестные варианты заменяются', () => {
    const s = validateSettings({
      volume: '0.5',
      muted: 'yes',
      quality: 'ultra',
      reducedMotion: 'off',
      touchSensitivity: Infinity,
      language: 'de',
      extra: 1,
    });
    expect(s).toEqual(DEFAULT_SETTINGS);
  });

  it('верные настройки проходят без изменений', () => {
    const ok = {
      volume: 0.3,
      muted: true,
      quality: 'low',
      reducedMotion: 'on',
      touchSensitivity: 1.5,
      language: 'ru',
    } as const;
    expect(validateSettings(ok)).toEqual(ok);
  });

  it('объект с бросающим геттером даёт значения по умолчанию', () => {
    const evil = {
      get volume(): number {
        throw new Error('boom');
      },
    };
    expect(validateSettings(evil)).toEqual(DEFAULT_SETTINGS);
  });
});

describe('loadSettings', () => {
  it('читает spindle:settings, повреждённую запись заменяет значениями по умолчанию', () => {
    const backend = memory();
    const storage = createStorage(backend);
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
    storage.saveSettings({ ...DEFAULT_SETTINGS, language: 'en' });
    expect(loadSettings(storage).language).toBe('en');
    backend.data.set('spindle:settings', '{');
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
  });

  it('без spindle:settings берёт громкость и mute из старого spindle:audio', () => {
    const backend = memory();
    backend.data.set('spindle:audio', '{"volume":0.4,"muted":true}');
    const s = loadSettings(createStorage(backend));
    expect(s).toEqual({ ...DEFAULT_SETTINGS, volume: 0.4, muted: true });
  });
});
