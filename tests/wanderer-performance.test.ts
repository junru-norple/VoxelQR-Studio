import { describe, expect, it } from 'vitest';
import { Matrix3, Matrix4, Vector3, Euler } from 'three';
import { OBB } from 'three/examples/jsm/math/OBB.js';
import { createCanonicalQr } from '../src/core/qr';
import { seededRandom } from '../src/core/prng';
import { buildStudioHero, evaluateBody, SCAN_MOTION_DAMPING, type BodyState } from '../src/scene/v8Hero';
import { GREETING_SECONDS } from '../src/scene/wandererPerformance';

const qr = createCanonicalQr('https://example.com/voxelqr-studio', 'url');
const hero = buildStudioHero(qr, 'wanderer', seededRandom(53));
const cells = (name: string) => hero.bodies.filter(b => b.part === name);
const at = (cell: BodyState, t: number, weight = 1) => evaluateBody(cell, 'wanderer', t, weight);
const turn = (name: string, t: number) => at(cells(name)[0], t).rotationZ;

describe('Pixel Wanderer greeting', () => {
  it('listens with the straight ear first, then pivots and tilts toward the viewer', () => {
    expect(turn('ear-left', .46)).toBeLessThan(-.06);
    expect(turn('ear-right', .46)).toBeCloseTo(0);
    const hood = cells('head-core')[0];
    expect(at(hood, 1.4).rotationY).toBeGreaterThan(.14);
    expect(at(hood, 3.17).rotationY).toBeLessThan(-.35);
    expect(at(hood, 3.17).rotationZ).toBeGreaterThan(.14);
  });

  it('holds both boots fixed throughout the weight shift, greeting and bow', () => {
    const boots = [...cells('foot-left'), ...cells('foot-right')];
    expect(boots.length).toBeGreaterThan(0);
    for (let i = 0; i < 96; ++i) {
      expect(boots.every(b => {
        const { x, y, z, rotationY } = at(b, i/10);
        return x === b.x && y === b.baseY && z === b.z && rotationY === 0;
      })).toBe(true);
    }
  });

  it('keeps the cuff in contact with the sleeve through two different waves', () => {
    const paw = cells('arm-left'), shoulder = cells('shoulder-left');
    // Check the actual oriented boxes, including the stretch at the shoulder.
    const box = (b: ReturnType<typeof at>) => new OBB(
      new Vector3(b.x, b.y, b.z),
      new Vector3(b.scaleX, b.scaleY, b.scaleZ).multiplyScalar(.5),
      new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromEuler(
        new Euler(b.rotationX, b.rotationY, b.rotationZ)
      )),
    );
    for (let i = 140; i < 224; ++i) {
      const cuff = paw.map(b => box(at(b, i/30)));
      const sleeve = shoulder.map(b => box(at(b, i/30)));
      expect(cuff.some(a => sleeve.some(b => a.intersectsOBB(b)))).toBe(true);
    }
    const first = turn('arm-left', 5.76), second = turn('arm-left', 6.43);
    expect(first).toBeLessThan(second);
    expect(second).toBeLessThan(turn('arm-left', 6.09) - .5);
    expect(turn('arm-left', 7.5)).toBeCloseTo(0);
  });

  it('folds both eyes into smiling arcs before nodding', () => {
    for (const side of ['left', 'right']) {
      const lids = cells('eye-' + side).filter(b => b.scaleX > 3 * b.cellEdge);
      expect(lids).toHaveLength(2);
      const [a,b] = lids.map(cell => at(cell, 7.94));
      expect(a.rotationZ - b.rotationZ).toBeGreaterThan(.7);
      expect(a.scaleY).toBeLessThan(lids[0].scaleY * .2);
      expect(a.rotationX).toBeGreaterThan(.16);
    }
  });

  it('returns to the same sampled pose after a loop and a trip through Scan', () => {
    for (const part of ['ear-right','scarf-tail-long-side','head-core','arm-left','eye-right','nose']) {
      const b = cells(part)[0];
      const wave = at(b, 5.76);
      const idle = at(b, 5.76, SCAN_MOTION_DAMPING);
      expect(idle.rotationZ).toBeLessThan(.15);
      expect(idle.rotationZ).toBeGreaterThan(-.15);
      expect(at(b, 5.76)).toEqual(wave);
      expect(at(b, GREETING_SECONDS)).toEqual(at(b, 0));
      expect(at(b, GREETING_SECONDS + 5.76).x).toBeCloseTo(wave.x, 8);
    }
  });
});
