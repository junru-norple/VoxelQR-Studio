import { describe, expect, it } from 'vitest';
import { createCanonicalQr } from '../src/core/qr';
import { seededRandom } from '../src/core/prng';
import { buildStudioHero, buildV8Hero, evaluateBody, KITTY_VISUAL_FOOTPRINT_RADIUS_LOCAL } from '../src/scene/v8Hero';
import { createKittyNaturalMotion, sampleKittyNaturalPose } from '../src/scene/r6KittyNaturalMotion';

const qr = createCanonicalQr('https://example.com/voxelqr-studio','url');
const rabbit = buildStudioHero(qr,'wanderer',seededRandom(53));
const kitty = buildStudioHero(qr,'kitty',seededRandom(53));

describe('Articulated character skins', () => {
  it('keeps every original garden accent and binds all new voxels to rig parts', () => {
    for(const [id,hero] of [['wanderer',rabbit],['kitty',kitty]] as const) {
      const rig=buildV8Hero(qr,id,seededRandom(53));
      const bones = new Set(rig.bodies.map(b=>b.part));
      expect(hero.bodies.filter(b=>!b.joint)).toEqual(rig.bodies.filter(b=>b.semantic==='wanderer-garden'));
      expect(hero.bodies.every(b=>bones.has(b.part))).toBe(true);
      expect(hero.bodies.filter(b=>b.joint).length).toBeGreaterThan(1500);
      expect(hero.bodies.every(b=>Math.min(b.scaleX,b.scaleY,b.scaleZ)>0)).toBe(true);
    }
  });

  it('has two long ears with different tips, a projecting nose and two scarf ends', () => {
    const top=(name:string)=>Math.max(...rabbit.bodies.filter(b=>b.part===name).map(b=>b.baseY));
    expect(top('ear-right')-top('head-core')).toBeGreaterThan(7);
    expect(top('ear-left')).toBeGreaterThan(top('ear-right'));
    const front = (semantic:string)=>Math.max(...rabbit.bodies.filter(b=>b.semantic===semantic).map(b=>b.z+b.scaleZ/2));
    expect(front('wanderer-nose')).toBeGreaterThan(front('wanderer-eye'));
    for(const part of ['scarf-tail-short-forward','scarf-tail-long-side','scarf-knot-side-front','pack-buckle']){
      expect(Number.isFinite(top(part))).toBe(true);
    }
  });

  it('folds eye highlights with the lids instead of leaving them in the air', () => {
    for(const [id,hero] of [['wanderer',rabbit],['kitty',kitty]] as const) {
      const eyes=hero.bodies.filter(b=>b.part==='eye-left');
      const heightAt=(t:number)=>{
        const states = eyes.map(b=>evaluateBody(b,id,t,1));
        return Math.max(...states.map(b=>b.y+b.scaleY/2))-Math.min(...states.map(b=>b.y-b.scaleY/2));
      };
      expect(heightAt(0.11)).toBeLessThan(0.18*heightAt(1));
    }
  });

  it('keeps scan caps attached to actual surfaces, with Kitty removed by visibility', () => {
    const caps=[...rabbit.darkCaps,...rabbit.lightCaps];
    expect(caps.length).toBeGreaterThan(250);
    expect(caps.every(c=>c.sourceBodyIndex!==undefined && rabbit.bodies[c.sourceBodyIndex].joint)).toBe(true);
    expect(kitty.darkCaps.length+kitty.lightCaps.length).toBe(0);
  });

  it('keeps paws and tail inside the navigation envelope throughout the gait', () => {
    const pose=sampleKittyNaturalPose(createKittyNaturalMotion('v111-public-kitty-indigo-comet','test-override'),33);
    let radius=0;
    for(let k=0;k<12;k++){
      const angle=k*Math.PI/6;
      const moving={...pose,moving:true,heading:angle,headYaw:Math.cos(angle)*0.42,gaitPhase:angle,tailAngle:0.34*Math.sin(angle)};
      for(const cell of kitty.bodies){
        const b=evaluateBody(cell,'kitty',k/12,1,moving);
        radius=Math.max(radius,Math.hypot(b.x-pose.x,b.z-pose.z)+Math.hypot(b.scaleX,b.scaleZ)*0.5);
      }
    }
    expect(radius).toBeLessThan(KITTY_VISUAL_FOOTPRINT_RADIUS_LOCAL);
  });
});
