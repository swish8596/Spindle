// Камера: смотрит вдоль трубы, расширяет обзор со скоростью, кренится при вращении,
// расширяет обзор в прыжке и проседает при приземлении.
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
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
  CAMERA_Z,
  TUBE_RADIUS,
} from '../game/constants';
import { flipProgress } from '../game/player';
import { speedRatio } from '../game/world';
import type { WorldRef } from './GameCanvas';

const LOOK_AT = new Vector3(0, CAMERA_LOOK_Y, CAMERA_LOOK_Z);

export function CameraRig({ world }: { world: WorldRef }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const reducedMotion = useMemo(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );
  const roll = useRef(0);
  const baseFov = useRef(CAMERA_FOV);
  const wasFlipping = useRef(false);
  // время с последнего приземления (с)
  const sinceLanding = useRef(Infinity);

  useFrame((_, delta) => {
    const w = world.current;
    const fov = reducedMotion ? CAMERA_FOV : CAMERA_FOV + CAMERA_FOV_BOOST * speedRatio(w.speed);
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
    camera.fov = baseFov.current + flipFov;

    camera.position.set(0, -TUBE_RADIUS + CAMERA_HEIGHT - dip, CAMERA_Z);
    camera.lookAt(LOOK_AT);
    camera.rotateZ(roll.current);
    camera.updateProjectionMatrix();
  });

  return null;
}
