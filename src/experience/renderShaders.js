import { travelChunk } from './simulationShaders'

export const particleVertexShader = /* glsl */ `
  uniform sampler2D uPosition;
  uniform sampler2D uVelocity;
  uniform sampler2D uColorA;
  uniform sampler2D uColorB;
  uniform float uSize;
  uniform float uPointScale;
  uniform float uBrightness;
  uniform float uTime;
  uniform float uCharge;
  uniform vec3 uEnergy;

  varying vec3 vColor;

  ${travelChunk}

  void main() {
    // The position attribute carries the particle's texel in xy and its group in z.
    vec2 uv = position.xy;
    vec2 texel = floor(uv * uSize) + 0.5;
    float seed = hash(texel);
    vec3 particle = texture2D(uPosition, uv).xyz;
    float speed = length(texture2D(uVelocity, uv).xyz);

    vec4 look = mix(texture2D(uColorA, uv), texture2D(uColorB, uv), travel(seed));
    float heat = smoothstep(2.5, 16.0, speed);
    float energy = position.z < 0.5 ? uEnergy.x : position.z < 1.5 ? uEnergy.y : uEnergy.z;

    vec4 view = modelViewMatrix * vec4(particle, 1.0);
    gl_Position = projectionMatrix * view;

    float depth = max(1.5, -view.z);
    float blur = 1.0 + clamp(abs(depth - 10.0) - 2.5, 0.0, 6.0) * 0.12;
    float pixels = look.a * uPointScale * (10.0 / depth) * blur * (1.0 + energy * 0.12);
    gl_PointSize = max(pixels, 1.4);

    float twinkle = 0.86 + 0.14 * sin(uTime * (0.8 + seed * 2.2) + seed * 40.0);
    float coverage = min(1.0, pixels / 1.4);
    float fog = smoothstep(24.0, 11.0, depth);
    vec3 color = mix(look.rgb, vec3(1.0, 0.86, 0.66), heat * 0.55);
    vColor = color * uBrightness * twinkle * coverage * coverage * fog / (blur * blur)
      * (1.0 + heat * 1.3 + energy * 0.9 + uCharge * 0.8);
  }
`

export const particleFragmentShader = /* glsl */ `
  varying vec3 vColor;

  void main() {
    float distanceToCenter = length(gl_PointCoord - 0.5) * 2.0;
    if (distanceToCenter > 1.0) discard;
    float glow = exp(-distanceToCenter * distanceToCenter * 3.6) * (1.0 - distanceToCenter);
    gl_FragColor = vec4(vColor * glow, 1.0);
  }
`

export const skyVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`

export const skyFragmentShader = /* glsl */ `
  uniform vec3 uSkyA[2];
  uniform vec3 uSkyB[2];
  uniform float uMix;
  uniform float uAspect;
  uniform float uDrift;
  uniform vec2 uParallax;
  uniform float uTime;
  uniform vec2 uFlashCenter;
  uniform float uFlashAge;
  uniform float uFlashPower;

  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
               mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x), f.y);
  }

  float cloud(vec2 p) {
    float total = 0.0;
    float weight = 0.5;
    for (int octave = 0; octave < SKY_OCTAVES; octave++) {
      total += noise(p) * weight;
      p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1;
      weight *= 0.5;
    }
    return total;
  }

  float stars(vec2 p, float density, float threshold) {
    vec2 grid = p * density;
    vec2 cell = floor(grid);
    float pick = hash(cell);
    if (pick < threshold) return 0.0;
    vec2 center = 0.2 + 0.6 * vec2(hash(cell + 3.7), hash(cell + 9.1));
    float d = length(fract(grid) - center);
    float pulse = 0.75 + 0.25 * sin(uTime * (0.4 + pick) + pick * 90.0);
    return smoothstep(0.055, 0.0, d) * pulse * (pick - threshold) / (1.0 - threshold);
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    vec2 far = p + uParallax * 0.02 + vec2(0.0, uDrift * 0.12);
    vec2 near = p + uParallax * 0.05 + vec2(0.0, uDrift * 0.3);

    float warp = cloud(far * 1.7 + 2.0);
    float gas = cloud(far * 2.3 + warp * 1.6 + uTime * 0.006);
    vec3 low = mix(uSkyA[0], uSkyB[0], uMix);
    vec3 high = mix(uSkyA[1], uSkyB[1], uMix);
    vec3 color = vec3(0.0012, 0.0015, 0.0034);
    color += mix(low, high, smoothstep(0.35, 0.75, warp)) * pow(smoothstep(0.32, 0.92, gas), 1.6) * 1.5;
    color += vec3(0.85, 0.9, 1.0) * (stars(far, 46.0, 0.93) * 0.35 + stars(near + 7.0, 19.0, 0.95) * 0.7);
    color *= 1.0 - 0.5 * dot(vUv - 0.5, vUv - 0.5) * 2.0;

    // The blast cools from white through amber to deep red as it fills the sky.
    vec2 fromFlash = p - uFlashCenter;
    float flashSize = 0.015 + uFlashAge * 0.42;
    vec3 flashColor = mix(vec3(1.0, 0.9, 0.76), vec3(0.85, 0.2, 0.06), smoothstep(0.0, 1.4, uFlashAge));
    color += flashColor * exp(-dot(fromFlash, fromFlash) / flashSize) * uFlashPower * exp(-uFlashAge * 2.1);

    // Dithering hides banding in the near-black gradients.
    color += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 700.0;
    gl_FragColor = vec4(max(color, 0.0), 1.0);
  }
`
