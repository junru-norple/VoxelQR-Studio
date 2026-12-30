import { seededRandom } from '../core/prng';

// Sculpture space: lateral, height, depth towards the close-up camera, radius.
// The armature, forks, empty spaces and weight of each spray are drawn here.
// All sampling is independent of the QR payload and current camera.
type Knot = [number, number, number, number];
type Crown = [number, number, number]; // spread, height and depth, in scene units
type Limb = [parent: number, path: Knot[], flowers?: Crown];
const limbs: Limb[] = [
  // The root collar turns towards the viewer and doubles back into the fork.
  [-1, [[0, 0.5, 0, 1.93], [-0.6, 1.7, 0.18, 1.52], [-0.93, 2.9, 0.31, 1.29], [-0.6, 4.1, 0.33, 1.16], [0.56, 5.55, 0, 1.18]]],
  [0, [[0.56, 5.55, 0, 1.17], [1.05, 6.72, -0.34, 1.13], [0.15, 8.3, -0.75, 0.94], [-1.64, 9.96, -1.12, 0.78], [-2.1, 11.62, -1.53, 0.66]]],
  // West. A heavy, near-horizontal flowering branch with a pendant tip.
  [0, [[-0.06, 4.8, 0.2, 0.9], [-1.4, 6.3, 0.26, 0.82], [-3.4, 7.46, 0.36, 0.68], [-6.05, 7.83, 0.44, 0.56], [-8.2, 9.34, 0.83, 0.42], [-10.52, 9.54, 1.23, 0.27], [-12.38, 9.95, 1.3, 0.17]], [3.5, 1.68, 3.34]],
  [2, [[-6, 7.84, 0.44, 0.43], [-7.04, 8.78, 1.6, 0.37], [-7.82, 10.61, 3.71, 0.23], [-8.9, 11.41, 5.7, 0.17]], [3.76, 2.26, 3.95]],
  [2, [[-8.17, 9.3, 0.83, 0.35], [-9.52, 11.45, -0.07, 0.32], [-10, 11.9, -2.47, 0.23], [-10.44, 13.47, -3.28, 0.16]], [4.32, 2.52, 3.85]],
  [2, [[-3.4, 7.46, 0.36, 0.4], [-4.13, 9.6, 0.5, 0.32], [-5.3, 10.9, -0.9, 0.24], [-5.73, 12.69, -1.21, 0.16]], [2.95, 1.72, 2.68]],
  // East. The near branch sweeps up with two broad windows under its arch.
  [1, [[1, 6.6, -0.34, 0.92], [2.91, 7.66, 0.12, 0.78], [4.51, 9.3, 1.2, 0.63], [5.1, 11.3, 1.77, 0.5], [6.58, 12.76, 1.53, 0.42], [9.12, 13.5, 1.23, 0.33], [10.39, 15.33, 0.32, 0.21]], [4.5, 2.63, 4.21]],
  [6, [[4.51, 9.3, 1.2, 0.47], [6.16, 9.98, 1.67, 0.33], [8.2, 9.82, 2.9, 0.29], [9.83, 10.27, 4.84, 0.21], [10.12, 11.93, 5.69, 0.17]], [3.81, 2.29, 3.4]],
  [6, [[5.1, 11.3, 1.77, 0.38], [4.74, 12.84, 3.5, 0.28], [3.4, 14, 4.16, 0.22], [3.21, 15.54, 5.07, 0.16]], [3.99, 2.36, 3.5]],
  [6, [[9.12, 13.5, 1.23, 0.29], [10.53, 13.59, 2.4, 0.23], [12, 12.73, 2.36, 0.17], [13.41, 12.49, 2.08, 0.15]], [2.21, 1.27, 2.34]],
  // Taller turning leader, with a second tier behind it.
  [1, [[-2.1, 11.62, -1.53, 0.66], [-1.71, 13.15, -1.15, 0.56], [0.62, 14.67, -1.18, 0.44], [1.56, 16.44, -0.94, 0.33], [1.01, 18.73, -1.45, 0.23], [2.17, 19.93, -2.02, 0.16]], [4.96, 2.78, 4.01]],
  [10, [[1.56, 16.44, -0.94, 0.37], [3.29, 17.2, -0.23, 0.28], [5, 16.99, -0.85, 0.19], [6.39, 18.46, -0.79, 0.16]], [3.39, 2.58, 3.12]],
  [10, [[-1.71, 13.15, -1.15, 0.45], [-3.42, 14.56, -0.9, 0.39], [-5.47, 14.92, 0.17, 0.29], [-6.95, 16.53, 0.88, 0.19]], [4.16, 2.31, 3.94]],
  [10, [[0.62, 14.67, -1.18, 0.33], [-0.6, 16.47, 0.74, 0.26], [-2.5, 17.7, 2.7, 0.21], [-3.62, 19.44, 2.9, 0.16]], [3.09, 1.94, 3.16]],
  // Branches going away from and towards the viewer. Also design the side view.
  [1, [[0.15, 8.3, -0.75, 0.7], [1.01, 9.62, -2.88, 0.62], [0.16, 11.4, -4.51, 0.55], [-2.04, 12.78, -5.19, 0.42], [-2.56, 14.67, -7.1, 0.34], [-4.7, 16.06, -9.19, 0.16]], [4.45, 2.58, 4.21]],
  [14, [[-2.04, 12.78, -5.19, 0.33], [-4.31, 13.39, -6.45, 0.29], [-7.23, 12.02, -7.59, 0.22], [-8.9, 12.9, -9.01, 0.17]], [3.65, 1.94, 3.49]],
  [14, [[0.16, 11.4, -4.51, 0.38], [1.21, 12.55, -7.22, 0.26], [1, 14.2, -9.4, 0.19], [2.1, 14.69, -10.43, 0.15]], [3.77, 2.36, 3.65]],
  [1, [[0.88, 6.8, -0.31, 0.64], [2.82, 7.16, -2.5, 0.54], [4.1, 8.51, -3.42, 0.44], [6.36, 9.8, -3.65, 0.38], [8.21, 10.74, -5.36, 0.28], [9.48, 11.08, -6.94, 0.17]], [4.44, 2.21, 4.2]],
  [17, [[4.1, 8.51, -3.42, 0.39], [4.86, 10.92, -5.04, 0.32], [4.55, 13.61, -5.94, 0.25], [5.84, 16.41, -6.84, 0.16]], [4.01, 2.49, 3.86]],
  [1, [[-1.64, 9.96, -1.12, 0.55], [-2.68, 10.22, 1.49, 0.44], [-2.53, 11.35, 3.53, 0.36], [-3.03, 12.67, 5.8, 0.29], [-3.92, 13.06, 8.97, 0.23], [-4.2, 15.64, 10.77, 0.16]], [4.07, 2.27, 3.42]],
  [19, [[-3.03, 12.67, 5.8, 0.29], [-4.53, 13.36, 7.27, 0.22], [-6.43, 12.62, 9.12, 0.17], [-8.24, 13.31, 9.75, 0.15]], [2.9, 1.56, 2.94]],
  [6, [[2.91, 7.66, 0.12, 0.5], [2.21, 8.28, 2.49, 0.45], [2.32, 9.69, 4.52, 0.34], [3.51, 10.18, 6.18, 0.29], [4.69, 9.85, 8.45, 0.23], [6.97, 11.82, 10.43, 0.15]], [3.95, 1.98, 3.57]],
  [21, [[2.32, 9.69, 4.52, 0.32], [1.5, 11.52, 6.08, 0.22], [0.75, 11.84, 7.95, 0.2], [1.94, 14.1, 9.02, 0.16]], [2.79, 1.38, 2.82]],
];

