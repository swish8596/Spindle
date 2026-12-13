// Каркас в шейдере вместо отдельных линий: рёбра треугольников по барицентрическим координатам.
// Так тело и контур рисуются одним draw call.
import { Float32BufferAttribute, type BufferGeometry } from 'three';

/** Добавляет атрибут aBary: у вершин каждого треугольника (1,0,0), (0,1,0), (0,0,1) */
export function addBarycentric(geometry: BufferGeometry): BufferGeometry {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const count = g.getAttribute('position').count;
  const bary = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) bary[i * 3 + (i % 3)] = 1;
  g.setAttribute('aBary', new Float32BufferAttribute(bary, 3));
  return g;
}

/** GLSL: 1 на ребре треугольника шириной px пикселей, 0 внутри */
export const WIRE_EDGE_GLSL = /* glsl */ `
  float wireEdge(vec3 bary, float px) {
    vec3 e = smoothstep(vec3(0.0), fwidth(bary) * px, bary);
    return 1.0 - min(min(e.x, e.y), e.z);
  }
`;
