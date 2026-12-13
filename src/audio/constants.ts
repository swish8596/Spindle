// Все числа звука: частоты (Гц), длительности (с), громкости (0..1), ноты (MIDI).

// --- теория ---
export const A4_MIDI = 69;
export const A4_FREQUENCY = 440;
/** Минорная пентатоника: интервалы от корня в полутонах */
export const PENTATONIC = [0, 3, 5, 7, 10] as const;
/** Корни зон по paletteIndex: A3, F3, C3, E3 */
export const ZONE_ROOTS = [57, 53, 48, 52] as const;
export const TEMPO_MIN = 96;
export const TEMPO_MAX = 142;
export const CUTOFF_MIN = 400;
/** Дрон остаётся тёмным фоном: выше среза пила начинает жужжать и перебивать партию */
export const CUTOFF_MAX = 1200;
/** Самая высокая ступень пентатоники для combo: 0..9 — две октавы */
export const COMBO_NOTE_MAX_DEGREE = 9;
/** Нота combo звучит на октаву выше корня зоны */
export const COMBO_NOTE_OCTAVE = 12;
export const SCHEDULE_LOOKAHEAD = 0.12;
/** Пик uBeat туннеля на доле: uBeat = (1 - phase)³ · BEAT_PULSE */
export const BEAT_PULSE = 0.35;

// --- движок ---
/** Короткий fade на старте и в конце любого звука */
export const FADE = 0.008;
export const MAX_VOICES = 24;
/** Столько голосов оставлено под музыку и важные звуки: низкий приоритет до них не доходит */
export const VOICE_RESERVE = 4;
export const DEFAULT_VOLUME = 0.8;
export const COMPRESSOR_THRESHOLD = -18;
export const COMPRESSOR_RATIO = 4;
/** Постоянная времени плавных изменений в update и при mute */
export const SMOOTH_TIME = 0.05;
/** Пауза перед suspend: даёт fade громкости доиграть */
export const SUSPEND_DELAY_MS = 60;
export const NOISE_BUFFER_SECONDS = 2;
/** Минимальный уровень экспоненциального затухания (exponentialRamp не умеет 0) */
export const SILENCE = 0.0001;

// --- музыка ---
export const MUSIC_LEVEL = 0.65;
export const SCHEDULER_INTERVAL_MS = 25;
/** Шаг сетки — восьмая: две на долю */
export const STEPS_PER_BEAT = 2;
/** Малая расстройка: медленное биение без дребезга */
export const DRONE_DETUNE_CENTS = 3;
export const DRONE_SAW_LEVEL = 0.04;
export const DRONE_SUB_LEVEL = 0.12;
export const DRONE_FADE_IN = 1;
export const DRONE_FILTER_Q = 0.7;
export const ROOT_GLIDE_TIME = 1.5;
export const DEATH_CUTOFF = 200;
export const DEATH_CLOSE_TIME = 0.3;
export const KICK_START_FREQ = 120;
export const KICK_END_FREQ = 40;
export const KICK_PITCH_TIME = 0.12;
export const KICK_DURATION = 0.18;
export const KICK_LEVEL = 0.7;
export const HAT_HIGHPASS = 7000;
export const HAT_DURATION = 0.04;
export const HAT_LEVEL = 0.2;
export const ARP_DURATION = 0.15;
export const ARP_LEVEL = 0.22;
export const ARP_DENSITY_BASE = 0.25;
export const ARP_DENSITY_SPEED = 0.45;
export const ARP_DENSITY_TIER = 0.1;
/** Ступени арпеджио: корень + 0..ARP_DEGREES-1 */
export const ARP_DEGREES = 8;
export const ARP_OCTAVE = 12;
export const RISER_DURATION = 0.8;
export const RISER_FROM = 300;
export const RISER_TO = 6000;
export const RISER_LEVEL = 0.15;
export const RISER_Q = 4;
export const DUCK_AMOUNT = 0.4;
export const DUCK_TIME = 0.15;

// --- эффекты ---
export const PLUCK_DURATION = 0.25;
export const PLUCK_LEVEL = 0.3;
export const PLUCK_SINE_LEVEL = 0.6;
export const TICK_DURATION = 0.015;
export const TICK_LEVEL = 0.08;
export const TICK_HIGHPASS = 5000;
export const SAFE_TICK_FREQ = 1200;
export const SAFE_TICK_DURATION = 0.03;
export const SAFE_TICK_LEVEL = 0.04;
export const WHOOSH_FROM = 400;
export const WHOOSH_TO = 2400;
export const WHOOSH_Q = 3;
export const WHOOSH_LEVEL = 0.25;
export const WHOOSH_SINE_FROM = 220;
export const WHOOSH_SINE_TO = 660;
export const WHOOSH_SINE_LEVEL = 0.08;
export const LAND_FREQ = 80;
export const LAND_DURATION = 0.1;
export const LAND_LEVEL = 0.5;
export const TRILL_STEP = 0.06;
export const TRILL_NOTE_DURATION = 0.12;
export const TRILL_LEVEL = 0.2;
/** Трель flip-through: ступени над нотой combo */
export const TRILL_DEGREES = [0, 2, 4] as const;
export const HIT_FROM = 300;
export const HIT_TO = 40;
export const HIT_DURATION = 0.5;
export const HIT_LEVEL = 0.35;
export const HIT_NOISE_DURATION = 0.2;
export const HIT_NOISE_LEVEL = 0.4;
export const BREAK_FROM = 660;
export const BREAK_TO = 220;
export const BREAK_DURATION = 0.2;
export const BREAK_LEVEL = 0.15;
export const WIND_BASE = 0.02;
export const WIND_SPEED = 0.05;
export const WIND_FREQ = 900;
export const WIND_Q = 0.7;
export const WIND_PAN = 0.6;
