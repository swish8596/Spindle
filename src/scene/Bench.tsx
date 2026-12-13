// Режим ?bench: зонд в кадре собирает FrameStats и renderer.info, панель вне Canvas показывает итог.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import {
  BENCH_DURATION,
  BENCH_FRAME_CAPACITY,
  BENCH_REFRESH,
  BENCH_WARMUP,
  benchCounters,
  heapMb,
} from '../platform/bench';
import { FrameStats } from '../platform/perf';
import type { QualityLevel } from '../platform/quality';

/** Seed забега в ?bench: одинаковая трасса в каждом замере */
export const BENCH_SEED = 20261213;

export interface BenchEls {
  text: HTMLPreElement | null;
  copy: HTMLButtonElement | null;
}

const fmt = (n: number | null, digits = 1) => (n === null ? '—' : n.toFixed(digits));

export function BenchPanel({ els }: { els: MutableRefObject<BenchEls> }) {
  useEffect(() => {
    const button = els.current.copy;
    if (!button) return;
    const onClick = async () => {
      try {
        await navigator.clipboard.writeText(els.current.text?.textContent ?? '');
        button.textContent = 'скопировано';
      } catch {
        button.textContent = 'буфер недоступен';
      }
    };
    button.addEventListener('click', onClick);
    return () => button.removeEventListener('click', onClick);
  }, [els]);

  return (
    <div
      style={{
        position: 'absolute',
        top: 8,
        left: 8,
        padding: 8,
        background: 'rgba(0, 0, 0, 0.7)',
        color: '#fff',
        font: '12px ui-monospace, monospace',
      }}
    >
      <pre ref={(el) => void (els.current.text = el)} style={{ margin: 0 }} />
      <button ref={(el) => void (els.current.copy = el)} type="button" hidden>
        копировать
      </button>
    </div>
  );
}

export function BenchProbe({
  els,
  level,
}: {
  els: MutableRefObject<BenchEls>;
  level: QualityLevel;
}) {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const stats = useMemo(() => new FrameStats(BENCH_FRAME_CAPACITY), []);
  const st = useRef({
    time: 0,
    refresh: 0,
    maxCalls: 0,
    maxTriangles: 0,
    geometries: 0,
    textures: 0,
    heap: null as number | null,
    commits: 0,
    listeners: 0,
    started: false,
    done: false,
  });

  useEffect(() => {
    // composer зовёт render на каждый проход, и авто-сброс оставил бы только последний
    gl.info.autoReset = false;
    return () => void (gl.info.autoReset = true);
  }, [gl]);

  useFrame((_, delta) => {
    const s = st.current;
    const calls = gl.info.render.calls;
    const triangles = gl.info.render.triangles;
    gl.info.reset();
    if (s.done) return;
    s.time += delta;
    const text = els.current.text;

    if (!s.started) {
      if (s.time < BENCH_WARMUP) {
        if (text) text.textContent = `bench ${level}: разогрев`;
        return;
      }
      s.started = true;
      s.time = 0;
      s.geometries = gl.info.memory.geometries;
      s.textures = gl.info.memory.textures;
      s.heap = heapMb();
      s.commits = benchCounters.commits;
      s.listeners = benchCounters.listeners;
      return;
    }

    stats.push(delta * 1000);
    s.maxCalls = Math.max(s.maxCalls, calls);
    s.maxTriangles = Math.max(s.maxTriangles, triangles);
    s.refresh += delta;

    if (s.time < BENCH_DURATION) {
      if (text && s.refresh >= BENCH_REFRESH) {
        s.refresh = 0;
        text.textContent = `bench ${level}: ${Math.floor(s.time)} / ${BENCH_DURATION} с`;
      }
      return;
    }

    s.done = true;
    if (!text) return;
    const mem = gl.info.memory;
    text.textContent =
      `SPINDLE bench · ${level} · ${size.width}×${size.height} @ dpr ${gl.getPixelRatio()}\n` +
      `кадров     ${stats.frames} за ${BENCH_DURATION} с\n` +
      `FPS p50    ${fmt(stats.p50())}\n` +
      `FPS p5     ${fmt(stats.p5Fps())}\n` +
      `FPS avg    ${fmt(stats.avgFps())}\n` +
      `просадки   ${fmt(stats.droppedRatio() * 100)}% (> 25 мс)\n` +
      `calls max  ${s.maxCalls}\n` +
      `tris max   ${s.maxTriangles}\n` +
      `geometries ${s.geometries} → ${mem.geometries}\n` +
      `textures   ${s.textures} → ${mem.textures}\n` +
      `heap МБ    ${fmt(s.heap)} → ${fmt(heapMb())}\n` +
      // в production-сборке React Profiler молчит
      `commits    ${import.meta.env.DEV ? benchCounters.commits - s.commits : '— (prod)'}\n` +
      `listeners  ${benchCounters.listeners - s.listeners} (прирост)\n` +
      `UA         ${navigator.userAgent}`;
    if (els.current.copy) els.current.copy.hidden = false;
  });

  return null;
}
