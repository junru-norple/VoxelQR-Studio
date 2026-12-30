import type { SkinJoint } from './characterArt';
import type { BodyState, EvaluatedBody } from './v8Hero';

export const GREETING_SECONDS = 9.6;

function ease(t: number, from: number, to: number) {
  const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return u * u * (3 - 2 * u);
}

function beat(t: number, start: number, peak: number, end: number) {
  return ease(t, start, peak) - ease(t, peak, end);
}

function hold(t: number, start: number, arrive: number, leave: number, end: number) {
  return ease(t, start, arrive) - ease(t, leave, end);
}

// The straight ear spots the sound first. The folded ear and the ear tips
// catch up independently, then settle after the head has stopped moving.
function ear(t: number, side: number) {
  const u = t - (side < 0 ? 0 : 0.14);
  const perk = hold(u, .32, .63, 1.41, 2.38);
  const flick = beat(u, .54, .78, 1.11) + .85 * beat(u, 3.09, 3.33, 3.68);
  const flop = beat(u, 2.13, 2.69, 3.61) + beat(u, 4.34, 4.79, 5.27)
    + .6 * beat(u, 5.58, 6.04, 6.54) + beat(u, 7.43, 8.12, 8.93);
  const slope = side * (.17 * perk - .085 * flick - (side < 0 ? .19 : .105) * flop)
    + .10 * beat(u, 2.54, 3.07, 3.93) - .09 * beat(u, 4.76, 5.32, 6.02)
    + .066 * beat(u, 5.65, 5.99, 6.42) - .064 * beat(u, 6.21, 6.65, 7.21);
  const bend = .13 * flop - .09 * perk + .11 * flick + .07 * beat(u, 8.25, 8.54, 9.28);
  return { slope, bend, cos: Math.cos(slope), sin: Math.sin(slope) };
}

function sample(t: number) {
  const cycle = t * 2 * Math.PI / GREETING_SECONDS;
  const listen = hold(t, .57, 1.16, 1.68, 2.54);
  const face = hold(t, 2.22, 2.97, 8.42, 9.53);
  const curious = hold(t, 2.51, 3.14, 3.67, 4.73);
  const dip = beat(t, 4.30, 4.72, 5.16);
  const lift = hold(t, 4.68, 5.37, 6.74, 7.42);
  const wave = beat(t, 5.32, 5.76, 6.09) + .78 * beat(t, 6.09, 6.43, 6.86);
  const bow = beat(t, 7.35, 7.97, 8.66);
  const rebound = beat(t, 8.25, 8.7, 9.32);
  const smile = hold(t, 4.51, 5.14, 8.27, 8.89);
  const happy = hold(t, 7.26, 7.52, 8.10, 8.45);
  const blink = Math.max(hold(t, 0, .09, .126, .25), beat(t, 1.99, 2.08, 2.22),
    beat(t, 4.08, 4.18, 4.34), beat(t, 6.65, 6.75, 6.90), happy);
  const sniff = beat(t, 1.17, 1.27, 1.41) + beat(t, 1.44, 1.53, 1.69)
    + beat(t, 3.27, 3.38, 3.52) + .8 * beat(t, 3.56, 3.65, 3.79);
  const gaze = .42 * hold(t, .48, .68, .91, 1.58) - .57 * hold(t, 2.10, 2.31, 2.47, 3.04)
    + .46 * hold(t, 8.42, 8.64, 8.93, 9.34);
  const rise = .24 * Math.sin(3 * cycle) + .47 * listen - .67 * dip + .47 * lift
    - .68 * bow + .23 * rebound;
  const lean = .47 * listen - .74 * curious + .80 * lift - .21 * wave;
  const torso = .065 * listen - .119 * face + .04 * wave;
  const yaw = .165 * listen - .39 * face - .045 * beat(t, 2.6, 2.93, 3.51) + .024 * wave;
  const pitch = -.092 * listen + .04 * curious + .065 * dip - .047 * lift + .19 * bow - .038 * rebound;
  const roll = -.061 * listen + .159 * curious - .097 * lift + .047 * wave + .046 * bow;
  const angle = -2.14 * lift - .79 * wave;
  const flutter = (u: number) => .072 * Math.sin(5 * cycle - u) + .20 * beat(t-u, 2.27, 2.81, 3.77)
    - .092 * beat(t-u, 4.35, 4.79, 5.10) + .24 * beat(t-u, 4.89, 5.37, 6.19)
    + .15 * beat(t-u, 6.03, 6.55, 7.22) - .12 * beat(t-u, 7.37, 7.98, 8.68);
  return {
    rise, lean, torso, yaw, pitch, roll, smile, happy, blink, sniff, gaze, bow, lift, wave, angle,
    left: ear(t, -1), right: ear(t, 1), shortTail: flutter(.06), longTail: flutter(.23),
    armReach: Math.sin(lift * Math.PI / 2), armCos: Math.cos(angle), armSin: Math.sin(angle),
    headLift: .21 * listen + .34 * curious - .19 * dip + .16 * lift - .29 * bow,
    wide: .10 * listen + .067 * curious - .128 * smile,
    cosRoll: Math.cos(roll), sinRoll: Math.sin(roll), cosPitch: Math.cos(pitch), sinPitch: Math.sin(pitch),
    cosYaw: Math.cos(yaw), sinYaw: Math.sin(yaw), cosTorso: Math.cos(torso), sinTorso: Math.sin(torso),
  };
}

// Every voxel in a frame reads the same pose. No integration or random
// state, so paused scrubbing and snapshot/restore follow the same path.
let lastTime = NaN;
let pose: ReturnType<typeof sample>;

