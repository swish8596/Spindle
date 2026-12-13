// Автокачество: каждые AUTO_QUALITY_WINDOW секунд забега оценивает кадры и при просадке понижает уровень.
// Пауза, ожидание старта и первые AUTO_QUALITY_GRACE секунд после них в оценку не идут.
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { isSimActive } from '../game/pause';
import { useGame } from '../game/store';
import { FrameStats } from '../platform/perf';
import {
  AUTO_QUALITY_GRACE,
  AUTO_QUALITY_WINDOW,
  nextQuality,
  type FrameSample,
  type QualityLevel,
} from '../platform/quality';
import type { RunRef } from './GameCanvas';

/** Ёмкость окна: 3 с при частоте до 170 Гц */
const CAPACITY = 512;

export function AutoQuality({
  run,
  level,
  onDrop,
}: {
  run: RunRef;
  level: QualityLevel;
  onDrop: (level: QualityLevel) => void;
}) {
  const stats = useMemo(() => new FrameStats(CAPACITY), []);
  const st = useRef({ window: 0 });
  const sample = useRef<FrameSample>({
    p5Fps: 0,
    droppedRatio: 0,
    sinceActive: 0,
    sinceDrop: Infinity,
  });

  useFrame((_, delta) => {
    const s = sample.current;
    s.sinceDrop += delta;
    if (run.current.status !== 'running' || !isSimActive(useGame.getState().pause)) {
      s.sinceActive = 0;
      st.current.window = 0;
      stats.reset();
      return;
    }
    s.sinceActive += delta;
    if (s.sinceActive < AUTO_QUALITY_GRACE) return;
    stats.push(delta * 1000);
    st.current.window += delta;
    if (st.current.window < AUTO_QUALITY_WINDOW) return;
    s.p5Fps = stats.p5Fps();
    s.droppedRatio = stats.droppedRatio();
    st.current.window = 0;
    stats.reset();
    const next = nextQuality(level, s);
    if (next === level) return;
    s.sinceDrop = 0;
    onDrop(next);
  });

  return null;
}
