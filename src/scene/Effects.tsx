// Постобработка: свечение, виньетка и хроматическая аберрация, растущая со скоростью.
// Все эффекты сливаются в один EffectPass, на low постобработки нет вовсе.
import { useFrame } from '@react-three/fiber';
import { Bloom, ChromaticAberration, EffectComposer, Vignette } from '@react-three/postprocessing';
import type { ChromaticAberrationEffect } from 'postprocessing';
import { useEffect, useMemo, useRef } from 'react';
import {
  BLOOM_INTENSITY,
  BLOOM_LEVELS,
  BLOOM_RADIUS,
  BLOOM_THRESHOLD,
  CHROMA_HIT_OFFSET,
  CHROMA_HIT_TIME,
  CHROMA_SPEED_OFFSET,
  VIGNETTE_DARKNESS,
  VIGNETTE_OFFSET,
} from '../game/constants';
import { speedRatio } from '../game/world';
import { feedbackBus } from '../platform/bus';
import { prefersReducedMotion } from '../platform/device';
import type { QualitySettings } from '../platform/quality';
import type { WorldRef } from './GameCanvas';

export function Effects({ world, settings }: { world: WorldRef; settings: QualitySettings }) {
  const chromaOn = useMemo(() => settings.chroma && !prefersReducedMotion(), [settings]);
  const chroma = useRef<ChromaticAberrationEffect | null>(null);
  // оставшееся время всплеска аберрации после удара (с)
  const hit = useRef(0);

  useEffect(() => {
    if (!chromaOn) return;
    return feedbackBus.on((f) => {
      if (typeof f === 'object' && f.kind === 'hit') hit.current = CHROMA_HIT_TIME;
    });
  }, [chromaOn]);

  useFrame((_, delta) => {
    const e = chroma.current;
    if (!e) return;
    hit.current = Math.max(0, hit.current - delta);
    const o = Math.max(
      CHROMA_SPEED_OFFSET * speedRatio(world.current.speed),
      (CHROMA_HIT_OFFSET * hit.current) / CHROMA_HIT_TIME,
    );
    // offset — Vector2 внутри uniform эффекта, меняем на месте
    e.offset.set(o, o);
  });

  if (!settings.bloom && !settings.vignette && !chromaOn) return null;

  // пустой фрагмент вместо false: EffectComposer принимает только JSX-элементы
  return (
    <EffectComposer multisampling={0}>
      {settings.bloom ? (
        <Bloom
          intensity={BLOOM_INTENSITY}
          luminanceThreshold={BLOOM_THRESHOLD}
          mipmapBlur
          radius={BLOOM_RADIUS}
          levels={BLOOM_LEVELS}
        />
      ) : (
        <></>
      )}
      {settings.vignette ? (
        <Vignette offset={VIGNETTE_OFFSET} darkness={VIGNETTE_DARKNESS} />
      ) : (
        <></>
      )}
      {chromaOn ? (
        <ChromaticAberration
          // в типах библиотеки ref указан как класс, а приходит экземпляр эффекта
          ref={(e) => void (chroma.current = e as unknown as ChromaticAberrationEffect | null)}
          radialModulation={false}
          modulationOffset={0}
        />
      ) : (
        <></>
      )}
    </EffectComposer>
  );
}
