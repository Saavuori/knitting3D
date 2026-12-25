// Turns a yarn centreline into plied, fibrous yarn.
import * as THREE from 'three';
import { catmull } from './knit-core.js';

const PLY = 4, TWIST = 2.5;
export const plyR = a => { const w = Math.PI * 2 / PLY; a = ((a % w) + w) % w - w / 2; return .42 * Math.cos(a) + Math.sqrt(.3364 - (.42 * Math.sin(a)) ** 2); };

export function yarnMaterial(color) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 1, specularIntensity: .35, sheen: .7, sheenRoughness: .75, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), .55), envMapIntensity: .75 });
  m.userData.hi = { value: new THREE.Vector2(-1, -1) };
  m.userData.hiColor = { value: new THREE.Color('#ffb300') };
  m.onBeforeCompile = s => {
    s.uniforms.uHi = m.userData.hi; s.uniforms.uHiC = m.userData.hiColor;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 along; attribute vec2 yuv; attribute float occ; attribute float pid;
      varying vec3 vAlong; varying vec2 vY; varying float vOcc; varying float vPid;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vAlong = normalize(normalMatrix * along); vY = yuv; vOcc = occ; vPid = pid;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAlong; varying vec2 vY; varying float vOcc; varying float vPid; uniform vec2 uHi; uniform vec3 uHiC;
      float h1(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
      float yShade; float yFib;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        float a = vY.y + vY.x*${TWIST.toFixed(2)}, w = ${(Math.PI * 2 / PLY).toFixed(5)};
        float k = fract(a/w) - .5;                                  // position across one ply
        float lod = clamp(1.4 - fwidth(a)*1.6, 0., 1.);
        float groove = smoothstep(.26,.5,abs(k));
        float id = floor(a/w);
        vec2 fp = vec2(vY.x*5.5 + id*7.3 - k*5., k*22. + vY.x*3.2);
        float lod2 = clamp(1.3 - length(fwidth(fp))*.9, 0., 1.);
        yFib = mix(.5, .5*vn(fp) + .5*vn(fp*vec2(1.9,2.7)+9.), lod2);
        float heather = vn(vec2(vY.x*1.3 + id*3.1, id*5.)) - .5;
        yShade = (1. - .3*groove*lod) * (.62 + .76*yFib) * (1. + .13*heather);
        float occl = exp(-1.35*max(0., vOcc));
        diffuseColor.rgb *= yShade * mix(vec3(occl), vec3(1.), .12 + .1*diffuseColor.rgb);
        float on = step(uHi.x, vPid) * step(vPid, uHi.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, uHiC*(.35+.65*yShade*occl), on*.72);
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float a = vY.y + vY.x*${TWIST.toFixed(2)}, w = ${(Math.PI * 2 / PLY).toFixed(5)};
        float k = fract(a/w) - .5; float lod = clamp(1.4 - fwidth(a)*1.6, 0., 1.);
        vec3 T = normalize(vAlong), B = normalize(cross(T, normal));
        vec3 across = normalize(B + T*.42);
        normal = normalize(normal + across*(k*.95*lod + (yFib-.5)*1.7) );
      }`);
  };
  return m;
}

// centreline p (xyz…), occlusion sh (4 per point) → BufferGeometry whose index order follows the yarn
export class YarnGeometry extends THREE.BufferGeometry {
  constructor(n, radial) {
    super();
    this.n = n; this.radial = radial;
    const v = n * (radial + 1), A = (T, k, norm) => { const a = new THREE.BufferAttribute(new T(v * k), k, norm); return a; };
    this.setAttribute('position', A(Float32Array, 3)); this.setAttribute('normal', A(Int16Array, 3, true));
    this.setAttribute('along', A(Int16Array, 3, true)); this.setAttribute('yuv', A(Float32Array, 2));
    this.setAttribute('occ', A(Float32Array, 1)); this.setAttribute('pid', A(Float32Array, 1));
    const ix = new Uint32Array((n - 1) * radial * 6); let q = 0;
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      ix[q++] = a; ix[q++] = a + 1; ix[q++] = b; ix[q++] = b; ix[q++] = a + 1; ix[q++] = b + 1;
    }
    this.setIndex(new THREE.BufferAttribute(ix, 1));
  }
  update(p, r, { sh, step = 1, taper = 0, plied = this.radial >= 12, ids } = {}) {
    const n = this.n, m = this.radial, P = this.attributes.position.array, N = this.attributes.normal.array, T = this.attributes.along.array,
      U = this.attributes.yuv.array, O = this.attributes.occ.array, I = this.attributes.pid.array;
    let nx = 0, ny = 0, nz = 1, s = 0, v = 0;
    const cs = [], sn = []; for (let j = 0; j <= m; j++) { cs.push(Math.cos(j / m * 6.283185307)); sn.push(Math.sin(j / m * 6.283185307)); }
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, c = i * 3;
      let tx = p[b] - p[a], ty = p[b + 1] - p[a + 1], tz = p[b + 2] - p[a + 2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz;
      let k = Math.hypot(nx, ny, nz); if (k < 1e-4) { nx = ty; ny = -tx; nz = 0; if (Math.hypot(nx, ny) < 1e-3) nx = 1; k = Math.hypot(nx, ny, nz); } nx /= k; ny /= k; nz /= k;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
      if (i) s += Math.hypot(p[c] - p[c - 3], p[c + 1] - p[c - 2], p[c + 2] - p[c - 1]);
      let rr = r; if (taper) rr *= Math.min(1, .35 + Math.min(i, n - 1 - i) / taper);
      const id = ids ? ids[i] : i / step;
      for (let j = 0; j <= m; j++, v++) {
        const x = nx * cs[j] + bx * sn[j], y = ny * cs[j] + by * sn[j], z = nz * cs[j] + bz * sn[j];
        const q = rr * (plied ? plyR(j / m * 6.283185307 + s * TWIST * .175 / r) * 1.04 : 1);
        P[v * 3] = p[c] + x * q; P[v * 3 + 1] = p[c + 1] + y * q; P[v * 3 + 2] = p[c + 2] + z * q;
        N[v * 3] = x * 32767; N[v * 3 + 1] = y * 32767; N[v * 3 + 2] = z * 32767;
        T[v * 3] = tx * 32767; T[v * 3 + 1] = ty * 32767; T[v * 3 + 2] = tz * 32767;
        U[v * 2] = s * .175 / r; U[v * 2 + 1] = j / m * 6.283185307; I[v] = id;
        O[v] = sh ? .1 * sh[i * 4] + .42 * Math.max(-.2, sh[i * 4 + 1] * x + sh[i * 4 + 2] * y + sh[i * 4 + 3] * z) : 0;
      }
    }
    for (const k in this.attributes) this.attributes[k].needsUpdate = true;
    return this;
  }
  upTo(points) { this.setDrawRange(0, Math.max(0, Math.min(this.n - 1, Math.floor(points))) * this.radial * 6); }
}

export function densify(p, sh, k) {
  if (k === 1) return { p, sh };
  const n = p.length / 3, m = (n - 1) * k + 1, q = new Float32Array(m * 3), s2 = sh && new Float32Array(m * 4);
  for (let i = 0; i < m; i++) {
    const a = Math.min(n - 2, Math.floor(i / k)), f = i / k - a, i0 = Math.max(0, a - 1), i3 = Math.min(n - 1, a + 2);
    for (let c = 0; c < 3; c++) {
      const A = p[i0 * 3 + c], B = p[a * 3 + c], C = p[a * 3 + 3 + c], D = p[i3 * 3 + c];
      q[i * 3 + c] = .5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f);
    }
    if (sh) for (let c = 0; c < 4; c++) s2[i * 4 + c] = sh[a * 4 + c] * (1 - f) + sh[a * 4 + 4 + c] * f;
  }
  return { p: q, sh: s2 };
}

// loose fibres standing off the surface
export function fuzz(p, r, sh, count, color) {
  const n = p.length / 3, pos = new Float32Array(count * 18), col = new Float32Array(count * 18); let q = 0, seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, base = [0, 0, 0];
  for (let h = 0; h < count; h++) {
    const i = Math.min(n - 2, Math.floor((h + rnd()) / count * (n - 1))), c = i * 3;
    let tx = p[c + 3] - p[c], ty = p[c + 4] - p[c + 1], tz = p[c + 5] - p[c + 2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    let ax = rnd() - .5, ay = rnd() - .5, az = rnd() - .5; const d = ax * tx + ay * ty + az * tz; ax -= d * tx; ay -= d * ty; az -= d * tz; const m = Math.hypot(ax, ay, az) || 1; ax /= m; ay /= m; az /= m;
    const occ = sh ? sh[i * 4 + 1] * ax + sh[i * 4 + 2] * ay + sh[i * 4 + 3] * az : 0;
    const L = r * (.45 + rnd() * rnd() * rnd() * 2.6) * (occ > .5 ? .3 : 1), dir = rnd() < .5 ? -1 : 1, lean = .5 + rnd() * 1.1, cx = (rnd() - .5) * 1.2, cy = (rnd() - .5) * 1.2, cz = (rnd() - .5) * 1.2;
    const at = t => [0, 1, 2].map(k => p[c + k] + [ax, ay, az][k] * (r * .92 + L * t * (1 - .35 * t) * .7) + [tx, ty, tz][k] * dir * lean * L * t + [cx, cy, cz][k] * L * t * t * .6);
    let a = at(0); const sd = Math.exp(-1.1 * Math.max(0, occ)) * (.75 + rnd() * .5);
    for (let s = 1; s <= 3; s++) { const b = at(s / 3); for (let k = 0; k < 3; k++) { pos[q + k] = a[k]; pos[q + 3 + k] = b[k]; } for (let k = 0; k < 6; k++) col[q + k] = sd; q += 6; a = b; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.LineBasicMaterial({ color, vertexColors: true, transparent: true, opacity: .38, depthWrite: false });
  const o = new THREE.LineSegments(g, mat); o.userData.count = count; return o;
}

export function strand(points, r, mat, { radial = 14, per = 14, taper = 6 } = {}) {   // a loose piece of yarn through the given points
  const n = (points.length - 1) * per + 1, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p.set(catmull(points, i / (n - 1)), i * 3);
  const g = new YarnGeometry(n, radial).update(p, r, { taper }); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.p = p; return m;
}
