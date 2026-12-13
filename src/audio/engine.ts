// Движок Web Audio: ленивый AudioContext после жеста, шины, учёт голосов, mute и громкость.
// Ни одна ошибка звука не выходит наружу: без AudioContext движок — заглушка, остальное в try/catch.
import { clamp } from '../game/math';
import type { Feedback } from '../game/scoring';
import { createStorage, type AudioPrefs } from '../platform/storage';
import {
  COMPRESSOR_RATIO,
  COMPRESSOR_THRESHOLD,
  DEFAULT_VOLUME,
  FADE,
  MAX_VOICES,
  NOISE_BUFFER_SECONDS,
  SILENCE,
  SUSPEND_DELAY_MS,
  VOICE_RESERVE,
} from './constants';
import { createMusic } from './music';
import { createSfx } from './sfx';
import { comboNote } from './theory';

/** low — украшения, которые пропускаются первыми, когда голосов много */
export type Priority = 'high' | 'low';

/** Можно ли начать ещё один голос: low не трогает последние VOICE_RESERVE голосов */
export function voiceAllowed(active: number, priority: Priority): boolean {
  return active < (priority === 'high' ? MAX_VOICES : MAX_VOICES - VOICE_RESERVE);
}

export interface VoiceOptions {
  priority: Priority;
  bus: AudioNode;
  /** Время старта по ctx.currentTime */
  t: number;
  duration: number;
  peak: number;
  /** true — держать peak до конца, иначе экспоненциальное затухание */
  flat?: boolean;
}

/** Общее для музыки и эффектов */
export interface AudioCore {
  ctx: AudioContext;
  musicBus: GainNode;
  sfxBus: GainNode;
  /** Белый шум на NOISE_BUFFER_SECONDS, создаётся один раз */
  noise: AudioBuffer;
  /**
   * Голос с огибающей: fade-in, затухание или удержание, fade-out. build подключает свои ноды к out
   * и возвращает их все; источники запускает и останавливает сам голос, по окончании всё отключается.
   * false — голос не зазвучал (лимит или контекст на паузе).
   */
  voice(o: VoiceOptions, build: (out: GainNode) => AudioNode[]): boolean;
  /** Учитывает постоянный голос (дрон, ветер) */
  hold(): void;
}

export interface AudioEngine {
  /** Слушатели жеста, видимости вкладки и клавиши M; возвращает отписку */
  bind(): () => void;
  /** Создаёт и разблокирует контекст; вызывать только из обработчика жеста */
  unlock(): void;
  /** Начало забега: музыка и ветер */
  start(seed: number): void;
  feedback(f: Feedback, combo: number): void;
  flip(): void;
  land(): void;
  /** Каждый кадр: только setTargetAtTime, без новых нод */
  update(speedRatio: number, angularVelocity: number): void;
  /** 0..1 с момента последней доли; 1 — музыки нет */
  getBeatPhase(): number;
  toggleMute(): void;
  setVolume(volume: number): void;
  /** Пауза игры: громкость в 0 и suspend, как при mute */
  setPaused(paused: boolean): void;
  /** Забег прерван без смерти (выход в меню): музыка затихает, как после смерти */
  stop(): void;
  debug(): { state: string; voices: number; muted: boolean };
}

type ContextCtor = new () => AudioContext;

function detectContext(): ContextCtor | null {
  try {
    const g = globalThis as { AudioContext?: ContextCtor; webkitAudioContext?: ContextCtor };
    return g.AudioContext ?? g.webkitAudioContext ?? null;
  } catch {
    return null;
  }
}

const noop = () => {};

/** Заглушка с теми же методами: браузер без Web Audio, тесты */
export function createStubEngine(): AudioEngine {
  return {
    bind: () => noop,
    unlock: noop,
    start: noop,
    feedback: noop,
    flip: noop,
    land: noop,
    update: noop,
    getBeatPhase: () => 1,
    toggleMute: noop,
    setVolume: noop,
    setPaused: noop,
    stop: noop,
    debug: () => ({ state: 'unavailable', voices: 0, muted: false }),
  };
}

const isSource = (n: AudioNode): n is AudioScheduledSourceNode => 'stop' in n;
const isBufferSource = (n: AudioNode): n is AudioBufferSourceNode => 'buffer' in n && 'loop' in n;

/** Выполняет fn, глуша любую ошибку звука */
function guard<A extends unknown[], R>(fn: (...a: A) => R, fallback: R): (...a: A) => R {
  return (...a) => {
    try {
      return fn(...a);
    } catch {
      return fallback;
    }
  };
}

