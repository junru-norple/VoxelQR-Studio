import { seededRandom } from '../core/prng';
import type { SakuraCube } from './sakura';

type Species = 'summer' | 'maple' | 'ginkgo' | 'snow';
type Point = [number, number, number];
type Knot = [number, number, number, number];
type Spray = [number, number, number, number, number, number];
type Arm = [number, Point, Point, ...Spray[]];
type Plan = { leader: Knot[]; arms: Arm[] };

// Coordinates in the artist's elevation: right, up, towards the viewer.
// Each arm names a point on the leader, two bends, then the individual
// terminal sprays (centre and three radii). The ends also drive the twigs.
const summer: Plan = {
  leader: [[0, .42, 0, 2.08], [.53, 2.6, .1, 1.68], [.22, 4.74, -.13, 1.54], [-.71, 6.78, .2, 1.45], [-.39, 8.4, .35, 1.25], [.9, 10.27, .42, .98], [.65, 12.55, -.62, .84], [1.8, 15.13, -1.2, .67]],
  arms: [
    [2, [-1.78, 6.5, .27], [-4.8, 7.6, 1.17], [-10.24, 11.79, 1.32, 4.3, 2.43, 4.15], [-7.53, 12.96, 6.2, 4.48, 2.63, 3.35], [-6.25, 14.56, 1.62, 3.74, 3.3, 3.22]],
    [3, [1.6, 7.5, 1.3], [4.43, 8.67, 1.23], [9.88, 12.7, 2.82, 4.9, 2.84, 4.4], [7.68, 15.1, -.88, 4.71, 3.27, 4], [5.14, 11.97, 7.53, 3.8, 2.01, 3.82]],
    [4, [-2.8, 9.9, -1.38], [-4.33, 11.62, -4.37], [-9.12, 14.66, -5.93, 4.25, 2.7, 3.54], [-4.21, 16.88, -8.43, 4.92, 3.74, 3.78], [-6.18, 17.32, -1.87, 4.9, 3, 4.12]],
    [5, [2.1, 11.3, -2.12], [3.73, 13.27, -5.22], [7.56, 14.33, -6.66, 4.07, 3.37, 3.88], [2.11, 16.94, -8.91, 4.21, 3.24, 3.71]],
    [5, [.33, 11.59, 3.26], [-.96, 12.53, 5.38], [-2.84, 14.26, 8.72, 4.2, 2.68, 3.62], [1.4, 16.18, 6.4, 4.42, 3.64, 4.11]],
    [7, [1.62, 16.4, -.35], [.34, 17.16, .6], [-1.95, 19.64, 1.01, 4.7, 3.27, 4.73], [3.27, 18.6, -2.11, 4.83, 3.42, 4.51]]
  ]
};
const maple: Plan = {
  leader: [[0, .52, 0, 1.77], [.94, 2.7, .19, 1.28], [1.38, 4.17, .6, 1.1], [.29, 6.7, .1, 1.04], [-1.91, 8.47, -.45, 1.03], [-2.68, 10.4, -.36, .86], [-1.91, 12.25, -.25, .74], [-.27, 14.21, .45, .61], [-1.33, 16.8, 1.21, .48]],
  arms: [
    [2, [.27, 6.9, .55], [-3.3, 8.17, 2.52], [-8.63, 11.56, 7.51, 3.86, 2.05, 3.9], [-5.22, 10.02, 5.48, 2.58, 1.76, 2.45]],
    [3, [2.31, 8.08, .43], [5.57, 8.55, 1.76], [9.98, 10.56, 3.88, 3.37, 1.7, 3.45], [7.59, 13.48, 1.96, 3.96, 2.8, 3.87], [3.46, 12.47, 7.49, 3.57, 2.09, 4.09]],
    [4, [-4.97, 9.54, -.22], [-8.34, 10.52, -1.65], [-13.14, 12.83, -2.61, 3.38, 1.89, 3.65], [-10.67, 14.8, 1.25, 4.04, 2.05, 3.48], [-10.26, 16.24, -6.92, 4.36, 2.03, 3.85]],
    [5, [-2.42, 12.11, -3.23], [-3.41, 13.32, -5.49], [-6.81, 17.2, -9.69, 4.15, 2.23, 3.35], [-1.35, 15.96, -10.5, 3.92, 2.62, 3.89]],
    [6, [.42, 12.72, -2.87], [3.82, 14.6, -4.99], [6.89, 14.27, -8.45, 3.69, 1.84, 3.08], [4.27, 17.66, -4.31, 3.39, 2.11, 3.67], [9.72, 13.64, -3.34, 3.03, 1.86, 3.86]],
    [7, [.02, 15.52, 3.08], [-1.9, 16.05, 5.78], [-3.56, 17.76, 8.9, 4.21, 2.49, 4.35], [1.83, 16.9, 5.42, 3.44, 2.17, 3.69]],
    [8, [-3.36, 17.95, .51], [-4.95, 18.3, -1.55], [-8.09, 18.57, -1.77, 4.02, 2.4, 4.31], [-4.69, 20.91, 1.52, 3.83, 2.35, 4.02], [-.4, 19.59, -3.66, 4.17, 2.59, 3.73]]
  ]
};
const ginkgo: Plan = {
  leader: [[0, .5, 0, 1.77], [-.74, 3.23, .2, 1.47], [-.56, 5.17, .6, 1.22], [.33, 7.7, .27, 1.18], [.93, 9.84, -.23, 1.12], [.22, 12, -.47, .92], [-.4, 14.61, .41, .82], [.23, 17.24, .73, .68], [.73, 20.3, .2, .55]],
  arms: [
    [2, [-2.57, 8.12, .57], [-4.06, 10.52, 1.87], [-9.92, 15.14, 3.92, 3.41, 4.22, 3.68], [-6.25, 12.8, 6.84, 3.36, 3.32, 3.73], [-8.29, 18.21, -.61, 3.39, 3.48, 3.62]],
    [3, [2.93, 9.72, .47], [5.56, 12.44, 1.84], [9.56, 16.19, 3.06, 3.47, 4.23, 3.8], [7.91, 19.74, -1.42, 3.2, 3.63, 3.98]],
    [3, [.22, 9.42, -2.06], [-2.74, 11.58, -4.79], [-6.46, 14.36, -7.63, 3.56, 3.67, 3.83], [-3.12, 17.14, -10.4, 3.73, 3.83, 3.8], [-1.64, 19.71, -5.93, 3.68, 4.27, 3.62]],
    [4, [2.47, 11.23, -3.5], [3.47, 13.27, -5.77], [4.42, 15.39, -9.66, 4, 3.64, 4.45], [8.03, 14.47, -5.6, 3.7, 3.89, 3.65]],
    [4, [1.42, 11.6, 3.28], [2.6, 13.08, 6.8], [5.26, 16.68, 8.81, 3.5, 4.17, 3.91], [.25, 14.39, 10.38, 3.83, 3.67, 3.89]],
    [5, [-1.8, 14.24, 2.6], [-2.95, 16.33, 4.04], [-3.35, 19.07, 7.66, 3.78, 4.21, 3.96], [-4.74, 21.57, 2.91, 3.39, 3.74, 3.54]],
    [6, [-2, 16.51, -2.34], [-3.54, 18.52, -3.52], [-5.12, 21.54, -3.77, 3.32, 3.95, 3.71], [-7.1, 19.77, -6.43, 2.89, 3.34, 3.52]],
    [8, [1.1, 21.16, -.21], [1.41, 22.07, 1.1], [3.32, 21.49, 3.99, 3.23, 3.91, 3.5], [.49, 23.16, -.17, 3.26, 4.1, 3.41], [3.98, 20.78, -4.83, 3.35, 3.82, 3.45]]
  ]
};

