import { describe, expect, it } from 'vitest';
import { MAX_VOICES, VOICE_RESERVE } from '../src/audio/constants';
import { createAudioEngine, voiceAllowed, type AudioEngine } from '../src/audio/engine';
import { createStorage } from '../src/platform/storage';

/** Вызывает все методы движка: ни один не должен бросить */
const exercise = (e: AudioEngine) => {
  e.bind()();
  e.unlock();
  e.start(1);
  e.feedback('near-miss', 3);
  e.feedback('flip-through', 3);
  e.feedback('safe-pass', 0);
  e.feedback('combo-break', 0);
  e.feedback({ kind: 'zone', index: 1, name: 'Ember' }, 0);
  e.feedback({ kind: 'hit', cause: 'mine' }, 0);
  e.flip();
  e.land();
  e.update(0.5, 1);
  e.toggleMute();
  e.setVolume(0.3);
  e.setPaused(true);
  e.setPaused(false);
  e.stop();
  return e.getBeatPhase();
};

describe('createAudioEngine', () => {
  it('без AudioContext возвращает заглушку с теми же методами', () => {
    const e = createAudioEngine(null);
    expect(() => exercise(e)).not.toThrow();
    expect(exercise(e)).toBe(1);
    expect(e.debug()).toEqual({ state: 'unavailable', voices: 0, muted: false });
  });

  it('в окружении без Web Audio по умолчанию тоже заглушка', () => {
    expect(() => exercise(createAudioEngine())).not.toThrow();
  });

  it('бросающий конструктор AudioContext не ломает игру', () => {
    class Broken {
      constructor() {
        throw new Error('NotAllowedError');
      }
    }
    const e = createAudioEngine(Broken as unknown as new () => AudioContext, createStorage(null));
    expect(() => exercise(e)).not.toThrow();
    expect(e.debug().state).toBe('failed');
    expect(e.getBeatPhase()).toBe(1);
  });
});

describe('voiceAllowed', () => {
  it('high звучит до MAX_VOICES, low оставляет запас VOICE_RESERVE', () => {
    expect(voiceAllowed(0, 'low')).toBe(true);
    expect(voiceAllowed(MAX_VOICES - VOICE_RESERVE - 1, 'low')).toBe(true);
    expect(voiceAllowed(MAX_VOICES - VOICE_RESERVE, 'low')).toBe(false);
    expect(voiceAllowed(MAX_VOICES - VOICE_RESERVE, 'high')).toBe(true);
    expect(voiceAllowed(MAX_VOICES - 1, 'high')).toBe(true);
    expect(voiceAllowed(MAX_VOICES, 'high')).toBe(false);
  });
});
