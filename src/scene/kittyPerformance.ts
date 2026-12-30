import type { BodyState, EvaluatedBody } from './v8Hero';
import type { SkinJoint } from './characterArt';
import { strideLength, type KittyNaturalPose } from './r6KittyNaturalMotion';

const TAU = Math.PI * 2;
const saturate = (x: number) => Math.min(1, Math.max(0, x));
const ease = (v: number) => { const u = saturate(v); return u * u * (3 - 2 * u); };
const pulse = (u: number) => Math.sin(Math.PI * saturate(u)) ** 2;
const pawUnit = 0.1126;

// The distance along the raised tail continues through the return curl.
// Project once at carving time, rather than guessing progress from height.
export const tailKnots: [number,number,number][] = [
  [4,10,-13],[10,10,-15],[15,13,-15],[18,18,-15],[20,23,-14],[21,28,-13],[19,31,-12],[16,31,-11],
];
export function tailProgress(x:number,y:number,z:number) {
  let nearest = Infinity, distance = 0;
  for (let i=1; i<tailKnots.length; i++) {
    const [a,b,c] = tailKnots[i-1];
    const [dx,dy,dz] = [tailKnots[i][0]-a,tailKnots[i][1]-b,tailKnots[i][2]-c];
    const length = Math.hypot(dx,dy,dz);
    const u = saturate(((x-a)*dx+(y-b)*dy+(z-c)*dz)/(length*length));
    const d2 = (x-a-u*dx)**2 + (y-b-u*dy)**2 + (z-c-u*dz)**2;
    if (d2 < nearest) { nearest = d2; distance = i-1+u; }
  }
  return distance;
}

// A paw moves back at ground speed while bearing weight, then travels
// forward along an arc. Each rear paw leads the front paw on its side.
function stride(cycles:number, forward:number, sideways:number, turn:number, side:number, front:boolean) {
  const speed = Math.hypot(forward, sideways, 0.92*turn);
  const activity = ease(speed / 0.83);
  const run = ease((speed - 1.85) / 2.5);
  const phase = (cycles + (side>0?0.5:0) + (front?0:0.21+0.24*run)) % 1;
  const stance = 0.59 - 0.12*run;
  const u = saturate((phase-stance)/(1-stance));
  const lift = pulse(u);
  const length = strideLength(speed) / pawUnit;
  const travel = (stance/2 - phase + ease(u)) * length * activity;
  const turning = turn * pawUnit;
  const denom = Math.max(0.35, speed);
  const x = (sideways + turning*(front?4:-10))/denom;
  const z = (forward - turning*side*5.63)/denom;
  const scale = 1/Math.max(1, Math.hypot(x,z)/1.24);
  return {
    x: x * scale * travel + side * 0.32 * lift * activity,
    y: (front ? 2.32 : 1.97) * lift * activity * (1+run*0.34),
    z: z * scale * travel, pitch: -Math.sin(TAU*u) * lift * 0.26 * activity,
  };
}

