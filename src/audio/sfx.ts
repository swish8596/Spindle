// Синтезированные эффекты на события забега и ветер, панорама которого слышит направление вращения.
import { FLIP_DURATION, MAX_ANGULAR_SPEED } from '../game/constants';
import { clamp } from '../game/math';
import type { PassFeedback } from '../game/scoring';
import {
  BREAK_DURATION,
  BREAK_FROM,
  BREAK_LEVEL,
  BREAK_TO,
  HIT_DURATION,
  HIT_FROM,
  HIT_LEVEL,
  HIT_NOISE_DURATION,
  HIT_NOISE_LEVEL,
  HIT_TO,
  LAND_DURATION,
  LAND_FREQ,
  LAND_LEVEL,
  PLUCK_DURATION,
  PLUCK_LEVEL,
  PLUCK_SINE_LEVEL,
  SAFE_TICK_DURATION,
  SAFE_TICK_FREQ,
  SAFE_TICK_LEVEL,
  SMOOTH_TIME,
  TICK_DURATION,
  TICK_HIGHPASS,
  TICK_LEVEL,
  TRILL_DEGREES,
  TRILL_LEVEL,
  TRILL_NOTE_DURATION,
  TRILL_STEP,
  WHOOSH_FROM,
  WHOOSH_LEVEL,
  WHOOSH_Q,
  WHOOSH_SINE_FROM,
  WHOOSH_SINE_LEVEL,
  WHOOSH_SINE_TO,
  WHOOSH_TO,
  WIND_BASE,
  WIND_FREQ,
  WIND_PAN,
  WIND_Q,
  WIND_SPEED,
} from './constants';
import type { AudioCore, Priority } from './engine';
import { noteFrequency, scaleNote } from './theory';

/** Трель flip-through звучит на две октавы выше корня */
const TRILL_OCTAVES = 24;

export function createSfx(core: AudioCore) {
  const { ctx, sfxBus: bus } = core;
  let wind: { gain: GainNode; pan: StereoPannerNode | null } | null = null;

  /** Тон с глиссандо from → to за duration (to = from — без глиссандо) */
  function tone(
    priority: Priority,
    type: OscillatorType,
    t: number,
    duration: number,
    peak: number,
    from: number,
    to = from,
  ): void {
    core.voice({ priority, bus, t, duration, peak }, (out) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(from, t);
      if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + duration);
      o.connect(out);
      return [o];
    });
  }

  function noise(
    priority: Priority,
    t: number,
    duration: number,
    peak: number,
    highpass = 0,
  ): void {
    core.voice({ priority, bus, t, duration, peak }, (out) => {
      const src = ctx.createBufferSource();
      src.buffer = core.noise;
      if (!highpass) {
        src.connect(out);
        return [src];
      }
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = highpass;
      src.connect(hp).connect(out);
      return [src, hp];
    });
  }

  function pluck(t: number, midi: number): void {
    const f = noteFrequency(midi);
    core.voice({ priority: 'high', bus, t, duration: PLUCK_DURATION, peak: PLUCK_LEVEL }, (out) => {
      const tri = ctx.createOscillator();
      tri.type = 'triangle';
      tri.frequency.value = f;
      tri.connect(out);
      const sine = ctx.createOscillator();
      sine.frequency.value = f;
      const sineGain = ctx.createGain();
      sineGain.gain.value = PLUCK_SINE_LEVEL;
      sine.connect(sineGain).connect(out);
      return [tri, sine, sineGain];
    });
  }

  return {
    /** Ветер: зацикленный шум, создаётся один раз на первом забеге */
    start(): void {
      if (wind) return;
      const src = ctx.createBufferSource();
      src.buffer = core.noise;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = WIND_FREQ;
      bp.Q.value = WIND_Q;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(WIND_BASE, ctx.currentTime, SMOOTH_TIME);
      src.connect(bp).connect(gain);
      // StereoPannerNode нет в старом Safari: там ветер просто без панорамы
      const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
      if (pan) gain.connect(pan).connect(bus);
      else gain.connect(bus);
      src.start();
      wind = { gain, pan };
      core.hold();
    },
    /** note — нота combo для near-miss, root — корень зоны */
    pass(f: PassFeedback, note: number, root: number): void {
      const t = ctx.currentTime;
      if (f === 'near-miss') {
        pluck(t, note);
        noise('low', t, TICK_DURATION, TICK_LEVEL, TICK_HIGHPASS);
      } else if (f === 'safe-pass') {
        tone('low', 'sine', t, SAFE_TICK_DURATION, SAFE_TICK_LEVEL, SAFE_TICK_FREQ);
      } else if (f === 'flip-through') {
        TRILL_DEGREES.forEach((d, i) => {
          const freq = noteFrequency(scaleNote(d, root + TRILL_OCTAVES));
          tone('high', 'triangle', t + i * TRILL_STEP, TRILL_NOTE_DURATION, TRILL_LEVEL, freq);
        });
      } else {
        tone('high', 'triangle', t, BREAK_DURATION, BREAK_LEVEL, BREAK_FROM, BREAK_TO);
      }
    },
    flip(): void {
      const t = ctx.currentTime;
      core.voice(
        { priority: 'high', bus, t, duration: FLIP_DURATION, peak: WHOOSH_LEVEL, flat: true },
        (out) => {
          const src = ctx.createBufferSource();
          src.buffer = core.noise;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.value = WHOOSH_Q;
          bp.frequency.setValueAtTime(WHOOSH_FROM, t);
          bp.frequency.exponentialRampToValueAtTime(WHOOSH_TO, t + FLIP_DURATION);
          src.connect(bp).connect(out);
          const sine = ctx.createOscillator();
          sine.frequency.setValueAtTime(WHOOSH_SINE_FROM, t);
          sine.frequency.exponentialRampToValueAtTime(WHOOSH_SINE_TO, t + FLIP_DURATION);
          const sineGain = ctx.createGain();
          sineGain.gain.value = WHOOSH_SINE_LEVEL / WHOOSH_LEVEL;
          sine.connect(sineGain).connect(out);
          return [src, bp, sine, sineGain];
        },
      );
    },
    land(): void {
      tone('low', 'sine', ctx.currentTime, LAND_DURATION, LAND_LEVEL, LAND_FREQ);
    },
    hit(): void {
      const t = ctx.currentTime;
      tone('high', 'sawtooth', t, HIT_DURATION, HIT_LEVEL, HIT_FROM, HIT_TO);
      noise('high', t, HIT_NOISE_DURATION, HIT_NOISE_LEVEL);
    },
    update(speedRatio: number, angularVelocity: number): void {
      if (!wind) return;
      const now = ctx.currentTime;
      wind.gain.gain.setTargetAtTime(WIND_BASE + WIND_SPEED * speedRatio, now, SMOOTH_TIME);
      wind.pan?.pan.setTargetAtTime(
        clamp(angularVelocity / MAX_ANGULAR_SPEED, -1, 1) * WIND_PAN,
        now,
        SMOOTH_TIME,
      );
    },
  };
}
