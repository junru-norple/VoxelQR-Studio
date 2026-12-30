import { describe, expect, it } from 'vitest';
import { createCanonicalQr } from '../src/core/qr';
import { seededRandom, hashSeed } from '../src/core/prng';
import { STUDIO_THEME_IDS } from '../src/themes';
import { buildStudioHero } from '../src/scene/v8Hero';
import { isLandscape, packSurface, surfaceOwners } from '../src/scene/surfaceProjection';

describe('QR material on the seven landscape surfaces', () => {
  it('round trips the encoder bits, reserved markings and ownership at the last odd column too', () => {
    for (const content of ['1', '在櫻花樹下等你', 'abc'.repeat(213), '9'.repeat(3057)]) {
      const qr = createCanonicalQr(content, 'text');
      const n = qr.size;
      const owners = Uint32Array.from({length:n*n}, (_, i) => Number(i%3 === 1));
      const bytes = packSurface(qr, owners);
      expect(bytes.length).toEqual(n * Math.ceil(n/2));
      expect(qr.reserved?.[0]).toBe(1);
      const same = qr.matrix.every((row, j) => row.every((bit, i) => {
        const index = j*n + i;
        const code = bytes[j*Math.ceil(n/2) + Math.floor(i/2)] >> (i%2 * 4);
        return Boolean(code&1) === bit && Boolean(code&2) === Boolean(qr.reserved?.[index])
          && Boolean(code&4) === Boolean(owners[index]);
      }));
      expect(same).toBe(true);
    }
  });

  it('leaves both character rigs on their existing path', () => {
    expect(STUDIO_THEME_IDS.filter(id => !isLandscape(id))).toEqual(['wanderer','kitty']);
  });

  const qr = createCanonicalQr('https://example.com/voxelqr-studio', 'url');
  it.each(STUDIO_THEME_IDS.filter(isLandscape))('%s carries data on the model itself', id => {
    const hero = buildStudioHero(qr, id, seededRandom(hashSeed(id + ':hero:v8.2')));
    expect(hero.bodies.length).toBeGreaterThan(1000);
    expect(hero.darkCaps.length + hero.lightCaps.length).toBe(0);
    const owners = surfaceOwners(qr.size, hero.bodies, id);
    const occupied = owners.reduce((sum,v,i) => sum + (qr.reserved?.[i] ? 0 : v),0);
    expect(occupied).toBeGreaterThan(qr.size * qr.size * .15);
    if (id === 'ocean') expect(owners.every(bit => bit === 1)).toBe(true);
    else expect(owners[0]).toBe(0);
    const exclusive = qr.matrix.flat().filter((dark, i) => dark && owners[i] && !qr.reserved?.[i]);
    expect(exclusive.length).toBeGreaterThan(80);
  });
});