const palettes = {
  summer: ['#0b393b', '#0e5044', '#14704b', '#228754', '#449d50', '#68b952', '#83cf52', '#acdf68', '#d3ee7c', '#eef6a3'],
  maple: ['#5e1936', '#8c1932', '#b3242a', '#d0311e', '#f04111', '#ff5a13', '#ff7221', '#ff8b27', '#ffa735', '#ffce63'],
  ginkgo: ['#8d4126', '#b45e19', '#ce7510', '#e5890a', '#f5a609', '#ffbe0f', '#ffd126', '#ffe045', '#ffec7f', '#fff6ae'],
  snow: ['#072839', '#0c3950', '#124a5d', '#156366', '#267b77', '#3c988f', '#6eb3ad', '#a8dad3'],
  frost: ['#4a759e', '#6798c4', '#8fb9d9', '#afdaef', '#cae8f8', '#ddf3ff', '#eefaff', '#fffdfc'],
  bark: ['#331d28', '#482732', '#5e342d', '#733d31', '#864c39', '#a36441', '#b97d51', '#cf9465', '#dea671']
};
const pick = (palette: string[], shade: number) => palette[Math.round(Math.min(1, Math.max(0, shade)) * (palette.length - 1))];
const sin = Math.sin, cos = Math.cos;
const step = .36;
const key = (i: number, j: number, k: number) => 16384 * j + 128 * (k + 64) + i + 64;
const neighbors = [1, -1, 128, -128, 16384, -16384];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const shift = (p: Point, angle: number, radius: number, height: number): Point => [p[0] + cos(angle) * radius, p[1] + height, p[2] + sin(angle) * radius];
const point = (p: number[]): Point => [p[0], p[1], p[2]];
const radii: Record<Species, [number, number]> = { summer: [.92, .905], maple: [.88, .87], ginkgo: [.807, 1.015], snow: [1, 1] };
const gallery: Partial<Record<Species, readonly SakuraCube[]>> = {};
export function sculptSeasonal(id: Species): readonly SakuraCube[] {
  return gallery[id] ??= sculpt(id);
}

