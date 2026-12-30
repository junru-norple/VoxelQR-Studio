import { describe, expect, it } from 'vitest';
import { sculptSeasonal } from '../src/scene/seasonal';

const seasons = ['summer', 'maple', 'ginkgo', 'snow'] as const;

describe('seasonal tree sculpture', () => {
  it.each(seasons)('%s keeps the root, branch and foliage hierarchy intact after culling', (id) => {
    const cubes = sculptSeasonal(id);
    const parents = new Map(cubes.map(cube => [cube.part, cube.parent]));
    const roots = new Set(cubes.filter(cube => cube.parent === null && cube.type === 'trunk').map(cube => cube.part));
    expect(roots.size).toBe(1);
    for (const part of parents.keys()) {
      let top = part;
      const path = new Set<string>();
      while (parents.get(top) != null && !path.has(top)) {
        path.add(top);
        top = parents.get(top)!;
      }
      expect(roots.has(top), 'Missing or cyclic limb at ' + part).toBe(true);
    }
  });

  it.each(seasons)('%s places all cubes inside the QR footprint and shades bark and foliage independently', (id) => {
    const cubes = sculptSeasonal(id);
    expect(cubes.every(cube => Math.max(Math.abs(cube.x), Math.abs(cube.z)) + cube.edge / 2 < 16.5)).toBe(true);
    const bark = new Set(cubes.filter(cube => cube.type === 'trunk').map(cube => cube.color));
    const foliage = new Set(cubes.filter(cube => cube.type === 'canopy').map(cube => cube.color));
    expect(bark.size).toBeGreaterThan(3);
    expect(foliage.size).toBeGreaterThan(6);
    expect([...foliage].some(color => bark.has(color))).toBe(false);
  });
});
