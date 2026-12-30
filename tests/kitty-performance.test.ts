import { describe, expect, it } from 'vitest';
import { createCanonicalQr } from '../src/core/qr';
import { seededRandom } from '../src/core/prng';
import { buildStudioHero, evaluateBody } from '../src/scene/v8Hero';
import { advanceKittyNaturalMotion, sampleKittyNaturalPose, seekKittyNaturalMotion } from '../src/scene/r6KittyNaturalMotion';
import { tailKnots, tailProgress } from '../src/scene/kittyPerformance';

const seed='tabby-meadow-1251';
const qr=createCanonicalQr('https://example.com/voxelqr-studio','url');
const cells=buildStudioHero(qr,'kitty',seededRandom(1)).bodies;
const poseAt=(t:number)=>sampleKittyNaturalPose(seekKittyNaturalMotion(seed,'test-override',t),33);

describe('Kitty performance on the fixed navigation clock',()=>{
  it('keeps the same expression and stride when sampled at different frame rates',()=>{
    const initial=seekKittyNaturalMotion(seed,'test-override',38);
    const single=seekKittyNaturalMotion(seed,'test-override',43.2);
    for(let i=0;i<156;i++)advanceKittyNaturalMotion(initial,1/30);
    expect(sampleKittyNaturalPose(initial,33)).toEqual(sampleKittyNaturalPose(single,33));
    expect(poseAt(43.2).gesture!.attention).toBeGreaterThan(0.87);
    expect(poseAt(43.55).gesture!.blink).toBeGreaterThan(0.92);
  });

  it('anchors each supporting paw during straight travel and lifts all four in turn',()=>{
    const state=seekKittyNaturalMotion(seed,'test-override',37.3);
    const toes=['front-left','front-right','back-left','back-right'].map(
      name=>cells.find(b=>b.part==='foot-'+name && b.joint?.y===0)!);
    const points=Array.from({length:68},()=>{
      const p=sampleKittyNaturalPose(advanceKittyNaturalMotion(state,1/60),33);
      return toes.map(b=>evaluateBody(b,'kitty',p.time,1,p));
    });
    const contacts=toes.map((_,i)=>{
      let count=0, lifted=false, maxSlip=0;
      for(let frame=1;frame<points.length;frame++){
        const a=points[frame-1][i], b=points[frame][i];
        if(b.y>0.32)lifted=true;
        if(a.y<0.162 && b.y<0.162){
          count++;
          maxSlip=Math.max(maxSlip,Math.hypot(b.x-a.x,b.z-a.z));
        }
      }
      expect(count).toBeGreaterThan(25);
      expect(maxSlip).toBeLessThan(0.003);
      expect(lifted).toBe(true);
      return points.findIndex(row=>row[i].y>0.28);
    });
    expect(new Set(contacts).size).toBeGreaterThanOrEqual(3);
  });

  it('sweeps the tail continuously through steering changes and preserves its centreline length',()=>{
    const state=seekKittyNaturalMotion(seed,'test-override',36.5);
    const tail=cells.find(b=>b.motionLayer==='kitty-tail')!;
    const links=tailKnots.map(([x,y,z],i)=>{
      expect(tailProgress(x,y,z)).toBeCloseTo(i);
      return {...tail,joint:{...tail.joint!,x,y,z,arc:i}};
    });
    const distance=(a:number[],b:number[])=>Math.hypot(...a.map((v,i)=>v-b[i]));
    let prev=sampleKittyNaturalPose(state,33);
    let maxStretch=0, largestJump=0, largestLook=0;
    for(let k=0;k<576;k++) {
      const p=sampleKittyNaturalPose(advanceKittyNaturalMotion(state,1/60),33);
      const joints=links.map(b=>evaluateBody(b,'kitty',p.time,1,p)).map(b=>[b.x,b.y,b.z]);
      for(let i=1;i<links.length;i++){
        const original=distance(tailKnots[i-1],tailKnots[i])*tail.joint!.unit;
        maxStretch=Math.max(maxStretch, Math.abs(distance(joints[i-1],joints[i])-original));
      }
      largestJump=Math.max(largestJump,Math.abs(prev.tailAngle-p.tailAngle));
      largestLook=Math.max(largestLook,Math.abs(prev.headYaw-p.headYaw));
      prev=p;
    }
    expect(maxStretch).toBeLessThan(1e-6);
    expect(largestJump).toBeLessThan(0.03);
    expect(largestLook).toBeLessThan(0.04);
  });
});