function sample(pose:KittyNaturalPose | undefined, time:number) {
  const g = pose?.gesture;
  const forward = g?.forward ?? pose?.speed ?? 0;
  const sideways = g?.sideways ?? 0;
  const turn = g?.turn ?? 0;
  const cycles = g?.cycles ?? (pose?.gaitPhase??0) / TAU;
  const speed = Math.hypot(forward, sideways, 0.92*turn);
  const walk = ease(speed/0.93);
  const run = ease((speed-1.8)/2.75);
  const phase = TAU*cycles;
  const look = g?.attention ?? 0;
  const swing = Math.sin(phase-0.28)*walk;
  const breath = Math.sin(time*2.64)*(1-walk);
  const lean = 0.44*turn;
  const shift = -swing*(0.97-0.46*run);
  const bob = (0.34+0.24*run)*Math.cos(2*phase-0.86)*walk;
  const yaw = pose?.headYaw??0;
  const sniff = pulse(((time+0.31)%3.61)/0.54) * Math.sin(time*23.2);
  const ears = g?.swish??0;
  const eyeClose = Math.max(pulse(((time+0.006)%4.9)/0.23),g?.blink??0);
  const paws = [
    stride(cycles,forward,sideways,turn,-1,false), stride(cycles,forward,sideways,turn,1,false),
    stride(cycles,forward,sideways,turn,-1,true), stride(cycles,forward,sideways,turn,1,true),
  ];
  const nod = -0.115*look - 0.021*breath + 0.026*Math.sin(phase*2-0.55)*walk + 0.029*eyeClose;
  const roll = -0.154*look*(yaw<0?-1:1) + 0.021*swing - 0.032*turn;
  const flick = (side:number) => {
    const event = pulse(((time + (side<0?0.1:2.51))%(side<0?4.4:5.87))/0.43);
    return side*(0.07*look-0.24*event - 0.034*Math.sin(time*2.1+side)) + 0.108*ears - yaw*0.09;
  };
  // Integrate rotations along the centreline once per pose, preserving
  // segment lengths. Twist each cross section around its own centre.
  const clock = time*2.1+(g?.phaseOffset??0)+0.4;
  const tail = [{x:4,y:10,z:-13,roll:0,pitch:0}];
  for (let i=1; i<tailKnots.length; i++) {
    const t=i/(tailKnots.length-1);
    const theta=clock-1.94*t;
    const wave=Math.sin(theta)+0.29*Math.sin(1.67*theta+0.73);
    const flick=Math.sin(4.6*time-2.72*t+0.3)*ears;
    const a=t*(0.235*wave+0.17*flick+0.041*turn);
    const b=t*(0.193*Math.cos(theta)-0.18*run+0.112*flick+0.039*turn);
    const prev=tail[i-1], [ax,ay,az]=tailKnots[i-1], [bx,by,bz]=tailKnots[i];
    const dx=bx-ax,dy=by-ay,dz=bz-az;
    const ca=Math.cos((a+prev.roll)/2), sa=Math.sin((a+prev.roll)/2);
    const cb=Math.cos((b+prev.pitch)/2), sb=Math.sin((b+prev.pitch)/2);
    const rise=dx*sa+dy*ca;
    tail.push({x:prev.x+dx*ca-dy*sa, y:prev.y+rise*cb-dz*sb, z:prev.z+rise*sb+dz*cb, roll:a, pitch:b});
  }
  const hip = -Math.cos(phase-0.54)*walk*(0.68-0.48*run);
  return {
    tail, hip, paws, roll, yaw, nod, shift, lean, walk, bob, swing, breath, sniff, look, eyeClose, run, turn,
    left:flick(-1), right:flick(1), swish:ears,
    gaze:0.33*Math.sin(time*1.7)*look + 0.64*yaw + 0.14*turn,
    heading:pose?.heading??0,
  };
}

