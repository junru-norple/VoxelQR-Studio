import { greet } from './wandererPerformance';
import { articulateKitty, tailKnots, tailProgress } from './kittyPerformance';
import * as THREE from 'three';
import type { BodyState, EvaluatedBody } from './v8Hero';
import type { KittyNaturalPose } from './r6KittyNaturalMotion';
import { R3_KITTY_FOOT_CONTACT_Y, R3_WANDERER_FOOT_CONTACT_Y } from './r4CharacterContract';

type Character = 'kitty' | 'wanderer';
type Tint = string | ((x: number, y: number, z: number) => string | undefined);
type Point = [number, number, number];
export interface SkinJoint {
  arc?: number;
  unit: number;
  cat: boolean;
  side: number;
  foot: number;
  y: number;
  x: number;
  z: number;
}

const sides = [-1, 1] as const;
const sideName = (s: number) => s < 0 ? 'left' : 'right';
const cream = '#fff1d9', milk = '#fff9ec', chin = '#efd1bc', blush = '#ff9898';
const pink = '#ec727f', coffee = '#522b3d', ink = '#29192f', gold = '#ffb63d';
const mint = '#55dcca', teal = '#169586', jade = '#237477', lemon = '#ffe59a';
const lilac = '#aa82e8', violet = '#7654b3', iris = '#67459c', plum = '#48366c';
const amber = '#ffa13e', honey = '#ffc162', orange = '#f28a32', russet = '#c75826';
const keyOf = (x: number,y: number,z: number) => x + 128 * (y + z * 128);
const neighbours = [1,-1,128,-128,16384,-16384];

// Each solid belongs to a joint. Cull interiors within a joint only, so
// surfaces that separate during a blink, a step or a turn remain closed.
class Carving {
  private cells = new Map<number, { point: Point; tint: string; bone: string }>();
  private extras: { point: Point; tint: string; bone: string; size: Point }[] = [];
  put(bone: string, x: number, y: number, z: number, tint: string) {
    this.cells.set(keyOf(x,y,z), {point:[x,y,z],bone,tint});
  }
  tile(bone: string, x: number, y: number, z: number, tint: string, w = 1, h = 1, d = 1) {
    this.extras.push({point:[x,y,z],bone,tint,size:[w,h,d]});
  }
  form(bone: string, [cx,cy,cz]: Point, [rx,ry,rz]: Point, tint: Tint, power = 2.55) {
    for (let x=Math.ceil(cx-rx); x<=cx+rx; x++) {
      for (let y=Math.ceil(cy-ry); y<=cy+ry; y++) {
        const ring = Math.abs((x-cx)/rx)**power + Math.abs((y-cy)/ry)**power;
        if (ring > 1) continue;
        const span = rz * (1-ring)**(1/power);
        for (let z=Math.ceil(cz-span); z<=cz+span; z++) {
          const paint = typeof tint === 'function' ? tint(x,y,z) : tint;
          if (paint) this.put(bone,x,y,z,paint);
        }
      }
    }
  }
  finish(rig: Map<string,BodyState>, id: Character, gridSize: number, output: BodyState[]) {
    const cat = id === 'kitty';
    const foot = cat ? R3_KITTY_FOOT_CONTACT_Y : R3_WANDERER_FOOT_CONTACT_Y;
    const unit = cat ? 0.1126 : 0.665;
    const ratio = cat ? (gridSize+8)/41 : gridSize/33;
    const write = (bone:string, [x,y,z]:Point, tint:string, shade:number, size:Point) => {
      const source = rig.get(bone);
      if (!source) throw Error('Unknown character joint '+bone);
      const color = new THREE.Color(tint).multiplyScalar(shade);
      const side = bone.includes('left') ? -1 : 1;
      const baseY = foot + (y+0.5)*unit;
      output.push({
        ...source, x:x*unit, baseY, z:z*unit,
        column:Math.round(x*unit*ratio + (gridSize-1)/2),row:Math.round(z*unit*ratio + (gridSize-1)/2),
        scaleX:size[0]*unit, scaleY:size[1]*unit, scaleZ:size[2]*unit,
        cellEdge:unit, rotationY:0, studioColor:color,
        color:cat ? color : source.color, joint:{unit,cat,side,foot,x,y,z,arc:source.motionLayer==='kitty-tail' ? tailProgress(x,y,z) : undefined},
      });
    };
    const cube: Point = [1.015,1.015,1.015];
    for (const [key,{point,bone,tint}] of this.cells) {
      if (neighbours.every(n=>this.cells.get(key+n)?.bone===bone)) continue;
      const [x,y,z] = point;
      // Broad colour planes with shadows at overhangs, a few grouped flecks
      // and just enough local change for the bevels to read at full scale.
      const overhang = this.cells.has(key+128+16384) && !this.cells.has(key+16384);
      const top = !this.cells.has(key+128);
      const speckle = Math.sin(x*72.54 + y*45.25 + z*31.22)*0.019;
      const shadow = cat && bone==='body' && y<14 && z>-2 ? 0.85 :
        !cat && bone.startsWith('scarf-loop-') && y>=15 ? 0.82 : 1;
      const shade = (overhang ? 0.76 : top ? 1.08 : 0.98) * shadow + speckle;
      write(bone,point,tint,shade,cube);
    }
    for (const {point,bone,tint,size} of this.extras) write(bone,point,tint,1,size);
  }
}