type Point = [number, number, number];
interface Cell {
  i: number; j: number; k: number;
  limb: number;
  bloom: boolean;
  light: number;
  grain: number;
}
export interface SakuraCube {
  x: number; y: number; z: number; color: string; edge: number; rotation: number;
  parent: string | null; part: string; depth: number; group: number;
  type: 'trunk' | 'branch' | 'canopy';
}
const STEP = 0.36;
const key = (i: number, j: number, k: number) => (j * 128 + k + 64) * 128 + i + 64;
const axes = [1, -1, 128, -128, 16384, -16384];
const C = Math.cos(0.52), S = Math.sin(0.52);
const world = ([u, y, d]: number[]): Point => {
  const turn = Math.min(1, Math.max(0, (y - 3) / 8));
  return [u * C + d * S - 1.05 * turn, y + 1.95 * turn, d * C - u * S];
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ramp = (colors: string[], v: number) => colors[Math.round(clamp(v) * (colors.length - 1))];
const flowers = ['#7e335e', '#9b3962', '#b94370', '#cd507b', '#da648b', '#e27697', '#ee8ba5',
  '#fa9cae', '#ffadbb', '#ffbfc7', '#ffd0d3', '#ffe1dd', '#ffede7', '#fff3e8'];
const wood = ['#392538', '#503140', '#60363c', '#75413e', '#844a3d', '#955841', '#a3664b',
  '#ad7253', '#c18b65', '#d29d77'];

// Keep the miniature silhouette fixed. A separate stream controls the
// surface of the blossom so it cannot change any knot or cluster.
function addBloom(target: SakuraCube[], host: SakuraCube, normal: Point,
  rand: () => number, shade: number): void {
  const [nx, ny, nz] = normal;
  const horizontal = Math.hypot(nx, nz);
  const ux = horizontal ? nz / horizontal : 1;
  const uz = horizontal ? -nx / horizontal : 0;
  const vx = ny * uz, vy = nz * ux - nx * uz, vz = -ny * ux;
  const start = rand() * Math.PI;
  const size = 0.88 + 0.2 * rand();
  const cool = rand() < 0.32;
  function block(u: number, v: number, h: number, edge: number, color: string, rotation: number) {
    target.push({ ...host,
      x: host.x + ux * u + vx * v + nx * h,
      y: host.y + vy * v + ny * h,
      z: host.z + uz * u + vz * v + nz * h,
      rotation, edge, color,
    });
  }
  // Cupped petals, in pairs of voxels, with a darker throat and sunlit tips.
  for (let p = 0; p < 5; p++) {
    const angle = start + p * Math.PI * 0.4;
    const a = Math.cos(angle), b = Math.sin(angle);
    const radius = size * (0.374 + 0.03 * rand());
    const tip = shade < 0.32 ? '#ffc5d8' : cool ? '#ffe0ee' : p % 2 ? '#fff8e9' : '#fff3ee';
    const throat = cool ? '#f786b1' : '#ffadba';
    block(a * radius * 0.5, b * radius * 0.5, 0.281, 0.284 * size, throat, angle);
    block(a * radius, b * radius, 0.362 + rand() * 0.054, 0.327 * size, tip, angle);
  }
  block(0, 0, 0.297, 0.292 * size, '#d45377', start);
  block(0, 0, 0.485, 0.175 * size, '#ffd16c', start);
}

let sculpture: readonly SakuraCube[] | undefined;

// Each payload remaps the same immutable art to a new logical grid.
export function sculptSakura(): readonly SakuraCube[] {
  return sculpture ??= buildSculpture();
}

function buildSculpture(): SakuraCube[] {
  const random = seededRandom(7739);
  const voxels = new Map<number, Cell>();

  function stem(id: number, path: Knot[]) {
    for (let n = 1; n < path.length; n++) {
      const from = path[n - 1], to = path[n];
      const [x, y, z] = world(from), [tx, ty, tz] = world(to);
      const steps = Math.ceil(Math.hypot(tx - x, ty - y, tz - z) / 0.17);
      let previous: Point | undefined;
      for (let m = 0; m <= steps; m++) {
        const t = m / steps, cx = mix(x, tx, t), cy = mix(y, ty, t), cz = mix(z, tz, t);
        const r = mix(from[3], to[3], t);
        const span = Math.ceil(r / STEP);
        const u = Math.round(cx / STEP), v = Math.round(cy / STEP), w = Math.round(cz / STEP);
        // On a diagonal thin twig, successive samples may touch only at a
        // corner. Fill a face-connected path between their rounded centres.
        if (previous) {
          const next: Point = [u, v, w];
          for (const axis of [1, 0, 2] as const) {
            previous[axis] = next[axis];
            const [i, j, k] = previous;
            const index = key(i, j, k);
            if (j >= 1 && (!voxels.has(index) || voxels.get(index)?.bloom)) {
              voxels.set(index, { i, j, k, limb: id, bloom: false, light: 0, grain: 0 });
            }
          }
        }
        previous = [u, v, w];
        for (let j = Math.max(1, v - span); j <= v + span; j++) {
          for (let i = u - span; i <= u + span; i++) for (let k = w - span; k <= w + span; k++) {
            const a = i * STEP - cx, b = j * STEP - cy, c = k * STEP - cz;
            const angle = Math.atan2(c, a);
            const groove = Math.sin(7 * angle + cy * 0.84) * 0.07 + Math.sin(angle * 3 - cy * 0.54) * 0.07;
            const dist = Math.hypot(a, b, c);
            if (dist > Math.max(0.235, r * (1 + groove)) && (i !== u || j !== v || k !== w)) continue;
            const index = key(i, j, k);
            const old = voxels.get(index);
            if (old && !old.bloom && old.grain >= dist / r) continue;
            voxels.set(index, { i, j, k, limb: id, bloom: false, light: (-a + 1.1 * b + c) / (1.8 * r), grain: dist / r });
          }
        }
      }
    }
  }
  // Each buttress tapers into the QR base rather than a solid pedestal.
  for (let b = 0; b < 8; b++) {
    const a = b * 2.4, r = 3 + random() * 1.78;
    stem(0, [[-0.82, 2.7, 0.23, 0.85], [Math.cos(a) * 1.72 - 0.44, 0.91, Math.sin(a) * 1.7, 0.64],
    [Math.cos(a + 0.18) * r * 0.74, 0.52, Math.sin(a + 0.18) * r * 0.74, 0.41], [Math.cos(a) * r, 0.3, Math.sin(a) * r, 0.18]]);
  }
  limbs.forEach(([, path], n) => stem(n, path));

  // A scalloped volume, with a skirt of small sprays, replaces both sheet surfaces.
  function tuft(id: number, center: Point, size: Crown, lean: number, tint: number) {
    const [x, y, z] = world(center), [rx, ry, rz] = size;
    const span = Math.ceil(Math.max(rx, rz) * 1.22 / STEP);
    const u = Math.round(x / STEP), v = Math.round(y / STEP), w = Math.round(z / STEP);
    const up = Math.ceil((ry * 1.2 + Math.abs(lean) * rx) / STEP);
    for (let i = u - span; i <= u + span; i++) for (let k = w - span; k <= w + span; k++) {
      if (Math.max(Math.abs(i), Math.abs(k)) > 43) continue;
      const dx = i * STEP - x, dz = k * STEP - z;
      const a = (dx * C - dz * S) / rx, c = (dx * S + dz * C) / rz;
      if (a * a + c * c > 1.32) continue;
      for (let j = v - up; j <= v + up; j++) {
        const b = (j * STEP - y - lean * rx * a) / ry;
        const d = a * a + b * b + c * c;
        if (d > 1.32) continue;
        const floret = Math.sin(i * 0.63 + j * 0.39) * Math.cos(k * 0.84 - j * 0.38) + 0.54 * Math.cos(i * 1.77 + j * 0.81 + k * 1.36);
        if (d > 0.97 + floret * 0.17 + random() * 0.19) continue;
        const index = key(i, j, k);
        const localLight = 0.27 * b - 0.134 * a + 0.06 * c;
        const prev = voxels.get(index);
        if (prev && (!prev.bloom || prev.light > localLight + tint)) continue;
        voxels.set(index, { i, j, k, limb: id, bloom: true, light: localLight + tint, grain: floret });
      }
    }
  }
  function sizeAt(id: number, [rx, ry, rz]: Crown): Crown {
    const open = id === 5 || id === 22 || id === 9 ? 0.48 : id >= 19 || id === 7 ? 0.62 : 0.781;
    return [rx * open, ry * open * 0.92, rz * open];
  }
  limbs.forEach(([, path, shape], id) => {
    if (!shape) return;
    const [x, y, z] = path[path.length - 1];
    const [rx, ry, rz] = sizeAt(id, shape);
    const lean = 0.18 * Math.sin(id * 1.32);
    const tint = (random() - 0.5) * 0.14;
    tuft(id, [x, y, z], [rx * 0.91, ry * 0.83, rz * 0.91], lean, tint);
    const count = Math.round((rx + rz) * 2.35);
    for (let n = 0; n < count; n++) {
      const az = n * 2.4 + id, a = Math.cos(az), b = Math.sin(az);
      const elevation = n % 3 === 1 ? 0.72 : (random() - 0.56) * 0.96;
      const r = 0.82 - elevation * elevation * 0.62 + random() * 0.13;
      const s = (0.34 + random() * 0.65) * Math.min(1, rx / 2);
      const dx = rx * a * r;
      const center: Point = [x + dx, y + elevation * ry + lean * dx, z + rz * b * r];
      tuft(id, center, [s * 1.28, s * 0.89, s * 1.1], lean, tint + (random() - 0.48) * 0.17);
    }
  });

  // Slender upturned shoots and small hanging clusters break the skyline.
  limbs.forEach(([, path, shape], id) => {
    if (!shape) return;
    const [x, y, z] = path[path.length - 1], [rx, ry, rz] = sizeAt(id, shape);
    for (let n = 0; n < (rx < 2 ? 2 : 4); n++) {
      const a = id * 1.13 + n * 2.4;
      const dx = Math.cos(a) * rx, dz = Math.sin(a) * rz;
      const h = n % 2 === 0 ? -0.91 : 0.53;
      const reach = 0.88 + random() * 0.35;
      const tip: Knot = [x + dx * reach, y + ry * h, z + dz * reach, 0.12];
      stem(id, [[x, y, z, 0.18], [x + dx * 0.71, y + ry * h * 0.45, z + dz * 0.71, 0.15], tip]);
      tuft(id, [tip[0], tip[1] + 0.15, tip[2]], [0.58, 0.54, 0.57], 0.06, 0.1);
      if (n % 2 === 0) {
        for (let j = 0; j < (id % 3) + 1; j++) {
          const offset = 0.115 + random() * 0.12;
          tuft(id, [tip[0] + Math.cos(a) * offset, tip[1] - 0.42 * j, tip[2] + Math.sin(a) * offset],
            [0.39 - j * 0.072, 0.38 - j * 0.06, 0.38 - j * 0.07], 0, -0.04);
        }
      }
    }
  });

  // Walk outwards from the root before shell extraction, rejecting isolated
  // samples at the edge of the density field. Twigs stay visible without flowers.
  const root = key(0, 1, 0);
  const attached = new Set<number>([root]);
  for (const point of attached) {
    for (const direction of axes) {
      const next = point + direction;
      if (voxels.has(next)) attached.add(next);
    }
  }
  const result: SakuraCube[] = [];
  const floral = seededRandom(3018);
  const blossoms = new Set<number>();
  // Shade in object space so the highlights belong to the bouquet as it sways.
  // Discard enclosed cells. Contact and sky visibility are sampled only at build time.
  for (const [index, cell] of voxels) {
    if (!attached.has(index)) continue;
    const { i, j, k, bloom, limb, light, grain } = cell;
    const near = axes.reduce((sum, dir) => sum + Number(voxels.has(index + dir)), 0);
    if (near === 6 && (bloom || axes.every(dir => !voxels.get(index + dir)?.bloom))) continue;

    const x = i * STEP, y = j * STEP, z = k * STEP;
    const sky = Number(voxels.has(key(i, j + 3, k))) + Number(voxels.has(key(i - 2, j + 5, k + 3)))
      + Number(voxels.has(key(i + 2, j + 8, k))) + Number(voxels.has(key(i - 6, j + 10, k + 6)));
    const parent = limbs[limb][0];
    const depth = bloom ? 3 : limb < 2 ? 0 : parent < 2 ? 1 : 2;
    const patches = Math.sin(i * 0.54 + j * 0.63) * Math.cos(k * 0.56 - j * 0.39);
    const fleck = random();
    // Soft sky occlusion and correlated colour around the edge of each tuft.
    const shelter = axes.reduce((sum, dir) => sum + Number(voxels.has(index + dir * 2)), 0);
    const rim = Math.max(0, 4 - shelter) * 0.032;
    const pink = 0.465 + light * 0.93 + grain * 0.056 + patches * 0.085 + (j - 40) * 0.003
      + (3 - near) * 0.033 + rim - sky * 0.052 + (fleck - 0.5) * 0.104;
    const streak = Math.sin(4.5 * Math.atan2(z - 0.3, x + 0.65) + y * 0.53);
    const lenticel = Math.sin(j * 2.69 + Math.floor(k * 0.27) + i * 0.2) > 0.91;
    const bark = 0.51 + light * 0.24 + streak * 0.085 + 0.042 * Math.cos(1.4 * i + k * 1.9 + y)
      + (3 - near) * 0.056 + (fleck - 0.5) * 0.085 - sky * 0.028
      + (lenticel && y < 10 && near <= 4 ? 0.115 : 0);
    const edge = bloom ? 0.36 * (1 - Math.max(0, 3 - near) * 0.072 * random()) : 0.36;
    result.push({
      x, y, z, edge, group: limb, depth, type: bloom ? 'canopy' : depth ? 'branch' : 'trunk',
      part: (bloom ? 'flowers-' : 'bough-') + limb,
      parent: bloom ? 'bough-' + limb : parent < 0 ? null : 'bough-' + parent,
      color: bloom ? ramp(flowers, pink) : ramp(wood, bark),
      rotation: bloom ? (random() - 0.5) * 0.36 : 0.04 * Math.sin(0.43 * j)
    });
    if (!bloom || near < 2 || near > 4 || pink < 0.16 || floral() > 0.045) continue;
    // Grow on exposed contours in all directions. A surface normal averaged
    // over two cells avoids rows of parallel flowers along a voxel face.
    const normal: Point = [0, 0, 0];
    for (const [axis, stride] of [1, 16384, 128].entries()) {
      for (const sign of [-1, 1]) {
        if (!voxels.has(index + sign * stride)) normal[axis] += sign * 1.7;
        if (!voxels.has(index + sign * stride * 2)) normal[axis] += sign;
      }
    }
    const length = Math.hypot(...normal);
    if (length < 1 || normal[1] < -0.83 * length) continue;
    if (axes.some(dir => blossoms.has(index + dir) || blossoms.has(index + dir * 2))) continue;
    blossoms.add(index);
    const host = result[result.length - 1];
    addBloom(result, host, [normal[0] / length, normal[1] / length, normal[2] / length], floral, pink);
  }
  return result;
}