export function greet(state: BodyState, joint: SkinJoint, time: number): EvaluatedBody {
  if (time !== lastTime) {
    lastTime = time;
    pose = sample(((time % GREETING_SECONDS) + GREETING_SECONDS) % GREETING_SECONDS);
  }
  const p = pose;
  const { side, unit, foot } = joint;
  const { motionLayer: layer, part } = state;
  let { x, y, z } = joint;
  let { scaleX, scaleY, scaleZ } = state;
  let roll = 0, pitch = 0, yaw = 0;
  const head = layer === 'wanderer-eye' || layer === 'wanderer-ear'
    || (layer === 'wanderer-head' && state.semantic !== 'wanderer-scarf');
  if (head) {
    if (layer === 'wanderer-ear') {
      const e = side < 0 ? p.left : p.right;
      const dx = x - side * 6.5, dy = y - 36;
      x = side * 6.5 + dx * e.cos - dy * e.sin;
      y = 36 + dy * e.cos + dx * e.sin;
      // A curved fold, with a stationary hinge at the hood.
      const flex = Math.max(0, dy) / 19;
      z += e.bend * flex * flex * 15;
      pitch = e.bend * flex * 1.55;
      roll = e.slope;
    } else if (layer === 'wanderer-eye') {
      const open = (1 + p.wide) * (1 - p.blink) + .09 * p.blink;
      x += p.gaze * (1 - p.blink);
      y = 27 + (y - 27) * open + .19 * p.smile;
      scaleY *= open;
      // Two overlapping dark tiles form each curved eyelid. Fold the
      // remaining rim, iris and glints behind it as the eye closes.
      if (state.scaleX > 3 * unit) {
        const half = joint.z < 14 ? -1 : 1;
        x += .82 * half * p.happy;
        y += .23 * p.happy;
        z += (14.41 - z + .06 * half) * p.blink;
        scaleX += (2.14 * unit - scaleX) * p.happy;
        scaleY += (.64 * unit - scaleY) * p.blink;
        roll = -.39 * half * p.happy;
      } else {
        z -= 1.57 * p.blink;
        scaleZ *= 1 - .86 * p.blink;
        scaleX *= 1 - .91 * p.blink;
      }
    } else if (part === 'nose') {
      y += .27 * p.sniff + .12 * p.smile;
      z += .17 * p.sniff;
      scaleX *= 1 + .085 * p.sniff;
    } else if (part === 'mouth') {
      const corner = Math.abs(x) > 1;
      x *= 1 + .24 * p.smile;
      scaleX *= 1 + .25 * p.smile;
      y += (corner ? .39 : .08) * p.smile + .08 * p.sniff;
      roll = Math.sign(x) * (corner ? -.32 : .19) * p.smile;
    } else if (part.startsWith('eye-pad-') && Math.abs(joint.y - 24.87) < .01) {
      y += .39 * p.smile;
      scaleX *= 1 + .19 * p.smile;
      scaleY *= 1 + .17 * p.smile;
    }

    // Rotate the whole hood, ears and face together around the neck.
    const dx = x * p.cosRoll - (y - 22) * p.sinRoll;
    const dy = x * p.sinRoll + (y - 22) * p.cosRoll;
    const dz = z * p.cosYaw - dx * p.sinYaw;
    x = dx * p.cosYaw + z * p.sinYaw + p.lean;
    y = 22 + dy * p.cosPitch - dz * p.sinPitch + p.rise + p.headLift;
    z = dz * p.cosPitch + dy * p.sinPitch + .83 * p.bow;
    pitch += p.pitch;
    yaw = p.yaw;
    roll += p.roll;
  } else if (layer !== 'anchored') {
    if (part === 'arm-left') {
      // Sweep the mitten outside the scarf, then roll it at the wrist.
      const dx = x + 10, dy = y - 11.5;
      x = -10 + dx * p.armCos - dy * p.armSin - 5.1 * p.armReach + .19 * p.wave;
      y = 11.5 + dx * p.armSin + dy * p.armCos + 2.15 * p.lift + .12 * p.wave;
      z += 1.22 * p.lift;
      roll = p.angle;
    } else if (part === 'shoulder-left') {
      const reach = p.lift * (1 + .9 * (-joint.x - 12) / 6);
      x -= 3.31 * reach;
      y += 2.45 * reach;
      z += 1.26 * reach;
      // The shoulder spans the gap from coat to moving cuff. Align each
      // block with the slope of that span and keep adjacent edges joined.
      roll = -.229 * p.lift;
      yaw = .13 * p.lift;
      scaleX *= 1 + .59 * p.lift;
      scaleY *= 1 + .06 * p.lift;
      scaleZ *= 1 + .04 * p.lift;
    } else if (part === 'arm-right') {
      x += .44 * p.lift;
      z -= .69 * p.lift;
    } else if (layer === 'wanderer-scarf') {
      roll = part === 'scarf-tail-long-side' ? p.longTail : p.shortTail;
      const dx = x - 9, dy = y - 14;
      x = 9 + dx * Math.cos(roll) - dy * Math.sin(roll);
      y = 14 + dy * Math.cos(roll) + dx * Math.sin(roll);
      z += .38 * dx * roll;
    }
    const follow = layer === 'wanderer-body' && part === 'body' ? ease(y, 2, 11) : 1;
    const dx = x * p.cosTorso + z * p.sinTorso;
    z += (z * p.cosTorso - x * p.sinTorso - z) * follow;
    x += (dx - x + p.lean) * follow;
    y += p.rise * follow;
    yaw += p.torso * follow;
  }
  return {
    x: x * unit, y: foot + (y + .5) * unit, z: z * unit, scaleX, scaleY, scaleZ,
    rotationX: pitch, rotationY: yaw, rotationZ: roll, colorMix: 0, opacity: 1, visible: true,
  };
}
