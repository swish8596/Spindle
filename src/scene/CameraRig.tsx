// Камера: смотрит вдоль трубы, расширяет обзор со скоростью и слегка кренится при вращении.
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import {
  CAMERA_DAMPING,
  CAMERA_FOV,
  CAMERA_FOV_BOOST,
  CAMERA_HEIGHT,
  CAMERA_LOOK_Y,
  CAMERA_LOOK_Z,
  CAMERA_ROLL_FACTOR,
  CAMERA_ROLL_MAX,
  CAMERA_Z,
  TUBE_RADIUS,
} from '../game/constants';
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
    camera.fov = MathUtils.damp(camera.fov, fov, CAMERA_DAMPING, delta);
    roll.current = MathUtils.damp(roll.current, targetRoll, CAMERA_DAMPING, delta);

    camera.position.set(0, -TUBE_RADIUS + CAMERA_HEIGHT, CAMERA_Z);
    camera.lookAt(LOOK_AT);
    camera.rotateZ(roll.current);
    camera.updateProjectionMatrix();
  });

  return null;
}
