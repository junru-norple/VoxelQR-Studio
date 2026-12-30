import * as THREE from 'three';
import type { CanonicalQr } from '../core/qr';
import type { StudioThemeId } from '../themes';
import type { BodyState } from './v8Hero';

export type Landscape = Exclude<StudioThemeId, 'kitty' | 'wanderer'>;
export const isLandscape = (id: StudioThemeId): id is Landscape => id !== 'kitty' && id !== 'wanderer';

// Deepest ink, sunlit pigment, paper, and two colours for the planted ground.
const palettes: Record<Landscape, [number, number, number, number, number]> = {
  sakura: [0x261633, 0xf54180, 0xfff7ef, 0x184351, 0x459687],
  summer: [0x092b38, 0x36b650, 0xfffbde, 0x285350, 0x91bd50],
  maple:  [0x351329, 0xf14613, 0xfff5dd, 0x5a3040, 0xcc7538],
  ginkgo: [0x251a30, 0xffb100, 0xfff9e2, 0x374746, 0xbf8b23],
  snow:   [0x132044, 0x209ad9, 0xf3fbff, 0x274b6b, 0x91c7ce],
  sunset: [0x230e48, 0xff713d, 0xfff1d7, 0x372163, 0xbf4468],
  ocean:  [0x07183e, 0x00d4cc, 0xebfbff, 0x082f60, 0x067f9b],
};

// Give fully covered cells to the sculpture alone. A 5x5 set of rays per
// module rejects gaps and the uncertain outer edges of a moving crown.
export function surfaceOwners(size: number, bodies: readonly BodyState[], theme: Landscape) {
  const samples = new Uint32Array(size * size);
  const full = (1 << 25) - 1;
  if (theme === 'ocean') {
    samples.fill(full);
  } else {
    const scale = 5 * size / 33;
    const limit = 5 * size;
    for (const b of bodies) {
      if (b.semantic === 'sun-support' || b.baseY < 1) continue;
      const x = b.x * scale + limit / 2 - .5, z = b.z * scale + limit / 2 - .5;
      const cos = Math.cos(b.rotationY), sin = Math.sin(b.rotationY);
      const w = b.scaleX * scale * .49, d = b.scaleZ * scale * .49;
      const dx = Math.abs(cos) * w + Math.abs(sin) * d;
      const dz = Math.abs(sin) * w + Math.abs(cos) * d;
      for (let j = Math.max(0, Math.ceil(z-dz)); j < limit && j <= z+dz; j++) {
        for (let i = Math.max(0, Math.ceil(x-dx)); i < limit && i <= x+dx; i++) {
          if (Math.abs((i-x)*cos - (j-z)*sin) > w || Math.abs((i-x)*sin + (j-z)*cos) > d) continue;
          samples[Math.floor(j/5)*size + Math.floor(i/5)] |= 1 << (j%5*5 + i%5);
        }
      }
    }
  }
  return samples.map(v => v === full ? 1 : 0);
}

// Store two material indices per byte, not a rendered QR image. In each
// nibble, bit 0 = ink, bit 1 = protected pattern, bit 2 = owned by the hero.
export function packSurface(qr: CanonicalQr, owners: Uint32Array) {
  const width = Math.ceil(qr.size / 2);
  const data = new Uint8Array(width * qr.size);
  for (let r = 0; r < qr.size; r++) for (let c = 0; c < qr.size; c++) {
    const i = r * qr.size + c;
    const flags = Number(qr.matrix[r][c]) | (qr.reserved?.[i] ? 2 : 0) | (owners[i] << 2);
    data[r * width + (c >> 1)] |= flags << (4 * (c & 1));
  }
  return data;
}

const terrainPalettes = Object.fromEntries(Object.entries(palettes).map(([id, ramp]) =>
  [id, ramp.map(hex => new THREE.Color(hex))]));
const gold = new THREE.Color(0xffb632);
const ice = new THREE.Color(0xe4faff);

export function gardenRelief(theme: Landscape, x: number, z: number, bit: boolean, finder: boolean, target: THREE.Color) {
  const [,petal,,shade,moss] = terrainPalettes[theme];
  const t = Math.sin(x*2.17 + z*4.23) * .5 + .5;
  const r = Math.hypot(x,z);
  const a = Math.atan2(z,x);
  const ring = r + Math.sin(a*5 + .18*r)*1.18 + Math.sin(x*.67-z*.28)*.8;
  const bank = .5 + .5*Math.cos(ring*.96);
  const vein = Math.pow(.5 + .5*Math.cos(a*8 + .38*r), 6) * Math.max(0,1-r/13);
  let h = .07 + .09*t + .36*bank + .57*vein;
  if (theme === 'sunset') {
    const glitter = Math.max(0,1-Math.abs(x+1+Math.sin(z*2.8)*1.25)/(2.4+t*4.3));
    target.copy(shade).lerp(moss, .15 + .53*bank);
    target.lerp(gold,glitter * (.62+.38*t));
    h = .05 + .11*t + .12*bank;
  } else {
    target.copy(shade).lerp(moss, .16 + .32*bank + .24*t);
    const drift = Math.sin(x*.32+z*.52) + Math.sin(z*.97-x*.12)*.43;
    if (drift > .76 && t > .53 || vein > .34) target.lerp(petal, .52 + .4*t);
    if (theme === 'snow') target.lerp(ice,bank*.45);
  }
  if (finder) {
    if (bit) target.copy(petal).lerp(moss,.16).multiplyScalar(1.23);
    else target.copy(shade).multiplyScalar(.62);
    return bit ? .54 : .13;
  }
  if (bit) {
    h += theme === 'sunset' ? .19 : .30;
    target.multiplyScalar(1.13);
  } else target.multiplyScalar(.31);
  return h;
}

