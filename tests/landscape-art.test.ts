import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createCanonicalQr } from '../src/core/qr';
import { seededRandom } from '../src/core/prng';
import { buildV8Hero, type BodyState } from '../src/scene/v8Hero';
import { oceanGeometry, oceanHeight, oceanFoam } from '../src/scene/landscapeArt';

const qr = createCanonicalQr('https://example.com/voxelqr-studio', 'url');

describe('Landscape artwork', () => {
  it('keeps wave colour local to the water geometry and brightens the lip', () => {
    const original = new THREE.BoxGeometry();
    const mesh = oceanGeometry(original);
    expect(original.hasAttribute('color')).toBe(false);
    const p = mesh.getAttribute('position');
    const c = mesh.getAttribute('color');
    const bottom: number[] = [], top: number[] = [];
    for (let i = 0; i < p.count; i++) {
      (p.getY(i) < 0 ? bottom : top).push(c.getY(i));
    }
    expect(Math.min(...top)).toBeGreaterThan(Math.max(...bottom));
    original.dispose();
    mesh.dispose();
  });

  it('forms rolling crests and troughs without negative heights or invalid foam', () => {
    const water = buildV8Hero(qr, 'ocean', seededRandom(846)).bodies;
    let lo = Infinity, hi = -Infinity, minFoam = Infinity, maxFoam = -Infinity;
    for (let i = 0; i < water.length; i += 13) {
      const tile = water[i];
      for (let t = 0; t < 12; t += 0.25) {
        const height = oceanHeight(tile, t);
        const foam = oceanFoam(tile, t, height);
        lo = Math.min(lo, height);
        hi = Math.max(hi, height);
        minFoam = Math.min(minFoam, foam);
        maxFoam = Math.max(maxFoam, foam);
      }
    }
    expect(lo).toBeGreaterThan(0);
    expect(hi - lo).toBeGreaterThan(3);
    expect(minFoam).toBeGreaterThanOrEqual(0);
    expect(maxFoam).toBeLessThanOrEqual(1);
    expect(maxFoam - minFoam).toBeGreaterThan(0.7);
  });

  it('keeps a separate sunset glaze and positions the reflection over valid cells', () => {
    const model = buildV8Hero(qr, 'sunset', seededRandom(44));
    const shells = model.bodies.filter(b => b.semantic === 'sun-core');
    const reflections = model.bodies.filter(b => b.semantic === 'sun-support');
    expect(shells.length).toBeGreaterThan(0);
    expect(shells.every((b: BodyState & { studioColor?: THREE.Color }) =>
      b.studioColor?.isColor && b.color !== b.studioColor)).toBe(true);
    expect(reflections.length).toBeGreaterThan(0);
    expect(reflections.every(b => b.column >= 0 && b.column < qr.size && b.row >= 0 && b.row < qr.size)).toBe(true);
    expect(Math.max(...reflections.map(b => b.baseY + b.scaleY / 2)))
      .toBeLessThan(Math.min(...shells.map(b => b.baseY - b.scaleY / 2)));
  });
});