function features(c:Carving, cat:boolean) {
  // Draw the highlights on the same side of both eyes. Each whole eye
  // folds to a short ink line about its own centre, including reflections.
  const z = cat ? 15.82 : 13.78;
  const y = cat ? 19 : 27;
  for (const s of sides) {
    const name = sideName(s), eye = 'eye-'+name;
    const x = (cat?6.1:5.55)*s;
    const w = cat ? 4.02 : 3.55;
    const h = cat ? 4.52 : 4.85;
    const rim = cat ? '#214b4b' : '#61384b';
    c.tile(eye,x,y,z,rim,w,h-1.15,1.35);
    c.tile(eye,x,y,z+0.02,rim,w-1.22,h,1.32);
    c.tile(eye,x,y+0.37,z+0.49,ink,w-0.27,h-2,0.62);
    c.tile(eye,x,y+0.52,z+0.51,ink,w-1.28,h-1.28,0.61);
    c.tile(eye,x-0.62,y+1.02,z+0.88,'#fffdf6',1.18,1.22,0.36);
    c.tile(eye,x+0.82,y-0.56,z+0.87,cat?'#ffe499':'#ffdbc1',0.54,0.53,0.24);
    c.tile(eye,x,y-1.51,z+0.65,cat?'#63c9ac':'#ac6558',w-1.62,0.58,0.2);
    const cheek = cat ? 'muzzle-'+name : 'eye-pad-'+name;
    c.form(cheek,[s*2,y-2.65,z-0.38],[3.05,2.32,2.16],milk,2.1);
    const lip = cat ? cheek : 'mouth';
    c.tile(lip,s*0.81,y-3.6,z+1.74,coffee,1.23,0.46,0.45);
    c.tile(lip,s*1.54,y-3.23,z+1.71,coffee,0.49,0.67,0.47);
    c.tile(cheek,s*(cat?9.77:8.98),y-2.13,cat?z-1.65:z-1.18,blush,cat?2.45:2.81,1.33,cat?1.96:2.05);
    if (cat) {
      for (let k=0;k<2;k++) {
        const whisker = 'whisker-'+name+(k?'-lower':'-upper');
        for (let i=0;i<4;i++) c.tile(whisker,s*(10.5+1.93*i),y-3.1-k*1.46+(k?-1:1)*i*0.24,z-1.91-i*0.23,cream,2.09,0.51,0.73);
      }
      c.tile(cheek,s*3.02,y-2.82,z+1.39,'#c18b6d',0.44,0.46,0.3);
    }
  }
  c.tile(cat?'muzzle-left':'mouth',0,y-3.14,z+1.84,coffee,0.5,1.06,0.48);
  c.tile('nose',0,y-1.96,z+2.1,pink,2.24,1.02,0.98);
  c.tile('nose',0,y-2.53,z+2,'#d55263',1.26,0.63,0.89);
  c.tile('nose',-0.38,y-1.8,z+2.56,'#ffc5b6',0.62,0.36,0.18);
}

