// Процедурная музыка: дрон корня зоны через lowpass и пульс восьмыми — кик, хэт, арпеджио пентатоники.
import { MAX_TIER } from '../game/constants';
import { clamp } from '../game/math';
import { createRng } from '../game/rng';
import {
  ARP_DEGREES,
  ARP_DENSITY_BASE,
  ARP_DENSITY_SPEED,
  ARP_DENSITY_TIER,
  ARP_DURATION,
  ARP_LEVEL,
  ARP_OCTAVE,
  CUTOFF_MIN,
  DEATH_CLOSE_TIME,
  DEATH_CUTOFF,
  DRONE_DETUNE_CENTS,
  DRONE_FADE_IN,
  DRONE_FILTER_Q,
  DRONE_SAW_LEVEL,
  DRONE_SUB_LEVEL,
  DUCK_AMOUNT,
  DUCK_TIME,
  FADE,
  HAT_DURATION,
  HAT_HIGHPASS,
  HAT_LEVEL,
  KICK_DURATION,
  KICK_END_FREQ,
  KICK_LEVEL,
  KICK_PITCH_TIME,
  KICK_START_FREQ,
  MUSIC_LEVEL,
  RISER_DURATION,
  RISER_FROM,
  RISER_LEVEL,
  RISER_Q,
  RISER_TO,
  ROOT_GLIDE_TIME,
  SCHEDULER_INTERVAL_MS,
  SMOOTH_TIME,
  STEPS_PER_BEAT,
  ZONE_ROOTS,
} from './constants';
import type { AudioCore } from './engine';
import { cutoffForSpeed, noteFrequency, scaleNote, scheduleBeats, tempoFromSpeed } from './theory';

/** setTargetAtTime доходит до ~98% цели за 4 постоянные времени */
const TO_TIME_CONSTANT = 4;
/** Сколько последних долей помнить для фазы: доли планируются чуть вперёд */
const BEAT_HISTORY = 4;

