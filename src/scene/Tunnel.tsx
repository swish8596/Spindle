// Бесконечная труба: один открытый цилиндр, сетка линий и туман рисуются шейдером.
// В зимней теме на пересечениях сетки горят огоньки гирлянды.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { BackSide, CylinderGeometry, ShaderMaterial } from 'three';
import {
  BULB_TWINKLE_DEPTH,
  TUBE_RADIUS,
  TUNNEL_FAR_Z,
  TUNNEL_FOG_FAR,
  TUNNEL_FOG_NEAR,
  TUNNEL_LINE_WIDTH,
  TUNNEL_LONG_LINES,
  TUNNEL_NEAR_Z,
  TUNNEL_RADIAL_SEGMENTS,
  TUNNEL_RING_SPACING,
  WALL_BULB_RADIUS,
  WALL_BULB_SHARE,
} from '../game/constants';
import { audio } from '../audio';
import { BEAT_PULSE } from '../audio/constants';
import { prefersReducedMotion } from '../platform/device';
import { FESTIVE_GLSL } from './festive';
import type { WorldRef } from './GameCanvas';
import type { PaletteColors } from './paletteController';

// огоньки привязаны к номеру кольца сетки в мире; по модулю, чтобы float не терял точность
const CELL_WRAP = 4096;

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
  uniform float uWinter;
  uniform float uTime;
  uniform float uTwinkle;
  uniform float uScrollCell;
  uniform float uLongLines;
  uniform float uRingSpacing;
  uniform float uCellWidth;
  uniform float uBulbShare;
  uniform float uBulbRadius;
  ${FESTIVE_GLSL}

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

    if (uWinter > 0.0) {
      // ближайшее пересечение сетки; номер по окружности замкнут, по длине привязан к миру
      vec2 cell = floor(vGrid + 0.5);
      vec2 id = vec2(mod(cell.x, uLongLines), cell.y - uScrollCell);
      vec2 off = (vGrid - cell) * vec2(uCellWidth, uRingSpacing);
      float h = festiveHash(id);
      float lit = step(1.0 - uBulbShare, festiveHash(id + 17.0));
      float b = bulb(length(off), uBulbRadius) * lit * uWinter;
      col = mix(col, bulbLight(h, uTime, uTwinkle), b);
    }
    float fog = smoothstep(uFogNear, uFogFar, vDepth);
    gl_FragColor = vec4(mix(col, uBg, sqrt(fog)), 1.0);
    // цвета палитры в линейном пространстве: переводим в выходное, как у фона сцены
    #include <colorspace_fragment>
  }
`;

export function Tunnel({
  world,
  colors,
  winter,
}: {
  world: WorldRef;
  colors: PaletteColors;
  winter: { value: number };
}) {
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
          uWinter: winter,
          uTime: { value: 0 },
          // при reduced motion огоньки горят ровно
          uTwinkle: { value: prefersReducedMotion() ? 0 : BULB_TWINKLE_DEPTH },
          uScrollCell: { value: 0 },
          uCellWidth: { value: (2 * Math.PI * TUBE_RADIUS) / TUNNEL_LONG_LINES },
          uBulbShare: { value: WALL_BULB_SHARE },
          uBulbRadius: { value: WALL_BULB_RADIUS },
          // ссылки на общие цвета: смена палитры видна без пересоздания материала
          uBg: { value: colors.bg },
          uWall: { value: colors.wall },
          uAccent: { value: colors.accent },
        },
      }),
    [colors, winter],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock }) => {
    const d = world.current.distance;
    // по модулю шага сетки, чтобы uniform не рос и не терял точность
    material.uniforms.uScroll!.value = d % TUNNEL_RING_SPACING;
    material.uniforms.uScrollCell!.value = Math.floor(d / TUNNEL_RING_SPACING) % CELL_WRAP;
    material.uniforms.uTime!.value = clock.elapsedTime;
    material.uniforms.uBeat!.value = (1 - audio.getBeatPhase()) ** 3 * BEAT_PULSE;
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