// The hood and cheek planes are two nested volumes. The hood opening
// follows the contour of the face all the way to the chin.
function rabbit(c:Carving) {
  c.form('body',[0,9,-0.8],[9.1,7.95,7.4],(x,y,z)=>{
    if (y<=4) return plum;
    if (y===5) return '#a788d0';
    if (z>3 && Math.abs(x)<=4) return y<7 ? chin : cream;
    return Math.abs(x)<=5 ? violet : iris;
  });
  for(const s of sides) {
    const n = sideName(s);
    c.form('foot-'+n,[s*5,2.15,2.85],[4.25,2.6,5.35],(_x,y,z)=>
      y===0 ? '#442734' : y===1 ? '#87462f' : y===3 && z>5 ? '#f5be71' : '#bc6844',3);
    c.form('shoulder-'+n,[s*8.8,10,0],[3.72,4.35,4.32],(_x,y)=>y<9?iris:violet);
    c.form('arm-'+n,[s*10.1,s<0?9.4:8.5,3.3],[3.45,4.33,3.62],(_x,y,z)=>y>=10?lilac:y===9?plum:y===8?lemon:z<1?chin:cream);
    c.form('arm-'+n,[s*9.45,s<0?8.24:6.9,5.5],[2.62,2.27,2.25],cream);
  }
  // Leather day pack, flap, double brass buckles and rolled blanket.
  c.form('backpack',[0,10,-8.35],[8,6.6,3.65],(x,y,z)=>{
    if (Math.abs(x)===4 && z<-9) return '#663642';
    return y<6?'#663642':y>11?'#db9157':'#a75939';
  },4);
  c.form('back-seam',[0,14.2,-10.8],[8.9,2.07,2.46],(x,y)=>Math.abs(x)===5?'#80423e':y===13?teal:mint);
  for (const s of sides) {
    c.tile('pack-buckle',s*4,9,-12.25,gold,2.45,2.15,0.9);
    c.tile('pack-buckle',s*4,9,-12.71,'#874037',1.26,0.9,0.3);
  }
  for(let i=0;i<12;i++){
    const x = 5-i;
    c.tile('belly',x,5.4+0.59*i,6.53-Math.abs(x)*0.19,'#9b553e',1.42,2.2,1.31);
  }
  c.form('belly',[5,6.9,6.3],[3.7,2.85,2.38],(_x,y)=>y>=7?'#d78a49':'#a45134',4);
  c.tile('belly',5,6.95,8.84,lemon,1.28,1.3,0.84);

  // Mint scarf folds backwards over both shoulders and around the pack.
  c.form('scarf-loop-back',[0,14,-4.35],[11.8,2.6,5.86],teal);
  for (const s of sides) {
    const n = sideName(s);
    c.form('scarf-loop-'+n,[s*9.6,14,0],[3.32,2.91,7.52],(_x,y)=>y===13?teal:mint);
    c.form('scarf-loop-front-'+n,[s*4.3,13.95,6.1],[7.42,3.15,3.48],(x,y,z)=>{
      const hem = y-Math.floor(Math.abs(x)/6);
      return hem<=11?jade:hem===12?teal:y===14 && z>=9?'#95f5d2':mint;
    });
  }
  for(let i=0;i<8;i++){
    const short = 'scarf-tail-short-forward', long = 'scarf-tail-long-side';
    c.form(long,[10+0.71*i,13.8-0.73*i,6.35-i*0.5],[2.42,2.45,1.69],i===6?lemon:teal);
    if(i<6)c.form(short,[10+i,13.8-0.26*i,8.23-0.44*i],[2.32,1.86,1.42],i===4?cream:mint);
  }
  c.form('scarf-knot-side-front',[9.1,14.1,8.28],[3.25,2.94,2.2],teal);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    if(Math.abs(i)+Math.abs(j)<=2)c.tile('scarf-knot-side-front',9+i*0.88,14+j*0.88,10.61,Math.abs(i)+Math.abs(j)<2?lemon:gold,0.94,0.94,0.6);
  }
  c.form('head-core',[0,26.8,-0.55],[16.35,11.34,12.86],(x,y,z)=>{
    if (y<20 || (z<0 && y<23)) return iris;
    if(z<-9 && Math.abs(x)<=1) return violet;
    if(y>33) return lilac;
    return z>4?'#9f72d2':'#8761c8';
  },2.65);
  c.form('head-crown',[0,27,5.15],[15.48,10.68,8.16],(_x,_y,z)=>z>9?iris:lilac);
  c.form('eye-pad-left',[0,26.5,7.66],[13.92,9.25,6.68],(x,y,z)=>{
    if(y<20 || z<8)return chin;
    if(y>32 && Math.abs(x)>4) return '#ffe2c0';
    return cream;
  },2.44);
  for (const s of sides){
    const n=sideName(s);
    c.form('eye-pad-'+n,[s*7.48,24.45,8],[6.1,5.53,5.28],(_x,y)=>y<21?chin:cream);
    // Pale tips, rose lining, a single fold in the right ear.
    const height = s<0?21:18;
    for(let j=0;j<height;j++){
      const fold = s>0?Math.max(0,j-12):0;
      const x0 = s*(6.25+0.175*j+fold*0.56);
      const rx = j<3?3.1:j<height-4?3.7:[3.43,3.2,2.62,1.45][j-height+4];
      const cz = 1.3+j*0.099+fold*1.06;
      for(let x=Math.ceil(x0-rx);x<=x0+rx;x++){
        const dx=Math.abs(x-x0);
        const depth = Math.round(2.45*Math.sqrt(1-(dx/rx)**2));
        for(let k=-depth;k<=depth;k++){
          const lining = k===depth && dx<rx-1.49 && j>3 && j<height-2;
          const color = lining ? (j<8?'#df7587':j>height-6?'#ffb6ad':'#ff939a') : j<3?lilac:(k<0?'#efd7ce':milk);
          c.put('ear-'+n,x,35+j,Math.round(cz)+k,color);
        }
      }
    }
    c.form('ear-'+n,[s*6.5,36,1],[4.96,1.77,4.01],(_x,y)=>y===37?'#d1b1fa':violet);
  }
  // Small tuft cutting into the edge of the hood.
  c.form('eye-pad-left',[-2.4,34.6,10.1],[2.82,1.77,2.28],cream);
  // Inlaid enamel pin on the traveller's left temple.
  for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++){
    const r = Math.abs(x)+Math.abs(y)+0.8*Math.min(Math.abs(x),Math.abs(y));
    if(r>3.1)continue;
    const px=-11.76+x*0.82, py=33.27+y*0.82;
    const pz = 9.78 + 0.43*x-0.44*y;
    c.tile('head-crown',px,py,pz,r<1.2?lemon:gold,0.96,0.96,2.08);
  }
  features(c,false);
}

