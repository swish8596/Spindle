// Волна смены зоны: светящееся кольцо по стенке убегает от камеры вглубь и гаснет.
// Невидимое кольцо не рисуется и не тратит draw call.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, BackSide, CylinderGeometry, Mesh, MeshBasicMaterial } from 'three';
import {
  CAMERA_Z,
  TUBE_RADIUS,
  TUNNEL_RADIAL_SEGMENTS,
  ZONE_WAVE_LENGTH,
  ZONE_WAVE_OPACITY,
  ZONE_WAVE_SPEED,
  ZONE_WAVE_START_AHEAD,
  ZONE_WAVE_TIME,
} from '../game/constants';
import { feedbackBus } from '../platform/bus';
import { prefersReducedMotion } from '../platform/device';
import type { PaletteColors } from './paletteController';

// чуть внутри стенки, чтобы не спорить с ней по глубине
const WAVE_RADIUS = TUBE_RADIUS * 0.99;

export function ZoneWave({ colors }: { colors: PaletteColors }) {
  // время с начала волны (с); Infinity — волны нет
  const age = useRef(Infinity);

  const mesh = useMemo(() => {
    const geometry = new CylinderGeometry(
      WAVE_RADIUS,
      WAVE_RADIUS,
      ZONE_WAVE_LENGTH,
      TUNNEL_RADIAL_SEGMENTS,
      1,
      true,
    ).rotateX(-Math.PI / 2);
    const material = new MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: BackSide,
    });
    material.color = colors.accent;
    const m = new Mesh(geometry, material);
    m.frustumCulled = false;
    m.visible = false;
    return m;
  }, [colors]);

  useEffect(
    () => () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
    [mesh],
  );

  useEffect(() => {
    // при reduced motion волн нет: без подписки волна не запускается
    if (prefersReducedMotion()) return;
    return feedbackBus.on((f) => {
      if (typeof f === 'object' && f.kind === 'zone') age.current = 0;
    });
  }, []);

  useFrame((_, delta) => {
    age.current += delta;
    const k = age.current / ZONE_WAVE_TIME;
    mesh.visible = k < 1;
    if (!mesh.visible) return;
    mesh.position.z = CAMERA_Z - ZONE_WAVE_START_AHEAD - ZONE_WAVE_SPEED * age.current;
    mesh.material.opacity = ZONE_WAVE_OPACITY * (1 - k);
  });

  return <primitive object={mesh} />;
}
