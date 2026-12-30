import * as THREE from 'three';
import type { BodyState } from './v8Hero';

const sat = (x: number) => Math.min(1, Math.max(0, x));
const sq = (x: number) => x * x;

function palette(...colors: number[]) {
  const ramp = colors.map(c => new THREE.Color(c));
  return (t: number, out: THREE.Color) => {
    const value = sat(t) * (ramp.length - 1);
    const i = Math.min(ramp.length - 2, Math.floor(value));
    return out.lerpColors(ramp[i], ramp[i + 1], value - i);
  };
}

// All wavelengths are in the same 33-unit local space at any QR density.
// Bake currents, the lee of the break, and broad colour masses only once.
const lagoon = palette(0x09275e, 0x0c4483, 0x075d9b, 0x0088ac, 0x03b9bd, 0x3ce4cd);
function prepareWater(state: BodyState) {
  const { x, z } = state;
  const jitter = state.phase / (2 * Math.PI) - 0.5;
  const drift = Math.sin(z * 0.29 + x * 0.07) * 1.74 + Math.sin(z * 0.5 - x * 0.2) * 0.48;
  const channel = z - Math.sin(x * 0.164) * 2.9 + x * 0.055;
  const breaking = sat(1 - sq(channel / 10));
  const shallow = Math.sin(0.12 * x + 0.09 * z) * 0.12 + Math.sin(x * 0.43 - z * 0.55) * 0.08;
  const calf = 1.7 * Math.sin(z * 0.39 + 1.35) + Math.sin(x * 0.38 - z * 0.27);
  state.phase = (x + z * 0.18 + drift) * 0.465 + 0.04 * jitter;
  state.amplitude = (1.02 + 3.55 * sq(breaking)) * (0.87 + calf * 0.095 + jitter * 0.078);
  state.variation = jitter;
  lagoon(0.35 + 0.14 * (z / 16) + 0.31 * breaking + shallow + 0.07 * jitter, state.color);
}

export function oceanHeight(state: BodyState, time: number): number {
  // A bulky swell and a short oversteepened leading face travelling to +X.
  const p = state.phase - time * 0.97;
  const chop = Math.sin(0.26 * state.x - 0.55 * state.z - time * 1.68);
  const ripple = Math.sin(1.23 * state.z + state.x * 0.95 - time * 1.34);
  const swell = 0.5 + 0.5 * Math.cos(p + 0.35 - 0.28 * Math.cos(p));
  const lip = sq(sq(swell));
  const whitecap = sat((swell - 0.9) * 10 + 0.2 * chop) * sat((ripple + state.variation - 0.18) * 1.25);
  const front = 0.43 * swell + 0.57 * lip + whitecap * 0.18;
  return 0.42 + state.amplitude * front + chop * 0.17 + ripple * 0.09 + 0.06 * state.variation;
}

export function oceanFoam(state: BodyState, time: number, height: number): number {
  const s = (height - 0.42) / state.amplitude;
  const mottling = Math.sin(state.x * 0.87 + state.z * 1.75 - time * 0.77);
  const crest = sat((s - 0.71 + 0.09 * mottling + state.variation * 0.16) * 4.84);
  const sparkle = sat((mottling + state.variation - 1.12) * 2.3);
  const deep = sat(state.amplitude - 1.18);
  return sat(0.24 * sat(s) + crest * (0.48 + 0.48 * deep) + 0.35 * sparkle);
}

// A face tint is shared by all nine tiles in every module. The volume stays
// indigo at the base even when a moving crest reaches almost pure white.
export function oceanGeometry(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const geometry = source.clone();
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    const t = sat(position.getY(i) + 0.5);
    const top = sat(normal.getY(i));
    colors.setXYZ(i, 0.055 + 0.20 * t + 0.83 * top, 0.18 + 0.58 * t + 0.32 * top, 0.58 + 0.39 * t + 0.12 * top);
  }
  geometry.setAttribute('color', colors);
  return geometry;
}

const sky = palette(0xffbd53, 0xff9240, 0xff574b, 0xde3466, 0x932668, 0x43215c);
const sea = palette(0x231c55, 0x452475, 0x722e84, 0xc53968, 0xff6c49);
const glint = palette(0xff5126, 0xff8e23, 0xffd152, 0xfff4b7);

// Broken brush strokes cut into stepped, coral-lit clouds on the upper shell.
// Each stroke has its own rise and underside instead of encircling the orb.
const strokes = [
  [-11.3, 6.25, 7.6, 1.22], [-9.7, 6.88, 4.1, 1.53], [-6.7, 6.66, 2.6, 0.94],
  [-4.9, 6.46, 3.4, 0.45], [-3.1, 5.7, 1.17, 0.22], [-0.86, 7.4, 1.4, 0.22],
  [10.2, 4.07, 6.9, 0.64], [11.8, 4.46, 3.31, 1.1], [7.3, 4.45, 3.12, 0.73],
  [5.44, 4.06, 3.2, 0.24], [6.2, 3.36, 1.11, 0.17], [-9.55, 2.72, 4.7, 0.29],
  [5.66, 9.33, 4.95, 0.57], [6.71, 9.58, 2.42, 0.96], [0.77, 9.04, 1.76, 0.18],
] as const;
const cream = new THREE.Color(0xfff7c9);
const ember = new THREE.Color(0xff9d30);
const darkCloud = new THREE.Color(0xb53864);
const cloudGlow = new THREE.Color(0xffb171);