function tabby(c:Carving) {
  // The tail is a continuous tube along the croup and up to the curled tip.
  const knots = tailKnots;
  for(let i=0;i<knots.length-1;i++){
    const [x,y,z]=knots[i], [dx,dy,dz]=knots[i+1];
    for(let k=0;k<6;k++){
      const t=k/6;
      const r=i>5?2.68:2.83;
      c.form('tail-'+Math.min(4,Math.floor((i+t)*0.72)),
        [x+(dx-x)*t,y+(dy-y)*t,z+(dz-z)*t],[r,r,r],i+t>5.08?cream:(i+t)%1.9<0.63?russet:amber,2.2);
    }
  }
  for(const s of sides){
    const n=sideName(s);
    c.form('haunch-'+n,[s*5.28,8,-10.14],[4.34,5.2,5.32],orange);
    for(const f of [0,1]){
      const suffix = (f?'front-':'back-')+n;
      const z = f?4:-10;
      c.form('leg-'+suffix,[s*5.63,5.2,z],[3.13,4.2,3.42],(_x,y)=>y<=4?cream:amber);
      c.form('foot-'+suffix,[s*5.63,1.81,z+0.96],[3.34,2.28,4.06],(_x,y)=>y===0?chin:milk);
      for (const j of [-1,1]) c.tile('foot-'+suffix,s*5.63+j*1.07,1.01,z+4.83,'#d9ac8a',0.37,1.67,0.44);
    }
  }
  c.form('body',[0,10.52,-4.48],[9.25,6.94,12.39],(x,y,z)=>{
    if (y<=5 || z>4.72 && Math.abs(x)<=5) return cream;
    if (z<-1 && y>=9 && ((Math.abs(z)+Math.floor(Math.abs(x)*0.25))%6)<2) return russet;
    return y>=11?amber:orange;
  });
  c.form('body',[0,12.45,1.59],[10.02,1.86,9.13],(_x,y)=>y===11?jade:y===12?teal:mint,3.2);
  // Raised brass bell with a dark keyhole.
  c.form('body',[0,10.82,10.9],[2.66,2.64,2.52],(_x,y)=>y<10?'#d67d18':y>11?lemon:gold,2.05);
  c.tile('body',0,10.45,13.22,'#763b2e',1,1,0.63);
  c.tile('body',0,9.68,13.03,'#763b2e',0.45,1.16,0.44);
  c.tile('body',-1.12,11.94,13,cream,0.87,0.78,0.42);
  c.form('head-core',[0,20.6,4.04],[14.45,10.11,11.97],(x,y,z)=>{
    const a=Math.abs(x);
    if (y<14 || (z>=10 && y<16 && a<9) || (z>=11 && a<Math.max(0,22-y)*0.54)) return cream;
    if (z>=7 && ((a<=1 && y>=24) || (a>=4 && a<=5 && y>=25) ||
          (a===2 && y===26) || (a===3 && y===27))) return russet;
    if (z<8 && (a<=1 && y>=21 || (y===23 || y===26) && a>7 && z>=-3)) return russet;
    return y>=27?honey:y<=17?orange:amber;
  },2.63);
  for(const s of sides){
    const n=sideName(s);
    c.form('head-cheek-'+n,[s*9.5,17.9,7.05],[5.74,5.25,7.15],(x,y,z)=>{
      const stripe = (y===20 && z<=11) || (y===18 && z<=9);
      return y<=15 || z>=12 && y<=16 ? cream : stripe && Math.abs(x)>=12 && z<12?russet:amber;
    });
    for(let i=0;i<11;i++){
      const center=s*(8.86+0.32*i),half=6.14-i*0.532;
      for(let x=Math.ceil(center-half);x<=center+half;x++){
        const dx=Math.abs(x-center);
        const depth=Math.round((3.93-i*0.27)*Math.sqrt(1-(dx/half)**2));
        for(let j=-depth;j<=depth;j++){
          const inside = j===depth && dx<half-1.22 && i>0 && i<9;
          c.put('ear-'+n,x,26+i,Math.round(4.26-i*0.064)+j,inside?(i<=3?'#d85e52':'#ff9a92'):i>8?orange:j<0?orange:amber);
        }
      }
    }
  }
  features(c,true);
}