const pigment = `
  uniform sampler2D reliefCodes;
  uniform float grid, markerTexture;
  uniform vec3 ink, bloom, paper;
  varying vec3 surfacePoint;
  varying float skyFace;
  #ifdef SUN_DOME
    varying vec3 horizonColor;
  #endif

  vec3 paintSurface(vec3 original) {
    if (grid <= 0.) return original;
    vec2 cell = surfacePoint.xz + .5 * grid;
    float elevation = clamp(viewMatrix[1].z, 0., 1.);
    float slope = smoothstep(.46, .998, elevation);
    float overhead = smoothstep(.87, .999, elevation);
    float face = smoothstep(.18, .96, skyFace);
    if (min(cell.x,cell.y) < 0. || max(cell.x,cell.y) >= grid) {
      return mix(original, paper, slope);
    }
    ivec2 at = ivec2(floor(cell));
    int packedBits = int(texelFetch(reliefCodes, ivec2(at.x/2, at.y), 0).r * 255. + .5);
    int code = (packedBits >> (4*(at.x & 1))) & 7;
    bool dark = (code & 1) == 1;
    bool fixedCell = (code & 2) != 0;
    vec3 result;
    #ifdef RELIEF_GROUND
      // Empty space under the crown or the waves is not a backup copy
      // of the code. Only uncovered terrain carries its own modules.
      if ((code & 4) != 0 && !fixedCell) dark = false;
      result = dark ? ink * .80 + .155 * original : paper * .92 + .08 * original;
      if (fixedCell) result = mix(dark ? ink : paper, result, markerTexture);
      return mix(original, result, .018 * face + (1. - .018 * face) * slope);
    #else
      vec3 base = original;
      #ifdef SUN_DOME
        base = mix(base, horizonColor, (.18 * face + .82 * slope) * .97);
      #endif
      float y = dot(base,vec3(.299,.587,.114));
      vec3 chroma = clamp((base-y) * 1.55 + y, 0., 1.);
      vec3 tint = mix(bloom,chroma,.74);
      float brightness = dot(tint,vec3(.299,.587,.114));
      vec3 pigment = tint - brightness;
      // Make both halves of the value scale carry the original shape.
      // Use a larger separation at the centre of each sampling cell.
      float edge = max(abs(fract(cell.x)-.5),abs(fract(cell.y)-.5));
      float margin = smoothstep(.31,.46,edge);
      float shadow = .116 + .245 * y + .033 * margin;
      float highlight = .685 + .295 * y - .03 * margin;
      vec3 dyed = dark ? shadow + pigment * .89 : highlight + pigment * .82;
      result = mix(clamp(dyed,0.,1.),dark ? ink : paper, fixedCell ? 1. - .22 * markerTexture : .085);
      // Fixed world-space inlay, stronger on upward faces. The angular
      // response is identical for a hand orbit and the preset camera.
      float facing = (fixedCell ? .42 : .265) * face + .027;
      float strength = mix(facing, 1., .57 * slope + .43 * overhead);
      return mix(base, result, strength);
    #endif
  }
`;

export class SurfaceProjection {
  private readonly indices = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat);
  private readonly uniforms = {
    grid: { value: 0 }, markerTexture: { value: 1 }, reliefCodes: { value: this.indices },
    ink: { value: new THREE.Color() }, bloom: { value: new THREE.Color() },
    paper: { value: new THREE.Color() },
  };

  configure(qr: CanonicalQr, id: StudioThemeId, bodies: readonly BodyState[]) {
    this.uniforms.grid.value = 0;
    if (!isLandscape(id)) return;
    const [ink, bloom, paper] = palettes[id];
    this.uniforms.grid.value = qr.size;
    // Glossy yellow can split a finder into several local thresholds.
    // Keep the gold on data cells and give the markers a uniform finish.
    this.uniforms.markerTexture.value = id === 'ginkgo' ? 0 : 1;
    this.uniforms.ink.value.set(ink).convertLinearToSRGB();
    this.uniforms.bloom.value.set(bloom).convertLinearToSRGB();
    this.uniforms.paper.value.set(paper).convertLinearToSRGB();
    const owners = surfaceOwners(qr.size, bodies, id);
    // WebGL textures must be reallocated on a QR version change.
    const width = Math.ceil(qr.size / 2);
    if (this.indices.image.width !== width) this.indices.dispose();
    this.indices.image = { data: packSurface(qr, owners), width, height: qr.size };
    this.indices.needsUpdate = true;
    return owners;
  }

  apply(material: THREE.Material, kind: 'ground' | 'dome' | 'landscape') {
    material.customProgramCacheKey = () => 'surface-' + kind;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.defines ??= {};
      if (kind === 'ground') shader.defines.RELIEF_GROUND = 1;
      if (kind === 'dome') shader.defines.SUN_DOME = 1;
      shader.vertexShader = `
        varying vec3 surfacePoint;
        varying float skyFace;
        #ifdef SUN_DOME
          attribute vec3 horizon;
          varying vec3 horizonColor;
        #endif
      ` + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        mat4 objectFrame = modelMatrix;
        #ifdef USE_INSTANCING
          objectFrame *= instanceMatrix;
        #endif
        surfacePoint = (objectFrame * vec4(transformed,1.)).xyz;
        skyFace = normalize(mat3(objectFrame) * normal).y;
        #ifdef SUN_DOME
          horizonColor = horizon;
        #endif
      `);
      shader.fragmentShader = pigment + shader.fragmentShader.replace('#include <colorspace_fragment>', `
        #include <colorspace_fragment>
        gl_FragColor.rgb = paintSurface(gl_FragColor.rgb);
      `);
    };
  }

  enable(size: number) { this.uniforms.grid.value = size; }

  dispose() { this.indices.dispose(); }
}
