// Бесконечная труба: один открытый цилиндр, сетка линий и туман рисуются шейдером.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { BackSide, CylinderGeometry, ShaderMaterial } from 'three';
import {
  TUBE_RADIUS,
  TUNNEL_FAR_Z,
  TUNNEL_FOG_FAR,
  TUNNEL_FOG_NEAR,
  TUNNEL_LINE_WIDTH,
  TUNNEL_LONG_LINES,
  TUNNEL_NEAR_Z,
  TUNNEL_RADIAL_SEGMENTS,
  TUNNEL_RING_SPACING,
} from '../game/constants';
import type { WorldRef } from './GameCanvas';
import type { PaletteColors } from './paletteController';

const vertexShader = /* glsl */ `
  varying vec2 vGrid;
  varying float vDepth;
  uniform float uScroll;
  uniform float uRingSpacing;
  uniform float uLongLines;

  void main() {
    // кольцевые линии по мировому z (геометрия уже лежит вдоль Z), продольные — по окружности
    vGrid = vec2(uv.x * uLongLines, (position.z - uScroll) / uRingSpacing);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vGrid;
  varying float vDepth;
  uniform vec3 uBg;
  uniform vec3 uWall;
  uniform vec3 uAccent;
  uniform float uLineWidth;
  uniform float uFogNear;
  uniform float uFogFar;
  // доля бита музыки 0..1, слегка поднимает яркость линий; задаёт звук (этап 8)
  uniform float uBeat;

  // насколько бит поднимает яркость линий
  const float BEAT_BOOST = 0.35;
  // яркость продольных линий относительно кольцевых
  const float LONG_LINE_BRIGHTNESS = 0.55;
  // яркость стены вблизи камеры относительно её цвета
  const float WALL_BRIGHTNESS = 0.6;

  // Сетка без мерцания: линия не тоньше пикселя, а когда шаг сетки
  // становится меньше пикселя, линии растворяются в среднюю яркость.
  float gridLine(float coord) {
    float deriv = fwidth(coord);
    float drawWidth = clamp(uLineWidth, deriv, 0.5);
    float aa = deriv * 1.5;
    float dist = 1.0 - abs(fract(coord) * 2.0 - 1.0);
    float line = 1.0 - smoothstep(drawWidth - aa, drawWidth + aa, dist);
    line *= clamp(uLineWidth / drawWidth, 0.0, 1.0);
    return mix(line, uLineWidth, clamp(deriv * 2.0 - 1.0, 0.0, 1.0));
  }

  void main() {
    float ring = gridLine(vGrid.y);
    float longLine = gridLine(vGrid.x) * LONG_LINE_BRIGHTNESS;
    float line = min(1.0, max(ring, longLine) * (1.0 + BEAT_BOOST * uBeat));
    vec3 col = mix(uWall * WALL_BRIGHTNESS, uAccent, line);
    float fog = smoothstep(uFogNear, uFogFar, vDepth);
    gl_FragColor = vec4(mix(col, uBg, sqrt(fog)), 1.0);
    // цвета палитры в линейном пространстве: переводим в выходное, как у фона сцены
    #include <colorspace_fragment>
  }
`;

export function Tunnel({ world, colors }: { world: WorldRef; colors: PaletteColors }) {
  const geometry = useMemo(() => {
    const g = new CylinderGeometry(
      TUBE_RADIUS,
      TUBE_RADIUS,
      TUNNEL_NEAR_Z - TUNNEL_FAR_Z,
      TUNNEL_RADIAL_SEGMENTS,
      1,
      true,
    );
    // ось цилиндра Y → ось трубы Z, концы в TUNNEL_NEAR_Z и TUNNEL_FAR_Z
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, (TUNNEL_NEAR_Z + TUNNEL_FAR_Z) / 2);
    return g;
  }, []);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        side: BackSide,
        uniforms: {
          uScroll: { value: 0 },
          uRingSpacing: { value: TUNNEL_RING_SPACING },
          uLongLines: { value: TUNNEL_LONG_LINES },
          uLineWidth: { value: TUNNEL_LINE_WIDTH },
          uFogNear: { value: TUNNEL_FOG_NEAR },
          uFogFar: { value: TUNNEL_FOG_FAR },
          uBeat: { value: 0 },
          // ссылки на общие цвета: смена палитры видна без пересоздания материала
          uBg: { value: colors.bg },
          uWall: { value: colors.wall },
          uAccent: { value: colors.accent },
        },
      }),
    [colors],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(() => {
    // по модулю шага сетки, чтобы uniform не рос и не терял точность
    material.uniforms.uScroll!.value = world.current.distance % TUNNEL_RING_SPACING;
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
