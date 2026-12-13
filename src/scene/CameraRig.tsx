// Камера: смотрит вдоль трубы, расширяет обзор со скоростью, кренится при вращении,
// расширяет обзор в прыжке, проседает при приземлении и трясётся при ударе.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import {
  CAMERA_DAMPING,
  CAMERA_FOV,
  CAMERA_FLIP_FOV_BOOST,
  CAMERA_FOV_BOOST,
  CAMERA_HEIGHT,
  CAMERA_LAND_DIP,
  CAMERA_LAND_SPRING,
  CAMERA_LOOK_Y,
  CAMERA_LOOK_Z,
  CAMERA_ROLL_FACTOR,
  CAMERA_ROLL_MAX,
  CAMERA_SHAKE_AMPLITUDE,
  CAMERA_SHAKE_FREQ_X,
  CAMERA_SHAKE_FREQ_Y,
  CAMERA_SHAKE_SPEED_GAIN,
  CAMERA_SHAKE_TIME,
  HIT_STOP_TIME,
  CAMERA_Z,
  TUBE_RADIUS,
  ZONE_FOV_BOOST,
  ZONE_FOV_TIME,
} from '../game/constants';
import { fovForAspect } from '../game/camera';
import { flipProgress } from '../game/player';
import { speedRatio } from '../game/world';
import { feedbackBus } from '../platform/bus';
import { prefersReducedMotion } from '../platform/device';
import type { WorldRef } from './GameCanvas';

const LOOK_AT = new Vector3(0, CAMERA_LOOK_Y, CAMERA_LOOK_Z);

export function CameraRig({ world }: { world: WorldRef }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const reducedMotion = useMemo(prefersReducedMotion, []);
  const roll = useRef(0);
  const baseFov = useRef(CAMERA_FOV);
  const wasFlipping = useRef(false);
  // время с последнего приземления (с)
  const sinceLanding = useRef(Infinity);
  // оставшееся время тряски и стоп-кадра перед ней (с)
  const shake = useRef(0);
  const hitStop = useRef(0);
  // время с начала смены зоны (с)
  const sinceZone = useRef(Infinity);

  useEffect(() => {
    if (reducedMotion) return;
    return feedbackBus.on((f) => {
      if (typeof f !== 'object') return;
      if (f.kind === 'hit') {
        shake.current = CAMERA_SHAKE_TIME;
        hitStop.current = HIT_STOP_TIME;
      }
      if (f.kind === 'zone') sinceZone.current = 0;
    });
  }, [reducedMotion]);

  useFrame((state, delta) => {
    const w = world.current;
    // в портрете шире; размер и aspect камеры при повороте экрана обновляет сам react-three-fiber
    const base = fovForAspect(state.size.width / state.size.height);
    const fov = reducedMotion ? base : base + CAMERA_FOV_BOOST * speedRatio(w.speed);
    const targetRoll = reducedMotion
      ? 0
      : MathUtils.clamp(
          w.player.angularVelocity * CAMERA_ROLL_FACTOR,
          -CAMERA_ROLL_MAX,
          CAMERA_ROLL_MAX,
        );
    baseFov.current = MathUtils.damp(baseFov.current, fov, CAMERA_DAMPING, delta);
    roll.current = MathUtils.damp(roll.current, targetRoll, CAMERA_DAMPING, delta);

    const flipping = w.player.flip !== null;
    if (wasFlipping.current && !flipping) sinceLanding.current = 0;
    else sinceLanding.current += delta;
    wasFlipping.current = flipping;

    let flipFov = 0;
    let dip = 0;
    if (!reducedMotion) {
      // туда и обратно: пик в середине прыжка; идёт мимо damp, иначе сглаживание съест его
      const p = flipProgress(w.player);
      flipFov = CAMERA_FLIP_FOV_BOOST * MathUtils.smoothstep(1 - Math.abs(2 * p - 1), 0, 1);
      // критически затухающая пружина от толчка вниз: пик ровно CAMERA_LAND_DIP через 1/ω
      const wt = CAMERA_LAND_SPRING * sinceLanding.current;
      // до первого приземления wt = ∞, а ∞·e^(−∞) = NaN
      if (Number.isFinite(wt)) dip = CAMERA_LAND_DIP * wt * Math.exp(1 - wt);
    }
    // всплеск обзора при смене зоны: туда и обратно по полусинусу; при reduced motion подписки нет и всплеска тоже
    sinceZone.current += delta;
    const zoneFov =
      sinceZone.current < ZONE_FOV_TIME
        ? ZONE_FOV_BOOST * Math.sin((Math.PI * sinceZone.current) / ZONE_FOV_TIME)
        : 0;
    camera.fov = baseFov.current + flipFov + zoneFov;

    // линейно затухающая тряска после стоп-кадра; на скорости сильнее, потому что обзор шире
    const stopped = hitStop.current > 0;
    hitStop.current = Math.max(0, hitStop.current - delta);
    if (!stopped) shake.current = Math.max(0, shake.current - delta);
    const amp = stopped
      ? 0
      : ((CAMERA_SHAKE_AMPLITUDE * shake.current) / CAMERA_SHAKE_TIME) *
        (1 + CAMERA_SHAKE_SPEED_GAIN * speedRatio(w.speed));
    const t = state.clock.elapsedTime;
    camera.position.set(
      amp * Math.sin(CAMERA_SHAKE_FREQ_X * t),
      -TUBE_RADIUS + CAMERA_HEIGHT - dip + amp * Math.sin(CAMERA_SHAKE_FREQ_Y * t),
      CAMERA_Z,
    );
    camera.lookAt(LOOK_AT);
    camera.rotateZ(roll.current);
    camera.updateProjectionMatrix();
  });

  return null;
}
