import { describe, expect, it } from 'vitest';
import { createStorage, type StorageBackend } from '../src/platform/storage';

const memory = (): StorageBackend & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
};

const throwing: StorageBackend = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
};

describe('createStorage', () => {
  it('пишет и читает рекорд в памяти по ключу spindle:best', () => {
    const backend = memory();
    const s = createStorage(backend);
    expect(s.loadBest()).toBe(0);
    s.saveBest(1234);
    expect(backend.data.get('spindle:best')).toBe('1234');
    expect(s.loadBest()).toBe(1234);
  });

  it('бросающий исключения backend не ломает игру', () => {
    const s = createStorage(throwing);
    expect(() => s.saveBest(5)).not.toThrow();
    expect(s.loadBest()).toBe(0);
    expect(() => s.saveTheme('new-year')).not.toThrow();
    expect(s.loadTheme()).toBeNull();
  });

  it('пишет и читает тему по ключу spindle:theme', () => {
    const backend = memory();
    const s = createStorage(backend);
    expect(s.loadTheme()).toBeNull();
    s.saveTheme('new-year');
    expect(backend.data.get('spindle:theme')).toBe('new-year');
    expect(s.loadTheme()).toBe('new-year');
  });

  it('без backend работает как пустое хранилище', () => {
    const s = createStorage(null);
    expect(() => s.saveBest(5)).not.toThrow();
    expect(s.loadBest()).toBe(0);
  });

  it.each(['abc', '', '-5', 'NaN', 'Infinity', '{}', '12abc'])('мусор %j даёт 0', (raw) => {
    const backend = memory();
    backend.data.set('spindle:best', raw);
    expect(createStorage(backend).loadBest()).toBe(0);
  });

  it('читает старый звук по ключу spindle:audio', () => {
    const backend = memory();
    const s = createStorage(backend);
    expect(s.loadAudio()).toBeNull();
    backend.data.set('spindle:audio', '{"volume":0.5,"muted":true}');
    expect(s.loadAudio()).toEqual({ volume: 0.5, muted: true });
  });

  it('пишет и читает настройки по ключу spindle:settings', () => {
    const backend = memory();
    const s = createStorage(backend);
    expect(s.loadSettings()).toBeNull();
    s.saveSettings({ volume: 0.5 });
    expect(backend.data.get('spindle:settings')).toBe('{"volume":0.5}');
    expect(s.loadSettings()).toEqual({ volume: 0.5 });
    const t = createStorage(throwing);
    expect(() => t.saveSettings({})).not.toThrow();
    expect(t.loadSettings()).toBeNull();
  });

  it.each([
    '{',
    '5',
    'null',
    '{"volume":"1","muted":false}',
    '{"volume":1}',
    '{"volume":NaN,"muted":true}',
  ])('повреждённый звук %j даёт null', (raw) => {
    const backend = memory();
    backend.data.set('spindle:audio', raw);
    expect(createStorage(backend).loadAudio()).toBeNull();
  });

  it('громкость зажимается в 0..1, бросающий backend не ломает звук', () => {
    const backend = memory();
    backend.data.set('spindle:audio', '{"volume":3,"muted":false}');
    expect(createStorage(backend).loadAudio()).toEqual({ volume: 1, muted: false });
    expect(createStorage(throwing).loadAudio()).toBeNull();
  });
});