export function sculptCharacter(id:Character, bodies: BodyState[], gridSize:number) {
  const rig=new Map(bodies.map(state=>[state.part,state]));
  const c = new Carving();
  if(id==='kitty') tabby(c); else rabbit(c);
  const accents = bodies.filter(state=>state.semantic==='wanderer-garden');
  bodies.length=0;
  bodies.push(...accents);
  c.finish(rig,id,gridSize,bodies);
}

function pulse(t:number,period:number,duration:number,offset:number) {
  const p = (t+offset)%period / duration;
  return p>1 ? 0 : Math.sin(p*Math.PI)**2;
}

// Apply secondary motion around common pivots, then the skull and root.
// The pitch of each stride and the soft tail curve follow the navigation pose.
export function articulateCharacter(state:BodyState, joint:SkinJoint, time:number, motion:number, scanDamping:number, pose?:KittyNaturalPose):EvaluatedBody {
  if(joint.cat) return articulateKitty(state,joint,time,motion,pose);
  if (motion >= 1) return greet(state, joint, time);
  // Keep the accepted idle motion in Scan, including the capture/export path.
  const idle = idleWanderer(state, joint, time, motion);
  if (motion <= scanDamping) return idle;
  const scene = greet(state, joint, time);
  const weight = THREE.MathUtils.smoothstep(motion, scanDamping, 1);
  for (const k of transformKeys) idle[k] += (scene[k]-idle[k])*weight;
  return idle;
}

const transformKeys = ['x','y','z','scaleX','scaleY','scaleZ','rotationX','rotationY','rotationZ'] as const;

function idleWanderer(state:BodyState, joint:SkinJoint, time:number, motion:number):EvaluatedBody {
  const {unit,side,foot,z} = joint;
  let {x,y}=joint;
  const layer=state.motionLayer;
  let tilt=0, yaw=0, blink=1;
  const rotate=(px:number,py:number,r:number)=>{
    const dx=x-px, dy=y-py;
    x=px+dx*Math.cos(r)-dy*Math.sin(r);
    y=py+dx*Math.sin(r)+dy*Math.cos(r);
    tilt+=r;
  };
  if(layer==='wanderer-eye'){
    const pivot=27;
    blink=1-pulse(time,5.7,0.23,0.015*side+0.02)*0.91*motion;
    y=pivot+(y-pivot)*blink;
  }
  if(layer!=='anchored') {
    x+=0.19*Math.sin(time*0.65)*motion;
    y+=0.16*Math.sin(time*1.72)*motion;
  }
  if(layer==='wanderer-ear') {
    const twitch=pulse(time,side<0?7.3:9.1,0.67,side<0?0.5:3.2);
    rotate(side*6.5,36,-side*(0.117*twitch+0.014*Math.sin(time*1.66+side))*motion);
  }
  if(layer==='wanderer-scarf') rotate(9,14,0.106*Math.sin(time*2.6+state.phase)*motion);
  if(layer==='wanderer-head'||layer==='wanderer-eye'||layer==='wanderer-ear'||layer==='wanderer-scarf') {
    yaw=(Math.sin(time*0.48)*0.062+pulse(time,8.9,1.4,1.2)*0.044)*motion;
  }
  const angle=yaw;
  return {x:(x*Math.cos(angle)+z*Math.sin(angle))*unit,
    y:foot+(y+0.5)*unit,z:(z*Math.cos(angle)-x*Math.sin(angle))*unit,
    scaleX:state.scaleX,scaleY:state.scaleY*blink,scaleZ:state.scaleZ,rotationX:0,rotationY:angle,rotationZ:tilt,
    colorMix:0,opacity:1,visible:true};
}
