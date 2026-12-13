// Скоростные линии у стенок: один InstancedMesh, линии летят к камере быстрее мира
// и, уйдя за камеру, перескакивают далеко вперёд. На старте почти не видны.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  DoubleSide,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
} from 'three';
import {
  CAMERA_Z,
  SPEED_LINE_FACTOR,
  SPEED_LINE_INSET,
  SPEED_LINE_LENGTH,
  SPEED_LINE_OPACITY_MAX,
  SPEED_LINE_OPACITY_MIN,
  SPEED_LINE_REDUCED_OPACITY,
  SPEED_LINE_SPAN,
  SPEED_LINE_WIDTH,
  TUBE_RADIUS,
} from '../game/constants';
import { speedRatio } from '../game/world';
import { prefersReducedMotion } from '../platform/device';
import type { WorldRef } from './GameCanvas';
import type { PaletteColors } from './paletteController';

const R = TUBE_RADIUS - SPEED_LINE_INSET;
// линия целиком за камерой — пора перескакивать вперёд
const BEHIND = CAMERA_Z + SPEED_LINE_LENGTH / 2;
const dummy = new Object3D();

function place(mesh: InstancedMesh, i: number, angle: number, z: number) {
  // угол как в логике: 0 — дно (0, -R); rotation.z = angle разворачивает плоскость лицом к оси
  dummy.position.set(R * Math.sin(angle), -R * Math.cos(angle), z);
  dummy.rotation.set(0, 0, angle);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
}

export function SpeedLines({
  world,
  colors,
  count,
}: {
  world: WorldRef;
  colors: PaletteColors;
  count: number;
}) {
  const reducedMotion = useMemo(prefersReducedMotion, []);
  const { mesh, material, angles, zs } = useMemo(() => {
    // плоскость вдоль оси трубы, нормаль +Y: у дна смотрит на ось
    const geometry = new PlaneGeometry(SPEED_LINE_WIDTH, SPEED_LINE_LENGTH).rotateX(-Math.PI / 2);
    const material = new MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      forceSinglePass: true,
    });
    // ссылка на общий цвет: смена палитры видна сразу
    material.color = colors.accent;
    const mesh = new InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    const angles = new Float32Array(count);
    const zs = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      angles[i] = Math.random() * Math.PI * 2;
      zs[i] = BEHIND - Math.random() * SPEED_LINE_SPAN;
      place(mesh, i, angles[i]!, zs[i]!);
    }
    return { mesh, material, angles, zs };
  }, [colors, count]);

  useEffect(
    () => () => {
      mesh.geometry.dispose();
      material.dispose();
    },
    [mesh, material],
  );

  useFrame((_, delta) => {
    // при reduced motion линии стоят на месте и едва видны
    if (reducedMotion) {
      material.opacity = SPEED_LINE_REDUCED_OPACITY;
      return;
    }
    const w = world.current;
    const ratio = speedRatio(w.speed);
    material.opacity =
      SPEED_LINE_OPACITY_MIN + (SPEED_LINE_OPACITY_MAX - SPEED_LINE_OPACITY_MIN) * ratio;
    const shift = w.speed * SPEED_LINE_FACTOR * delta;
    for (let i = 0; i < count; i++) {
      let z = zs[i]! + shift;
      if (z > BEHIND) {
        // перескок вперёд на всю глубину и новый угол, без создания объектов
        z -= SPEED_LINE_SPAN;
        angles[i] = Math.random() * Math.PI * 2;
      }
      zs[i] = z;
      place(mesh, i, angles[i]!, z);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <primitive object={mesh} />;
}