export function createMusic(core: AudioCore) {
  const { ctx, musicBus } = core;
  musicBus.gain.value = MUSIC_LEVEL;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = DRONE_FILTER_Q;
  filter.frequency.value = CUTOFF_MIN;
  filter.connect(musicBus);

  let drone: { saws: OscillatorNode[]; sub: OscillatorNode } | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  let rng = createRng(0);
  let root: number = ZONE_ROOTS[0];
  let tier = 0;
  let speedRatio = 0;
  let dead = true;
  let nextStep = 0;
  let step = 0;
  const beats = new Float64Array(BEAT_HISTORY).fill(-Infinity);

  function setRoot(midi: number, now: number): void {
    if (!drone) return;
    const tc = ROOT_GLIDE_TIME / TO_TIME_CONSTANT;
    for (const s of drone.saws) s.frequency.setTargetAtTime(noteFrequency(midi - 12), now, tc);
    drone.sub.frequency.setTargetAtTime(noteFrequency(midi - 24), now, tc);
  }

  function createDrone(now: number): void {
    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.setTargetAtTime(1, now, DRONE_FADE_IN / TO_TIME_CONSTANT);
    out.connect(filter);
    const sawGain = ctx.createGain();
    sawGain.gain.value = DRONE_SAW_LEVEL;
    sawGain.connect(out);
    const subGain = ctx.createGain();
    subGain.gain.value = DRONE_SUB_LEVEL;
    subGain.connect(out);
    const saws = [DRONE_DETUNE_CENTS, -DRONE_DETUNE_CENTS].map((cents) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = noteFrequency(root - 12);
      o.detune.value = cents;
      o.connect(sawGain);
      o.start(now);
      return o;
    });
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = noteFrequency(root - 24);
    sub.connect(subGain);
    sub.start(now);
    drone = { saws, sub };
    core.hold();
  }

  function kick(t: number): void {
    core.voice(
      { priority: 'high', bus: musicBus, t, duration: KICK_DURATION, peak: KICK_LEVEL },
      (out) => {
        const o = ctx.createOscillator();
        o.frequency.setValueAtTime(KICK_START_FREQ, t);
        o.frequency.exponentialRampToValueAtTime(KICK_END_FREQ, t + KICK_PITCH_TIME);
        o.connect(out);
        return [o];
      },
    );
  }

  function hat(t: number): void {
    core.voice(
      { priority: 'high', bus: musicBus, t, duration: HAT_DURATION, peak: HAT_LEVEL },
      (out) => {
        const src = ctx.createBufferSource();
        src.buffer = core.noise;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = HAT_HIGHPASS;
        src.connect(hp).connect(out);
        return [src, hp];
      },
    );
  }

  function arp(t: number, midi: number): void {
    core.voice(
      { priority: 'high', bus: musicBus, t, duration: ARP_DURATION, peak: ARP_LEVEL },
      (out) => {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = noteFrequency(midi);
        o.connect(out);
        return [o];
      },
    );
  }

  function riser(t: number): void {
    core.voice(
      {
        priority: 'high',
        bus: musicBus,
        t,
        duration: RISER_DURATION,
        peak: RISER_LEVEL,
        flat: true,
      },
      (out) => {
        const src = ctx.createBufferSource();
        src.buffer = core.noise;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = RISER_Q;
        bp.frequency.setValueAtTime(RISER_FROM, t);
        bp.frequency.exponentialRampToValueAtTime(RISER_TO, t + RISER_DURATION);
        // нарастание громкости к концу свиста
        const swell = ctx.createGain();
        swell.gain.setValueAtTime(0, t);
        swell.gain.linearRampToValueAtTime(1, t + RISER_DURATION);
        src.connect(bp).connect(swell).connect(out);
        return [src, bp, swell];
      },
    );
  }

  /** Планировщик восьмых: чётные — кик и доля для фазы, нечётные — хэт; арпеджио на любой */
  function tick(): void {
    try {
      if (dead || ctx.state !== 'running') return;
      const bpm = tempoFromSpeed(speedRatio) * STEPS_PER_BEAT;
      const r = scheduleBeats(ctx.currentTime, nextStep, bpm);
      nextStep = r.nextBeatTime;
      const density = clamp(
        ARP_DENSITY_BASE + ARP_DENSITY_SPEED * speedRatio + ARP_DENSITY_TIER * tier,
        0,
        1,
      );
      for (const t of r.beatTimes) {
        if (step % STEPS_PER_BEAT === 0) {
          kick(t);
          beats[(step / STEPS_PER_BEAT) % BEAT_HISTORY] = t;
        } else hat(t);
        if (rng() < density) arp(t, scaleNote(Math.floor(rng() * ARP_DEGREES), root + ARP_OCTAVE));
        step++;
      }
    } catch {
      // пропущенная доля лучше сломанной игры
    }
  }

  return {
    start(seed: number): void {
      const now = ctx.currentTime;
      rng = createRng(seed);
      tier = 0;
      dead = false;
      nextStep = now;
      step = 0;
      beats.fill(-Infinity);
      root = ZONE_ROOTS[0];
      if (drone) setRoot(root, now);
      else createDrone(now);
      filter.frequency.setTargetAtTime(cutoffForSpeed(speedRatio), now, SMOOTH_TIME);
      timer ??= setInterval(tick, SCHEDULER_INTERVAL_MS);
    },
    die(): void {
      dead = true;
      filter.frequency.setTargetAtTime(
        DEATH_CUTOFF,
        ctx.currentTime,
        DEATH_CLOSE_TIME / TO_TIME_CONSTANT,
      );
    },
    zone(index: number): void {
      const now = ctx.currentTime;
      tier = Math.min(index, MAX_TIER);
      root = ZONE_ROOTS[index % ZONE_ROOTS.length]!;
      setRoot(root, now);
      if (!dead) riser(now);
    },
    /** Приглушение музыки при ударе */
    duck(): void {
      const now = ctx.currentTime;
      musicBus.gain.setTargetAtTime(MUSIC_LEVEL * (1 - DUCK_AMOUNT), now, FADE);
      musicBus.gain.setTargetAtTime(MUSIC_LEVEL, now + DUCK_TIME, SMOOTH_TIME);
    },
    update(ratio: number): void {
      speedRatio = ratio;
      if (!dead)
        filter.frequency.setTargetAtTime(cutoffForSpeed(ratio), ctx.currentTime, SMOOTH_TIME);
    },
    beatPhase(): number {
      if (dead) return 1;
      const now = ctx.currentTime;
      let last = -Infinity;
      for (const t of beats) if (t <= now && t > last) last = t;
      return clamp((now - last) / (60 / tempoFromSpeed(speedRatio)), 0, 1);
    },
    root: (): number => root,
  };
}