// A pose is immutable for the duration of the matrix pass. Share the four
// strides and facial timing across thousands of voxels, including captures.
let previous: { pose?: KittyNaturalPose; time:number; sample:ReturnType<typeof sample> } | undefined;
export function articulateKitty(state:BodyState, joint:SkinJoint, time:number, motion:number, pose?:KittyNaturalPose):EvaluatedBody {
  if (!previous || previous.pose!==pose || previous.time!==time) previous = {pose,time,sample:sample(pose,time)};
  const p = previous.sample;
  const {side,foot,unit}=joint;
  let {x,y,z}=joint;
  const layer=state.motionLayer;
  let roll=0, pitch=0, yaw=0, sy=1;
  const tilt=(px:number,py:number,a:number)=>{
    const dx=x-px, dy=y-py;
    x=px+dx*Math.cos(a)-dy*Math.sin(a);
    y=py+dx*Math.sin(a)+dy*Math.cos(a);
    roll+=a;
  };
  const bend=(py:number,pz:number,a:number)=>{
    const dy=y-py, dz=z-pz;
    y=py+dy*Math.cos(a)-dz*Math.sin(a);
    z=pz+dy*Math.sin(a)+dz*Math.cos(a);
    pitch+=a;
  };
  const hip = p.hip + 0.53*p.lean;
  const shoulder = p.shift + p.lean;
  if (layer==='kitty-leg') {
    const front=state.part.includes('front');
    const paw=p.paws[(front?2:0)+(side===1?1:0)];
    const jointBlend=ease((y-2.4)/6.65);
    const weight=(1-jointBlend)*motion;
    pitch=paw.pitch*weight;
    const heel=front?4:-10;
    y+=paw.y*weight - (z-heel)*pitch + jointBlend*p.bob*0.68*motion;
    z+=paw.z*weight;
    x+=paw.x*weight + jointBlend*(front?shoulder:hip)*motion;
  } else if (layer==='kitty-tail') {
    // The base follows the pelvis. A travelling bend reaches the white tip
    // later. Turning and a playful flick contribute separate, smooth arcs.
    const f = joint.arc??0;
    const i = Math.min(Math.floor(f),tailKnots.length-2);
    const u = f-i, v = 1-u;
    const a=p.tail[i], b=p.tail[i+1];
    const [ax,ay,az]=tailKnots[i], [bx,by,bz]=tailKnots[i+1];
    const cx=v*ax+u*bx, cy=v*ay+u*by, cz=v*az+u*bz;
    tilt(cx,cy,(v*a.roll+u*b.roll)*motion);
    bend(cy,cz,(v*a.pitch+u*b.pitch)*motion);
    x+=motion*(v*a.x+u*b.x-cx+hip);
    y+=motion*(v*a.y+u*b.y-cy+0.86*p.bob+0.14*p.breath);
    z+=motion*(v*a.z+u*b.z-cz);
  } else if (layer==='kitty-body') {
    const front=ease((z+12)/16);
    x+=(hip+(shoulder-hip)*front)*motion;
    y+=motion*(0.17*p.breath + p.bob*(0.68+0.32*front) + p.swing*0.3*(front-0.5)*Math.sign(x));
    if (state.part==='body' && z>9 && y<13) x-=motion*p.swing*0.3;
  } else {
    if (layer==='kitty-eye') {
      const close=p.eyeClose*motion;
      sy=1-close*0.92;
      y=19+(y-19)*sy + 0.21*close;
      if (joint.z>16.2) {
        x+=p.gaze*(1-close)*motion;
        y+=0.29*p.look*(1-close)*motion;
        z-=0.94*close**4;
        // The two catchlights retreat behind the lid during a long blink.
      }
    } else if (layer==='kitty-ear') {
      tilt(side*9,26,(side<0?p.left:p.right)*motion);
    } else if (state.semantic==='kitty-whisker') {
      tilt(side*9.5,16,side*(0.066*p.look+0.038*p.sniff+0.015*p.breath)*motion);
    } else if (state.semantic==='kitty-nose') {
      y+=0.21*p.sniff*motion;
      z+=0.16*p.sniff*motion;
    } else if (state.semantic==='kitty-muzzle' && z>17.4) {
      y+=saturate(Math.abs(x)/1.6)*0.32*(p.eyeClose+p.look)*motion;
    }
    tilt(0,19,p.roll*motion);
    bend(19,4,p.nod*motion);
    yaw=p.yaw*motion;
    const u=x, v=z-2;
    x=u*Math.cos(yaw)+v*Math.sin(yaw) + motion*(shoulder*0.82+0.06*p.swing);
    z=-u*Math.sin(yaw)+v*Math.cos(yaw)+2;
    y+=motion*(p.bob*0.71+0.16*p.breath+0.49*p.look-0.26*p.eyeClose);
  }
  const s=Math.sin(p.heading), c=Math.cos(p.heading);
  return {
    x:(x*c+z*s)*unit+(pose?.x??0),y:foot+(y+0.5)*unit,z:(z*c-x*s)*unit+(pose?.z??0),
    scaleX:state.scaleX,scaleY:state.scaleY*sy,scaleZ:state.scaleZ,
    rotationX:pitch,rotationY:p.heading+yaw,rotationZ:roll,colorMix:0,opacity:1,visible:true,
  };
}