function sunsetGlaze(b: BodyState, overhead = false): THREE.Color {
  const { x, z } = b;
  const h = overhead ? -z : b.baseY - 24.2;
  const u = overhead ? x : 0.993 * x - 0.117 * z;
  const depth = overhead ? b.baseY - 24.2 : 0.117 * x + 0.993 * z;
  // A mirrored horizon runs round the front and back of the spherical shell.
  const horizon = 0.42;
  const y = h - horizon;
  const radial = Math.hypot(u + 0.91, y - 1.07);
  const target = new THREE.Color();
  const trace = 0.5 + 0.5 * Math.sin(Math.floor(y * 3.125) * 7.47);
  const fleck = Math.sin(Math.floor(u * 0.91) * 1.83 + Math.floor(y * 3.125) * 2.61);
  if (y >= 0) {
    sky(y / 12.7 + trace * 0.035 + 0.013 * fleck, target);
    target.lerp(ember, 0.48 * sat(1 - radial / 9));
    if (radial < 3.86 && Math.abs(depth) > 1.3) target.copy(cream).multiplyScalar(1.87);
    for (const [a, c, width, thickness] of strokes) {
      const v = Math.abs((u - a) / width);
      if (v > 1) continue;
      const over = y - c + 0.035 * fleck;
      if (Math.abs(over) > thickness * (1 - v * v)) continue;
      const lower = sat(0.58 - over / thickness);
      target.lerpColors(darkCloud, cloudGlow, lower);
      break;
    }
  } else {
    sea((y + 13) / 13 + 0.062 * fleck, target);
    const width = 0.65 + 2.78 * trace + 0.57 * fleck + 0.075 * y;
    const gain = sat((width - Math.abs(u + 0.9 - (trace - 0.5) * 1.72)) * 1.21);
    if (gain > 0) target.lerp(glint(1 + 0.088 * y + 0.094 * fleck, new THREE.Color()), gain);
  }
  const coast = sat((Math.abs(u) - 3.16) / 8);
  if (coast > 0) {
    // Off-centre jagged ranges recede into the mist in three distinct planes.
    const ridge = 0.65 * Math.sin(u * 0.82 + 0.3) + 0.23 * Math.cos(u * 1.83) + 0.074 * Math.sin(u * 5.6);
    if (y <= coast * (2.75 + ridge) && y > -0.87) target.set(0xb44365);
    if (y <= coast * (1.8 - ridge) && y > -0.77 - 1.3 * coast) target.set(0x722962);
    if (y <= coast * (1.05 + ridge) - 0.56 && y > -0.51 - 3.25 * coast) target.set(0x371b48);
  }
  return target;
}

// Reuse the support cubes as a broken trail of sunlit wavelets. All their
// footprints still pass through the same subdivision and overhead scan.
function setReflection(b: BodyState, index: number, count: number, grid: number) {
  const row = Math.floor(index / 8);
  const t = 8 * row / count;
  const lane = (index % 8) - 3.5;
  const swing = Math.sin(row * 2.23);
  const x = lane * (0.35 + t * 0.13) + swing * (0.96 + 3 * t) - 0.92;
  const z = -6.8 + 20.3 * t + 0.19 * Math.sin(row * 4);
  b.x = 0.993 * x + 0.117 * z;
  b.z = 0.993 * z - 0.117 * x;
  b.baseY = 0.69 + 0.13 * Math.sin(row * 1.83);
  b.scaleY = 0.22;
  b.scaleX = 0.35;
  b.scaleZ = 0.27;
  b.column = Math.round(b.x * grid / 33 + (grid - 1) / 2);
  b.row = Math.round(b.z * grid / 33 + (grid - 1) / 2);
  b.motionLayer = 'sun';
  b.phase = row * 4.3;
  b.amplitude = 0.09;
  const weight = 0.91 - t * 0.51 + swing * 0.28 - Math.abs(lane) * 0.038;
  glint(weight, b.color).multiplyScalar(1.38);
}

export function refineLandscape(id: 'sunset' | 'ocean', bodies: BodyState[], gridSize = 33): void {
  if (id === 'ocean') {
    for (const body of bodies) prepareWater(body);
    return;
  }
  let supportCount = 0;
  for (const body of bodies) if (body.semantic === 'sun-support') supportCount++;
  let i = 0;
  for (const body of bodies) {
    if (body.semantic === 'sun-core') {
      // Meet the adjacent latitude row without widening the overhead silhouette.
      body.scaleY = 0.32;
      // The same shell carries two horizons on orthogonal facets. The
      // upper one meets the sunlit path across the water below it.
      body.studioColor = sunsetGlaze(body);
      body.color.copy(sunsetGlaze(body, true));
      body.baseY -= 9.55;
      // Close the internal equator under the shell, preserving the
      // stepped silhouette and avoiding pinholes between wavelets.
      if (body.part === 'sun-core-equatorial-fill') {
        body.scaleX = body.scaleZ = .33;
      }
    } else if (body.semantic === 'sun-support') {
      setReflection(body, i++, supportCount, gridSize);
    }
  }
}
