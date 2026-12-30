import { describe, expect, it } from 'vitest';
import { hashSeed, seededRandom } from '../src/core/prng';
import { createCanonicalQr } from '../src/core/qr';
import { buildV8Hero, heroScaleForGrid, MICRO_STEP, type BodyState } from '../src/scene/v8Hero';

function sakura(payload: string) {
  const qr = createCanonicalQr(payload, 'text');
  return { qr, ...buildV8Hero(qr, 'sakura', seededRandom(hashSeed('sakura-art'))) };
}

const tree = sakura('https://example.com/voxelqr-studio');
const flowers = tree.bodies.filter(b => b.semantic === 'canopy');

function width(points: BodyState[]) {
  return Math.max(...(['x', 'z'] as const).map(axis => {
    const values = points.map(b => b[axis]);
    return Math.max(...values) - Math.min(...values);
  }));
}

describe('Sakura silhouette and scan projection', () => {
  it('spreads the roots beyond the lower trunk', () => {
    const roots = tree.bodies.filter(b => b.semantic !== 'canopy' && b.baseY < 1.6);
    const trunk = tree.bodies.filter(b => b.semantic === 'trunk' && b.baseY >= 3 && b.baseY < 4.2);
    expect(trunk.length).toBeGreaterThan(0);
    expect(width(roots)).toBeGreaterThan(width(trunk) + 2 * MICRO_STEP);
  });

  it('has an asymmetric crown with distinct clusters and a staggered underside', () => {
    expect(new Set(flowers.map(b => b.lineageId)).size).toBeGreaterThanOrEqual(12);
    expect(Math.abs(flowers.reduce((sum, b) => sum + b.x, 0) / flowers.length)).toBeGreaterThan(0.25);
    // Sample the underside per footprint cell so a few stray petals cannot disguise a flat shelf.
    const underside = new Map<string, number>();
    for (const b of flowers) {
      const key = `${Math.round(b.x)},${Math.round(b.z)}`;
      underside.set(key, Math.min(underside.get(key) ?? Infinity, b.baseY));
    }
    const heights = [...underside.values()].sort((a, b) => a - b);
    const percentile = (p: number) => heights[Math.floor(p * heights.length)];
    expect(percentile(0.85) - percentile(0.15)).toBeGreaterThan(4 * MICRO_STEP);
  });

  it('starts falling petals at blossoms', () => {
    const petals = tree.particles.filter(p => p.kind === 'petal');
    expect(petals.length).toBeGreaterThan(0);
    for (const { origin } of petals) {
      expect(flowers.some(b =>
        (origin.x - b.x) ** 2 + (origin.y - b.baseY) ** 2 + (origin.z - b.z) ** 2 < 0.6 ** 2,
      )).toBe(true);
    }
  });

  it.each([['a', 21], ['1'.repeat(3057), 177]] as const)(
    'preserves the tree and maps scan caps to the correct QR modules (case %#)',
    (payload, size) => {
      const { qr, bodies, darkCaps, lightCaps } = sakura(payload);
      expect(qr.size).toBe(size);
      expect(bodies.length).toBe(tree.bodies.length);
      const scale = heroScaleForGrid(size);
      for (const [caps, dark] of [[darkCaps, true], [lightCaps, false]] as const) {
        expect(caps.length).toBeGreaterThan(0);
        expect(caps.every(cap => {
          const x = cap.scanX * scale + (size - 1) / 2;
          const z = cap.scanZ * scale + (size - 1) / 2;
          return bodies[cap.sourceBodyIndex] && Math.abs(x - Math.round(x)) < 1e-6
            && Math.abs(z - Math.round(z)) < 1e-6 && qr.matrix[Math.round(z)]?.[Math.round(x)] === dark;
        })).toBe(true);
      }
    },
  );
});