export function createAudioEngine(
  Ctx: ContextCtor | null = detectContext(),
  storage = createStorage(),
): AudioEngine {
  if (!Ctx) return createStubEngine();
  const Context = Ctx;
  const prefs: AudioPrefs = storage.loadAudio() ?? { volume: DEFAULT_VOLUME, muted: false };
  let failed = false;
  let paused = false;
  let active = 0;
  let suspendTimer: ReturnType<typeof setTimeout> | undefined;
  let graph: {
    core: AudioCore;
    master: GainNode;
    music: ReturnType<typeof createMusic>;
    sfx: ReturnType<typeof createSfx>;
  } | null = null;

  const hidden = () => typeof document !== 'undefined' && document.hidden;
  const shouldPlay = () => !prefs.muted && !paused && !hidden();

  function build(): void {
    const ctx = new Context();
    const master = ctx.createGain();
    master.gain.value = 0;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = COMPRESSOR_THRESHOLD;
    compressor.ratio.value = COMPRESSOR_RATIO;
    master.connect(compressor).connect(ctx.destination);
    const musicBus = ctx.createGain();
    const sfxBus = ctx.createGain();
    musicBus.connect(master);
    sfxBus.connect(master);

    const noise = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * NOISE_BUFFER_SECONDS),
      ctx.sampleRate,
    );
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // iOS разблокирует звук только после воспроизведения внутри жеста
    const silent = ctx.createBufferSource();
    silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    silent.connect(ctx.destination);
    silent.onended = () => silent.disconnect();
    silent.start(0);

    const core: AudioCore = {
      ctx,
      musicBus,
      sfxBus,
      noise,
      voice(o, buildVoice) {
        if (ctx.state !== 'running' || !voiceAllowed(active, o.priority)) return false;
        const { t, duration, peak } = o;
        const end = t + duration + FADE;
        const out = ctx.createGain();
        const g = out.gain;
        g.setValueAtTime(0, t);
        g.linearRampToValueAtTime(peak, t + FADE);
        if (o.flat) g.setValueAtTime(peak, t + duration);
        else g.exponentialRampToValueAtTime(SILENCE, t + duration);
        g.linearRampToValueAtTime(0, end);
        out.connect(o.bus);
        const nodes = buildVoice(out);
        let pending = 0;
        for (const n of nodes) {
          if (!isSource(n)) continue;
          pending++;
          // шум с разного места буфера, чтобы удары не звучали одинаково
          if (isBufferSource(n)) n.start(t, Math.random() * (NOISE_BUFFER_SECONDS / 2));
          else n.start(t);
          n.stop(end);
          n.onended = () => {
            if (--pending > 0) return;
            for (const m of nodes) m.disconnect();
            out.disconnect();
            active--;
          };
        }
        active++;
        return true;
      },
      hold() {
        active++;
      },
    };
    graph = { core, master, music: createMusic(core), sfx: createSfx(core) };
  }

  /** Mute, пауза или скрытая вкладка: громкость в 0, затем suspend; иначе resume и громкость обратно */
  function apply(): void {
    if (!graph) return;
    const { core, master } = graph;
    const ctx = core.ctx;
    clearTimeout(suspendTimer);
    if (shouldPlay()) {
      void Promise.resolve(ctx.resume()).catch(noop);
      master.gain.setTargetAtTime(prefs.volume, ctx.currentTime, FADE);
    } else {
      master.gain.setTargetAtTime(0, ctx.currentTime, FADE);
      suspendTimer = setTimeout(
        () => void Promise.resolve(ctx.suspend()).catch(noop),
        SUSPEND_DELAY_MS,
      );
    }
  }

  const unlock = guard(() => {
    if (failed) return;
    if (!graph) {
      try {
        build();
      } catch {
        failed = true;
        graph = null;
        return;
      }
      apply();
    } else if (graph.core.ctx.state !== 'running' && shouldPlay()) {
      apply();
    }
  }, undefined);

  const toggleMute = guard(() => {
    prefs.muted = !prefs.muted;
    storage.saveAudio(prefs);
    apply();
  }, undefined);

  return {
    bind() {
      if (typeof window === 'undefined') return noop;
      const onPointer = () => unlock();
      const onKey = (e: KeyboardEvent) => {
        unlock();
        if (e.code === 'KeyM' && !e.repeat) toggleMute();
      };
      const onVisibility = guard(apply, undefined);
      // capture: жест засчитывается, даже если кнопка остановила всплытие
      window.addEventListener('pointerdown', onPointer, true);
      window.addEventListener('keydown', onKey, true);
      document.addEventListener('visibilitychange', onVisibility);
      return () => {
        window.removeEventListener('pointerdown', onPointer, true);
        window.removeEventListener('keydown', onKey, true);
        document.removeEventListener('visibilitychange', onVisibility);
      };
    },
    unlock,
    start: guard((seed: number) => {
      graph?.music.start(seed);
      graph?.sfx.start();
    }, undefined),
    feedback: guard((f: Feedback, combo: number) => {
      if (!graph) return;
      const { music, sfx } = graph;
      if (typeof f === 'string') sfx.pass(f, comboNote(combo, music.root()), music.root());
      else if (f.kind === 'hit') {
        music.duck();
        music.die();
        sfx.hit();
      } else music.zone(f.index);
    }, undefined),
    flip: guard(() => graph?.sfx.flip(), undefined),
    land: guard(() => graph?.sfx.land(), undefined),
    update: guard((speedRatio: number, angularVelocity: number) => {
      graph?.music.update(speedRatio);
      graph?.sfx.update(speedRatio, angularVelocity);
    }, undefined),
    getBeatPhase: guard(() => graph?.music.beatPhase() ?? 1, 1),
    toggleMute,
    setVolume: guard((volume: number) => {
      prefs.volume = clamp(volume, 0, 1);
      storage.saveAudio(prefs);
      apply();
    }, undefined),
    setPaused: guard((p: boolean) => {
      paused = p;
      apply();
    }, undefined),
    stop: guard(() => graph?.music.die(), undefined),
    debug: () => ({
      state: failed ? 'failed' : (graph?.core.ctx.state ?? 'locked'),
      voices: active,
      muted: prefs.muted,
    }),
  };
}
