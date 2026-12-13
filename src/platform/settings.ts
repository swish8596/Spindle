// Настройки игрока: звук, качество, анимация, тач, язык. Хранятся в spindle:settings.
import { DEFAULT_VOLUME } from '../audio/constants';
import { TOUCH_SENSITIVITY, TOUCH_SENSITIVITY_MAX, TOUCH_SENSITIVITY_MIN } from '../game/constants';
import { clamp } from '../game/math';
import type { createStorage } from './storage';

export type QualitySetting = 'auto' | 'high' | 'medium' | 'low';

export interface Settings {
  /** Громкость 0..1 */
  volume: number;
  muted: boolean;
  quality: QualitySetting;
  /** 'auto' — по prefers-reduced-motion системы */
  reducedMotion: 'auto' | 'on';
  /** Множитель чувствительности тача */
  touchSensitivity: number;
  language: 'auto' | 'ru' | 'en';
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  volume: DEFAULT_VOLUME,
  muted: false,
  quality: 'auto',
  reducedMotion: 'auto',
  touchSensitivity: TOUCH_SENSITIVITY,
  language: 'auto',
};

const QUALITIES: readonly unknown[] = ['auto', 'high', 'medium', 'low'];
const MOTIONS: readonly unknown[] = ['auto', 'on'];
const LANGUAGES: readonly unknown[] = ['auto', 'ru', 'en'];

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const pick = <T>(v: unknown, allowed: readonly unknown[], fallback: T): T =>
  allowed.includes(v) ? (v as T) : fallback;

/** Настройки из чего угодно: отсутствующее и неверное заменяется значениями по умолчанию, числа зажимаются */
export function validateSettings(raw: unknown): Settings {
  try {
    return validate(typeof raw === 'object' && raw !== null ? { ...raw } : {});
  } catch {
    // объект с бросающими геттерами или прокси
    return { ...DEFAULT_SETTINGS };
  }
}

function validate(r: Record<string, unknown>): Settings {
  const d = DEFAULT_SETTINGS;
  return {
    volume: isNumber(r.volume) ? clamp(r.volume, 0, 1) : d.volume,
    muted: typeof r.muted === 'boolean' ? r.muted : d.muted,
    quality: pick(r.quality, QUALITIES, d.quality),
    reducedMotion: pick(r.reducedMotion, MOTIONS, d.reducedMotion),
    touchSensitivity: isNumber(r.touchSensitivity)
      ? clamp(r.touchSensitivity, TOUCH_SENSITIVITY_MIN, TOUCH_SENSITIVITY_MAX)
      : d.touchSensitivity,
    language: pick(r.language, LANGUAGES, d.language),
  };
}

/** Настройки из хранилища; если их ещё нет, громкость и mute берутся из старого spindle:audio */
export function loadSettings(storage: ReturnType<typeof createStorage>): Settings {
  return validateSettings(storage.loadSettings() ?? storage.loadAudio());
}
