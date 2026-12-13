// Общий GLSL зимнего декора: огоньки гирлянды для туннеля и колец.
// Цвета огоньков постоянны во всех палитрах темы: красный, золотой, зелёный, синий.

export const FESTIVE_GLSL = /* glsl */ `
  // насколько огоньки ярче единицы: выше порога bloom, светятся
  const float BULB_GLOW = 1.8;
  // мерцание: рад/с, полный цикл дольше 2 с, далеко от опасных 3 вспышек в секунду
  const float TWINKLE_SPEED = 2.6;

  float festiveHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  vec3 bulbColor(float h) {
    float k = floor(h * 4.0);
    if (k < 1.0) return vec3(1.0, 0.08, 0.12);
    if (k < 2.0) return vec3(1.0, 0.62, 0.08);
    if (k < 3.0) return vec3(0.1, 1.0, 0.3);
    return vec3(0.15, 0.45, 1.0);
  }

  // яркость огонька от 1 - depth до 1; depth = 0 — не мерцает
  float twinkle(float time, float h, float depth) {
    return 1.0 - depth * (0.5 + 0.5 * sin(time * TWINKLE_SPEED + h * 6.2831));
  }

  // круглый огонёк радиуса r с мягким краем в пиксель по расстоянию d
  float bulb(float d, float r) {
    float aa = fwidth(d);
    return 1.0 - smoothstep(r - aa, r + aa, d);
  }

  // светящийся огонёк с цветом по хешу h
  vec3 bulbLight(float h, float time, float depth) {
    return bulbColor(h) * BULB_GLOW * twinkle(time, h, depth);
  }
`;
