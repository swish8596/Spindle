// Режим ?debug: FPS, draw calls, скорость, угол игрока и ползунок скорости.
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, type MutableRefObject } from 'react';
import { SPEED_MAX, SPEED_START } from '../game/constants';
import type { WorldRef } from './GameCanvas';

/** Как часто обновлять текст панели (с) */
const REFRESH_INTERVAL = 0.25;

/** DOM-элементы панели: панель живёт вне Canvas, зонд внутри пишет в них напрямую */
export interface DebugEls {
  text: HTMLPreElement | null;
  slider: HTMLInputElement | null;
}

export function DebugPanel({ els }: { els: MutableRefObject<DebugEls> }) {
  return (
    <div
      style={{
        position: 'absolute',
        top: 8,
        left: 8,
        padding: 8,
        background: 'rgba(0, 0, 0, 0.6)',
        color: '#fff',
        font: '12px monospace',
      }}
    >
      <pre ref={(el) => void (els.current.text = el)} style={{ margin: 0 }} />
      <label>
        скорость
        <input
          ref={(el) => void (els.current.slider = el)}
          type="range"
          min={SPEED_START}
          max={SPEED_MAX}
          step={0.5}
          defaultValue={SPEED_START}
        />
      </label>
    </div>
  );
}

export function DebugProbe({ world, els }: { world: WorldRef; els: MutableRefObject<DebugEls> }) {
  const acc = useRef({ frames: 0, time: 0 });

  useEffect(() => {
    const slider = els.current.slider;
    if (!slider) return;
    const onInput = () => {
      world.current = { ...world.current, speed: slider.valueAsNumber };
    };
    slider.addEventListener('input', onInput);
    return () => slider.removeEventListener('input', onInput);
  }, [world, els]);

  useFrame((state, delta) => {
    const a = acc.current;
    a.frames++;
    a.time += delta;
    const text = els.current.text;
    if (a.time < REFRESH_INTERVAL || !text) return;
    const w = world.current;
    // calls здесь — от прошлого кадра: рендер идёт после подписчиков useFrame
    text.textContent =
      `FPS   ${Math.round(a.frames / a.time)}\n` +
      `calls ${state.gl.info.render.calls}\n` +
      `speed ${w.speed.toFixed(1)}\n` +
      `angle ${w.player.angle.toFixed(2)}`;
    a.frames = 0;
    a.time = 0;
  });

  return null;
}