interface Cell {
  i: number; j: number; k: number;
  branch: number; cluster: number; light: number; texture: number;
}

function sculpt(id: Species) {
  const rng = seededRandom({ summer: 221, maple: 583, ginkgo: 927, snow: 812 }[id]);
  const cells = new Map<number, Cell>();
  const [sx, sz] = radii[id], C = cos(.52), S = sin(.52);
  const world = ([u, y, d]: number[]): Point => [(u * C + d * S) * sx, y, (d * C - u * S) * sz];
  const hierarchy: { depth: number; parent: number }[] = [];
  const blades: { id: number; limb: number; center: Point; r: Point; slope: number; angle: number; tint: number }[] = [];
  function stem(parent: number, depth: number, path: Knot[]) {
    const branch = hierarchy.push({ depth, parent }) - 1;
    for (let n = 1; n < path.length; n++) {
      const from = path[n - 1], to = path[n];
      const [x, y, z] = world(from), [a, b, c] = world(to);
      const count = Math.ceil(Math.hypot(a - x, b - y, c - z) / .15);
      let prev: Point | undefined;
      for (let m = 0; m <= count; m++) {
        const t = m / count, cx = mix(x, a, t), cy = mix(y, b, t), cz = mix(z, c, t), r = mix(from[3], to[3], t);
        const u = Math.round(cx / step), v = Math.round(cy / step), w = Math.round(cz / step);
        if (prev) {
          const target = [u, v, w];
          for (const axis of [0, 2, 1]) {
            prev[axis] = target[axis];
            const [i, j, k] = prev, index = key(i, j, k);
            if (j > 0 && !cells.has(index)) cells.set(index, { i, j, k, branch, cluster: -1, light: 0, texture: 0 });
          }
        }
        prev = [u, v, w];
        const span = Math.ceil(r / step);
        for (let i = u - span; i <= u + span; i++) for (let j = Math.max(1, v - span); j <= v + span; j++) for (let k = w - span; k <= w + span; k++) {
          const dx = i * step - cx, dy = j * step - cy, dz = k * step - cz;
          const grain = sin(Math.atan2(dz, dx) * 7 + cy * .38);
          const d = Math.hypot(dx, dy, dz);
          if (d > Math.max(.23, r * (1 + grain * .11))) continue;
          const index = key(i, j, k);
          const old = cells.get(index);
          if (!old || old.texture < d / r) cells.set(index, { i, j, k, branch, cluster: -1, light: (-dx + dy + dz) * .56 / r, texture: d / r });
        }
      }
    }
    return branch;
  }

  function tuft(limb: number, center: Point, r: Point, slope: number, angle: number, tint: number) {
    blades.push({ id: blades.length, limb, center, r, slope, angle, tint });
  }
  function roots() {
    for (let n = 0; n < 8; n++) {
      const a = n * 2.4, r = 2.5 + rng() * 2;
      stem(0, 0, [[0, 2, 0, .96], [cos(a) * 1.65, .95, sin(a) * 1.65, .63], [cos(a + .2) * r * .78, .52, sin(a + .2) * r * .78, .41], [cos(a) * r, .3, sin(a) * r, .16]]);
    }
  }
  function broadleaf(plan: Plan) {
    const fan = id === 'ginkgo', red = id === 'maple';
    const { leader, arms } = plan;
    stem(-1, 0, leader.slice(0, 3)); stem(0, 0, leader.slice(2));
    roots();
    for (const [start, bend, end, ...sprays] of arms) {
      const arm = stem(1, 1, [[...point(leader[start]), fan ? .62 : .81], [...bend, fan ? .49 : .64], [...end, .46]]);
      for (const [u, h, d, ru, rh, rd] of sprays) {
        const center: Point = [u, h, d], a = Math.atan2(d - end[2], u - end[0]);
        const mid: Point = [mix(end[0], u, .62) + sin(a) * .62, mix(end[1], h, .5) + (rng() - .5) * .92, mix(end[2], d, .62) - cos(a) * .62];
        const branch = stem(arm, 2, [[...end, .435], [...mid, .325], [...center, .17]]);
        const tint = (rng() - .5) * .28 + (red ? -.05 : 0);
        const lean = red ? (u < 0 ? .19 : -.14) : fan ? u * .034 : .035;
        tuft(branch, center, [ru * .85, rh * .83, rd * .83], lean, 0, tint);
        for (let n = 0; n < 11; n++) {
          const b = n * 2.4 + branch * .48, up = n % 3 === 1 ? .55 + rng() * .21 : (rng() - .53) * .88;
          const pull = (.65 + rng() * .26) * (1 - up * up * .52) * (fan ? 1 + up * .19 : 1);
          const du = ru * cos(b) * pull;
          const bud: Point = [u + du, h + up * rh + lean * du, d + rd * sin(b) * pull];
          const r = .8 + rng() * .66;
          tuft(branch, bud, [r * 1.25, r * (fan ? 1.63 : red ? .76 : 1.07), r], lean, b, tint + (rng() - .5) * .2);
          if (n % 3 === 0) {
            const tip = shift(bud, b, fan ? .68 : 1.11, fan ? 1.33 : red ? -.35 : .23);
            const twig = stem(arm, 2, [[...center, .2], [...bud, .16], [...tip, .11]]);
            tuft(twig, tip, [.72, fan ? .83 : .56, .61], lean, b, tint + .16);
          }
        }
      }
    }
  }
  function pine() {
    const lead: Knot[] = [[0, .4, 0, 1.59], [-.34, 3.26, .1, 1.25], [.13, 8.33, .2, 1], [.23, 14.44, -.05, .77], [-.24, 22, -.12, .4], [0, 27.3, 0, .16]];
    stem(-1, 0, lead.slice(0, 3)); stem(0, 0, lead.slice(2));
    roots();
    // Uneven whorls with arched leading tips. Each spray has paired
    // lateral branchlets, sagging at the base and curling up at the tips.
    const whorls = [[8.3, 11.9, 9, .16], [12.35, 10.53, 8, .47], [16.6, 8.82, 7, .09], [20, 6.82, 6, .46], [23, 4.28, 5, .8], [25.3, 2.43, 4, .08]];
    for (const [height, reach, count, angle] of whorls) {
      for (let n = 0; n < count; n++) {
        const a = angle + n * 2 * Math.PI / count + rng() * .13;
        const length = reach * (.91 + rng() * .19);
        const anchor: Point = [0, height + (rng() - .5) * 1.3, 0];
        const b = shift(anchor, a, length * .32, -length * .06);
        const c = shift(anchor, a + .05, length * .81, -length * .26);
        const end = shift(anchor, a + .09, length, -length * .23);
        const branch = stem(1, 1, [[...anchor, .5], [...b, .36], [...c, .22], [...end, .15]]);
        const size = .5 + length * .062;
        tuft(branch, end, [1.56 * size, .92 * size, 1.12 * size], .13, a, 0);
        for (const t of [.34, .54, .76]) {
          const origin = shift(anchor, a + .07 * t, length * t, -length * (.41 * t - .07));
          tuft(branch, origin, [2 * size, 1.11 * size, 1.4 * size], -.38, a, .02);
          for (const sign of [-1, 1]) {
            const angle = a + sign * (1.12 - t * .54);
            const l = length * (.33 - .13 * t);
            const tip = shift(origin, angle, l, -.36 * l);
            const twig = stem(branch, 2, [[...origin, .24], [...shift(origin, angle, .71 * l, -.46 * l), .19], [...tip, .13]]);
            const heart = shift(origin, angle, l * .61, -.22 * l);
            tuft(twig, heart, [l * .55 + size * .45, .87 * size, 1.08 * size], -.29, angle, (rng() - .53) * .18);
            tuft(twig, tip, [size * .8, .63 * size, .68 * size], .22, angle, .1);
          }
        }
      }
    }
    tuft(1, [0, 26.14, 0], [1.28, 2.46, 1.28], 0, 0, .06);
  }
  if (id === 'snow') pine(); else broadleaf({ summer, maple, ginkgo }[id]);

  for (const { id: cluster, limb: branch, center, r, slope, angle, tint } of blades) {
    const [x, y, z] = world(center), [rx, ry, rz] = r;
    const radius = Math.max(rx, rz);
    const span = Math.ceil(radius * 1.2 / step);
    const tall = Math.ceil((ry * 1.2 + radius * Math.abs(slope)) / step);
    const u = Math.round(x / step), v = Math.round(y / step), w = Math.round(z / step);
    const ca = cos(angle - .52), sa = sin(angle - .52);
    for (let i = u - span; i <= u + span; i++) for (let k = w - span; k <= w + span; k++) {
      if (Math.max(Math.abs(i), Math.abs(k)) > 43) continue;
      const dx = i * step - x, dz = k * step - z;
      const along = dx * ca + dz * sa, across = dz * ca - dx * sa;
      const a = along / rx, c = across / rz;
      if (a * a + c * c > 1.35) continue;
      for (let j = v - tall; j <= v + tall; j++) {
        const b = (j * step - y - slope * along) / ry;
        const noise = sin(i * .93 + j * .73) * cos(k * .76 - j * .85) + .42 * sin(k * 1.83 - i * .92);
        const width = id === 'ginkgo' ? 1 + b * .34 : 1;
        const d = (a * a + c * c) / width + b * b;
        if (Math.abs(b) > 1.22 || d > 1 + noise * .16 + rng() * .14) continue;
        const index = key(i, j, k), prev = cells.get(index);
        const light = .31 * b - .16 * dx / radius + .085 * dz / radius + tint;
        if (prev && (prev.cluster < 0 || prev.light > light)) continue;
        cells.set(index, { i, j, k, branch, cluster, light, texture: noise });
      }
    }
  }
  const attached = new Set<number>([key(0, 1, 0)]);
  for (const ix of attached) for (const d of neighbors) {
    if (cells.has(ix + d)) attached.add(ix + d);
  }
  const cubes: SakuraCube[] = [];
  for (const [ix, cell] of cells) {
    if (!attached.has(ix)) continue;
    const { i, j, k, branch, cluster, texture, light } = cell;
    const leaf = cluster >= 0;
    const packed = neighbors.reduce((n, d) => n + Number(cells.has(ix + d)), 0);
    if (packed === 6 && (leaf || neighbors.every(d => cells.get(ix + d)!.cluster < 0))) continue;
    const sky = Number(cells.has(key(i, j + 3, k))) + Number(cells.has(key(i - 2, j + 4, k + 2))) + Number(cells.has(key(i + 1, j + 8, k - 2))) + Number(cells.has(key(i - 5, j + 10, k + 5)));
    const speck = rng();
    const patches = sin(i * .39 + j * .55) * cos(k * .43 - j * .32);
    const shade = .5 + light + .068 * texture + .09 * patches + .14 * (speck - .5) + (3 - packed) * .045 - sky * .061;
    const grain = cos(i * 3.9 + k * 2.87 + j * .41);
    const bark = .48 + light * .23 + grain * .115 + .125 * (speck - .5) + (3 - packed) * .03 - sky * .033;
    let color = leaf ? pick(palettes[id], shade) : pick(palettes.bark, bark);
    if (leaf && id === 'snow') {
      // Pockets of powder collect on the lit side of the needles. Patches
      // share one drift field, leaving dark green ridges below the snow.
      const drift = .21 * patches + .13 * sin(.5 * i - .3 * k) + light - .035 * sky;
      const powder = (!cells.has(ix + 16384) && drift > -.105)
        || (!cells.has(ix + 32768) && drift > .21);
      color = powder ? pick(palettes.frost, shade + .085)
        : pick(palettes.snow, shade + .1 + .048 * sin(i * 1.25 + k * .6));
    }
    const { depth, parent } = hierarchy[branch];
    const part = id + '-limb-' + branch;
    cubes.push({
      x: i * step, y: j * step, z: k * step,
      type: leaf ? 'canopy' : depth === 0 ? 'trunk' : 'branch', edge: step * (leaf && packed < 3 ? .9 : 1), rotation: leaf ? (rng() - .5) * .35 : .025 * sin(j * .46), color,
      depth: leaf ? 3 : depth, group: branch,
      part: leaf ? id + '-load-' + cluster : part, parent: leaf ? part : parent < 0 ? null : id + '-limb-' + parent,
    });
  }
  return cubes;
}
