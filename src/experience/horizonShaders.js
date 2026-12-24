export const horizonVertexShader = /* glsl */ `
  varying vec2 vPoint;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPoint = world.xy;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

/**
 * The edge of a planet at dawn with the name above it. Altitude is measured in planet radii from the surface;
 * the letters are a signed distance field in word widths (negative inside).
 */
export const horizonFragmentShader = /* glsl */ `
  uniform sampler2D uShape;
  uniform vec2 uExtent;
  uniform float uAspect;
  uniform vec2 uCenter;
  uniform float uScale;
  uniform float uFocus;
  uniform vec2 uPlanet;
  uniform float uRadius;
  uniform float uSun;
  uniform float uDawn;

  varying vec2 vPoint;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  void main() {
    vec2 fromCore = vPoint - uPlanet;
    float altitude = (length(fromCore) - uRadius) / uRadius;
    float away = atan(fromCore.x, fromCore.y) - uSun;
    float dawn = exp(-away * away * 8.0);
    float glint = exp(-away * away * 170.0);

    float pixel = fwidth(altitude);
    float ground = smoothstep(pixel, -pixel, altitude);
    float above = max(altitude, 0.0);
    vec3 light = vec3(1.0, 0.89, 0.72) * exp(-above / 0.0013) * (0.12 + 0.75 * dawn + 1.6 * glint);
    light += vec3(1.0, 0.55, 0.26) * exp(-above / 0.01) * (0.02 + 0.24 * dawn + 0.4 * glint);
    light += vec3(0.15, 0.24, 0.62) * exp(-above / 0.05) * (0.04 + 0.15 * dawn);

    vec2 sunAt = uPlanet + uRadius * vec2(sin(uSun), cos(uSun));
    float fromSun = length(vPoint - sunAt) / uRadius;
    light += vec3(1.0, 0.93, 0.82) * exp(-fromSun * fromSun / 0.00005) * 2.2;
    light += vec3(1.0, 0.68, 0.38) * exp(-fromSun / 0.026) * 0.3;

    vec3 surface = vec3(0.0012, 0.0015, 0.0034) + vec3(0.1, 0.12, 0.26) * exp(min(altitude, 0.0) / 0.012) * dawn * 0.12;
    vec3 color = mix(light, surface, ground) * uDawn;
    float alpha = ground * uDawn;

    // The name comes into focus like a film title, and is lit from below by the sun.
    vec2 p = (vPoint - uCenter) / uScale;
    float d = texture2D(uShape, vec2(p.x, -p.y) / uExtent + 0.5).r;
    float softness = mix(0.022, fwidth(p.x) * 0.9, uFocus);
    float letter = smoothstep(softness, -softness, d) * uFocus;
    float near = exp(-pow((p.x - (sunAt.x - uCenter.x) / uScale) * 2.1, 2.0));
    float low = 1.0 - clamp(p.y / uAspect + 0.5, 0.0, 1.0);
    vec3 ink = mix(vec3(0.6, 0.66, 0.84), vec3(0.95, 0.9, 0.8), 0.35 + 0.65 * near);
    ink = mix(ink, vec3(1.0, 0.76, 0.48), low * (0.2 + 0.5 * near));
    ink *= 0.55 + 0.35 * near;

    color = mix(color, ink, letter);
    alpha = mix(alpha, 1.0, letter);
    color += (hash(gl_FragCoord.xy) - 0.5) / 600.0 * uDawn;
    gl_FragColor = vec4(max(color, 0.0), alpha);
  }
`
