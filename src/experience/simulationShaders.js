/** Shared by the simulation and the renderer so both agree on how far each particle has travelled. */
export const travelChunk = /* glsl */ `
  uniform float uMix;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  // Particles leave at different moments, so one form pours into the next.
  float travel(float delay) {
    const float spread = 0.45;
    return smoothstep(0.0, 1.0, clamp(uMix * (1.0 + spread) - delay * spread, 0.0, 1.0));
  }
`

const targetChunk = /* glsl */ `
  uniform sampler2D uTargetA;
  uniform sampler2D uTargetB;
  uniform int uKindA;
  uniform int uKindB;
  uniform mat3 uMatrixA[3];
  uniform mat3 uMatrixB[3];
  uniform vec3 uCenterA[3];
  uniform vec3 uCenterB[3];
  uniform float uTime;
  uniform float uOrbit;
  uniform float uCharge;
  uniform float uCollapse;
  uniform vec3 uCollapsePoint;

  ${travelChunk}

  mat2 rotate(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat2(c, -s, s, c);
  }

  vec3 placeInForm(vec4 local, int kind, mat3 matrix[3], vec3 center[3], float seed) {
    int group = int(local.w);
    float role = fract(local.w);
    vec3 p = local.xyz;

    if (kind == 1) {
      // Kepler: inner orbits run faster than outer ones.
      float radius = max(length(p.xz), 0.14);
      p.xz = rotate(uOrbit / pow(radius, 1.5)) * p.xz;
      p *= 1.0 - 0.5 * uCharge;
    } else if (kind == 2) {
      p *= 1.0 + 0.03 * sin(uTime * 1.2 + p.y * 3.0 + p.x * 2.0);
    } else if (kind == 3) {
      float beat = 0.5 + 0.5 * sin(uTime * 1.6);
      float bell = smoothstep(0.2, 0.5, p.y);
      p.xz *= 1.0 - 0.13 * beat * (1.0 - 0.6 * bell);
      p.y += 0.05 * beat * bell + 0.05 * sin(uTime * 0.8);
      float hang = max(0.0, 0.36 - p.y);
      p.x += sin(uTime * 1.1 + p.y * 3.4) * hang * 0.09;
      p.z += cos(uTime * 0.9 + p.y * 2.8) * hang * 0.09;
    } else if (kind == 4 && role > 0.4) {
      // A triangle wave keeps traffic moving without ever teleporting a particle.
      float distanceDriven = uTime * (0.04 + 0.07 * seed);
      if (role < 0.6) p.x = abs(mod(p.x + 1.0 + distanceDriven, 4.0) - 2.0) - 1.0;
      else p.z = (abs(mod(p.z / 0.66 + 1.0 + distanceDriven, 4.0) - 2.0) - 1.0) * 0.66;
    } else if (kind == 5 && role > 0.4) {
      // x is the phase along a figure-eight orbit; y and z are the distance from it.
      float phase = local.x + uTime * (0.32 + 0.3 * seed);
      float s = sin(phase);
      vec2 orbit = vec2(cos(phase), s * cos(phase)) / (1.0 + s * s);
      p = vec3(orbit * (1.0 + local.y), s * 0.3 + local.z);
      p.y += local.y * 0.4;
    } else if (kind == 6 && role > 0.4) {
      // A long loop bent around the planet: out along its edge, back a little higher. It turns round beyond the view.
      float phase = local.x + uTime * (0.05 + 0.05 * seed);
      float angle = 0.95 * cos(phase);
      float radius = 1.003 + local.y + 0.004 * sin(phase);
      p = vec3(sin(angle) * radius, cos(angle) * radius, local.z);
    }

    return matrix[group] * p + center[group];
  }

  vec3 targetFor(vec2 uv, float seed, float progress) {
    vec3 a = placeInForm(texture2D(uTargetA, uv), uKindA, uMatrixA, uCenterA, seed);
    vec3 b = placeInForm(texture2D(uTargetB, uv), uKindB, uMatrixB, uCenterB, seed);
    return mix(mix(a, b, progress), uCollapsePoint, uCollapse);
  }
`

export const velocityShader = /* glsl */ `
  uniform float uDelta;
  uniform float uSnap;
  uniform float uTurbulence;
  uniform float uScrollSpeed;
  uniform vec2 uPointer;
  uniform vec2 uPointerVelocity;
  uniform float uPointerForce;
  uniform vec3 uShockCenter;
  uniform float uShockAge;
  uniform float uShockPower;

  ${targetChunk}

  // Arnold-Beltrami-Childress flow: divergence-free, so particles swirl without clumping.
  vec3 flow(vec3 p) {
    return vec3(sin(p.z) + cos(p.y), sin(p.x) + cos(p.z), sin(p.y) + cos(p.x));
  }

  vec3 turbulence(vec3 p, float time) {
    vec3 large = flow(p * 0.55 + vec3(0.0, time * 0.21, time * 0.13));
    vec3 small = flow(p.yzx * 1.7 + large * 0.9 + time * 0.3);
    return large + small * 0.55;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    if (uSnap > 0.5) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec3 position = texture2D(texturePosition, uv).xyz;
    vec3 velocity = texture2D(textureVelocity, uv).xyz;
    float seed = hash(gl_FragCoord.xy);
    float stiffness = hash(gl_FragCoord.yx + 17.0);

    float progress = travel(seed);
    float inFlight = 4.0 * progress * (1.0 - progress);
    float loose = max(inFlight, clamp(uShockPower * 0.012 * exp(-uShockAge * 1.6), 0.0, 1.0));

    vec3 target = targetFor(uv, seed, progress);
    float spring = mix(36.0, 7.0, loose) * (0.7 + 0.6 * stiffness) * (1.0 + uCollapse);
    float drag = mix(9.0, 2.8, loose);
    vec3 force = (target - position) * spring;

    force += turbulence(position, uTime) * uTurbulence * (0.18 + inFlight * 8.0 + uScrollSpeed * 5.0);

    vec2 away = position.xy - uPointer;
    float reach = exp(-dot(away, away) * 1.6) * uPointerForce;
    vec2 direction = away / (length(away) + 0.05);
    force.xy += (direction * 46.0 + vec2(-direction.y, direction.x) * 22.0 + uPointerVelocity * 3.0) * reach;
    force.z += (stiffness - 0.5) * 60.0 * reach;

    vec3 fromShock = position - uShockCenter;
    float shockDistance = length(fromShock);
    float front = (shockDistance - uShockAge * 9.0) / 1.1;
    vec3 outward = (fromShock + (vec3(seed, stiffness, fract(seed * 7.13)) - 0.5) * 0.5) / (shockDistance + 0.25);
    force += outward * exp(-front * front) * uShockPower * exp(-uShockAge * 1.3) * (0.5 + stiffness);

    velocity = (velocity + force * uDelta) * exp(-drag * uDelta);
    float speed = length(velocity);
    if (speed > 36.0) velocity *= 36.0 / speed;
    gl_FragColor = vec4(velocity, 0.0);
  }
`

export const positionShader = /* glsl */ `
  uniform float uDelta;
  uniform float uSnap;

  ${targetChunk}

  void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec3 position = texture2D(texturePosition, uv).xyz + texture2D(textureVelocity, uv).xyz * uDelta;
    if (uSnap > 0.5) {
      float seed = hash(gl_FragCoord.xy);
      position = targetFor(uv, seed, travel(seed));
    }
    gl_FragColor = vec4(position, 1.0);
  }
`
