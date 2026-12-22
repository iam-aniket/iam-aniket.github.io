export const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uTimeline;
  uniform float uPixelRatio;
  uniform float uHighlight;
  uniform vec2 uPointer;
  uniform vec2 uOriginOffset;

  attribute vec3 aWord;
  attribute vec3 aCluster;
  attribute vec3 aCell;
  attribute vec3 aGrid;
  attribute vec4 aSeed;

  varying float vAlpha;
  varying float vHeat;
  varying float vDomain;
  varying float vHighlight;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                   mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                   mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }

  float ease(float value) {
    return value * value * (3.0 - 2.0 * value);
  }

  mat2 rotate2d(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat2(c, -s, s, c);
  }

  void main() {
    float era = clamp(uTimeline, 0.0, 4.0);
    vec3 position;

    if (era < 1.0) {
      float p = ease(era);
      vec3 direction = normalize(aWord + vec3((aSeed.xyz - 0.5) * 5.0));
      float blast = sin(p * 3.14159265) * (5.0 + aSeed.x * 5.0);
      vec3 explosion = direction * blast;
      position = mix(explosion, aWord, pow(p, 2.2));
      position *= 0.025 + p * 0.975;
      position.xy += uOriginOffset * (1.0 - smoothstep(0.0, 0.38, p));
    } else if (era < 2.0) {
      float p = ease(era - 1.0);
      position = mix(aWord, aCluster, p);
      float angle = uTime * (0.025 + aSeed.w * 0.012) * p;
      position.xz = rotate2d(angle) * position.xz;
    } else if (era < 3.0) {
      float p = ease(era - 2.0);
      position = mix(aCluster, aCell, p);
      float membrane = noise(aCell * 1.45 + uTime * 0.14 + aSeed.xyz * 3.0) - 0.5;
      position += normalize(aCell - vec3((aSeed.w - 1.0) * 4.1, 0.0, 0.0)) * membrane * p * 0.6;
    } else {
      float p = ease(era - 3.0);
      position = mix(aCell, aGrid, p);
    }

    vec2 delta = position.xy - uPointer;
    float pointerForce = exp(-dot(delta, delta) * 0.8) * 0.5;
    position.xy += normalize(delta + 0.0001) * pointerForce * smoothstep(0.35, 2.8, era);

    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = (1.4 + aSeed.y * 2.5) * uPixelRatio * (8.0 / max(4.0, -viewPosition.z));

    vHeat = era / 4.0;
    vDomain = aSeed.w;
    vHighlight = 1.0 - step(0.35, abs(aSeed.w - uHighlight));
    vAlpha = 0.48 + aSeed.x * 0.52;
  }
`

export const fragmentShader = /* glsl */ `
  uniform float uHighlight;
  varying float vAlpha;
  varying float vHeat;
  varying float vDomain;
  varying float vHighlight;

  void main() {
    vec2 center = gl_PointCoord - 0.5;
    float distanceToCenter = length(center);
    float softPoint = 1.0 - smoothstep(0.08, 0.5, distanceToCenter);
    if (softPoint < 0.01) discard;

    vec3 hot = vec3(1.0, 0.976, 0.902);
    vec3 violet = vec3(0.45, 0.24, 1.0);
    vec3 cyan = vec3(0.0, 0.88, 1.0);
    vec3 emerald = vec3(0.0, 1.0, 0.53);
    vec3 city = vec3(0.24, 0.72, 1.0);
    vec3 color = vHeat < 0.5
      ? mix(hot, violet, smoothstep(0.05, 0.5, vHeat))
      : mix(cyan, emerald, smoothstep(0.5, 0.75, vHeat));
    color = mix(color, city, smoothstep(0.78, 1.0, vHeat));

    float isActive = step(-0.5, uHighlight) * vHighlight;
    color *= 0.8 + isActive * 1.5;
    gl_FragColor = vec4(color, softPoint * vAlpha * (0.72 + isActive * 0.28));
  }
`
