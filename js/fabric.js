// Loads a pre-knitted model and shows it, whole or up to a given row.
import * as THREE from 'three';
import { YarnGeometry, yarnMaterial, densify, fuzz, strand } from './yarn.js';
import { R, catmull } from './knit-core.js';
const light = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
let index; const cache = new Map();
export const getIndex = async () => index ||= await (await fetch('models/index.json')).json();
async function load(name) {
  if (cache.has(name)) return cache.get(name);
  const m = (await getIndex())[name], res = await fetch(`models/${name}.bin`); if (!res.ok) throw Error('model ' + res.status);
  const b = await res.arrayBuffer(), q = new Uint16Array(b, 0, m.n * 3), s = new Int8Array(b, m.n * 6);
  const p = new Float32Array(q.length), sh = new Float32Array(s.length);
  for (let i = 0; i < p.length; i++) p[i] = m.lo[i % 3] + q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]);
  for (let i = 0; i < sh.length; i++) sh[i] = s[i] / 16;
  const d = { m, p, sh }; cache.set(name, d); return d;
}
export class Fabric extends THREE.Group {
  static async make(name, color) { const f = new Fabric(); f.name = name; f.data = await load(name); f.build(color); return f; }
  build(color) {
    const { m, p, sh } = this.data, big = m.n > 20000, k = big ? 1 : 2, d = densify(p, sh, k);
    this.k = k; this.mat = yarnMaterial(color);
    this.geo = new YarnGeometry(d.p.length / 3, big ? (light ? 6 : 9) : (light ? 12 : 18)).update(d.p, m.r * 1.13, { sh: d.sh, step: k });
    this.geo.boundingBox = new THREE.Box3(new THREE.Vector3(...m.lo).addScalar(-R), new THREE.Vector3(...m.hi).addScalar(R)); this.geo.boundingSphere = this.geo.boundingBox.getBoundingSphere(new THREE.Sphere());
    const mesh = this.mesh = new THREE.Mesh(this.geo, this.mat); mesh.castShadow = mesh.receiveShadow = true; this.add(mesh);
    this.hair = fuzz(p, m.r, sh, (big ? 170000 : 110000) * (light ? .4 : 1) | 0, color); this.add(this.hair);
    this.extras = new THREE.Group(); this.add(this.extras); this.finish(); this.tint(color); this.show(1e9);
  }
  finish() {
    const { m, p } = this.data, S = (pts, r = m.r, o) => { const s = strand(pts, r * 1.1, this.mat, o); this.extras.add(s); return s; };
    const n = m.n - 1, a = [p[0], p[1], p[2]], z = [p[n * 3], p[n * 3 + 1], p[n * 3 + 2]];
    if (m.chart) {
      this.tail = strand([a, [a[0] - .5, a[1] - .25, a[2]], [a[0] - .8, a[1] - 1.2, a[2] + .1], [a[0] - .55, a[1] - 2.3, a[2] + .3], [a[0] - .75, a[1] - 3.2, a[2] + .1]], m.r * 1.1, this.mat); this.add(this.tail);
      const q = z[0] < 0 ? -1 : 1; S([z, [z[0] + q * .5, z[1] + .05, z[2]], [z[0] + q * 1, z[1] - .7, z[2] + .3], [z[0] + q * .95, z[1] - 2, z[2] + .5], [z[0] + q * 1.2, z[1] - 3.2, z[2] + .3]]);
    }
    if (this.name === 'beanie') {              // cut strands tied into a pompom
      const c = [0, m.hi[1] + 1.9, 0], N = light ? 420 : 1100;
      for (let i = 0; i < N; i++) {
        const y = 1 - 2 * (i + .5) / N, q = Math.sqrt(1 - y * y), f = i * 2.39996, L = 2.75 + .3 * Math.sin(i * 7.7), j = k => .28 * Math.sin(i * k), v = [q * Math.cos(f), y, q * Math.sin(f)];
        const at = (t, b) => v.map((w, k) => c[k] + w * L * t + b * j(3.1 + k * 1.7));
        S([at(.25, 0), at(.62, .5), at(1, 1.1)], R * .8, { radial: 5, per: 4, taper: 1.6 });
      }
    }
    if (this.name === 'mitt') {                // the second of the pair, turned to show the cable
      const o = this.twin = new THREE.Group(); o.add(new THREE.Mesh(this.geo, this.mat), new THREE.LineSegments(this.hair.geometry, this.hair.material)); o.children[0].castShadow = o.children[0].receiveShadow = true;
      o.position.x = 14; o.rotation.y = 2.75; this.extras.add(o);
    }
    if (this.name === 'scarf') {               // rail and fringe
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(m.rad - .5, m.rad - .5, 32, 40), new THREE.MeshStandardMaterial({ color: '#c99a62', roughness: .55 })); rail.rotation.z = Math.PI / 2; rail.receiveShadow = rail.castShadow = true; this.add(rail);
      const ends = [[0, m.rowStart[1], -1], [m.rowStart[m.rowStart.length - 2], n, -1]];
      for (const [i0, i1] of ends) {
        let x0 = 1e9, x1 = -1e9, zc = 0, yy = 1e9; for (let i = i0; i < i1; i++) { x0 = Math.min(x0, p[i * 3]); x1 = Math.max(x1, p[i * 3]); zc += p[i * 3 + 2] / (i1 - i0); yy = Math.min(yy, p[i * 3 + 1]); }
        const near = x => { let b = 1e9, w = 0, y = 0; for (let i = i0; i < i1; i++) { const d = Math.abs(p[i * 3] - x); if (d < b) { b = d; w = p[i * 3 + 2]; y = p[i * 3 + 1]; } } return [w, y]; };
        for (let t = 0; t < 11; t++) {
          const x = x0 + .9 + (x1 - x0 - 1.8) * t / 10, zz = near(x)[0];
          for (let s = 0; s < 6; s++) { const a = s / 6 * 6.28, e = .2, w = Math.sin(t * 5 + s * 2.3), dx = Math.cos(a) * e, dz = Math.sin(a) * e; S([[x + dx * .7, yy + .75, zz + dz * 1.9], [x + dx * .75, yy + .1, zz + dz * 1.4], [x + dx * .8, yy - .7, zz + dz * .8], [x + dx * 1.6 + w * .05, yy - 3, zz + dz * 1.6], [x + dx * 2.6 + w * .3, yy - 6.4 - .3 * w, zz + dz * 2.6 + .2 * w]], R * .95, { radial: light ? 5 : 8, per: 7, taper: 0 }); }
          const ring = []; for (let s = 0; s <= 8; s++) { const a = s / 8 * 6.283; ring.push([x + Math.cos(a) * .42, yy - .55 + .06 * Math.sin(a), zz + Math.sin(a) * .42]); } S(ring, R, { radial: light ? 5 : 8, per: 4, taper: 0 });
        }
      }
    }
  }
  show(row) {       // reveal the yarn up to a row (fractions allowed)
    const rs = this.data.m.rowStart, last = rs.length - 1, x = Math.min(last, Math.max(0, row)), i = Math.min(last - 1, Math.floor(x)), pt = rs[i] + (rs[i + 1] - rs[i]) * (x - i);
    this.geo.upTo(pt * this.k); this.hair.geometry.setDrawRange(0, Math.floor(this.hair.userData.count * Math.min(1, pt / this.data.m.n)) * 6);
    this.extras.visible = x >= last - 1e-6; this.at = x;
  }
  get lastRow() { return this.data.m.rowStart.length - 1; }
  highlight(a, b = a) { const rs = this.data.m.rowStart, u = this.mat.userData.hi.value; if (a === null) u.set(-1, -1); else u.set(rs[a], rs[Math.min(b + 1, rs.length - 1)] - 1); }
  tint(c) { this.mat.color.set(c); this.mat.sheenColor.set(c).lerp(new THREE.Color('#fff'), .55); this.hair.material.color.set(c).lerp(new THREE.Color('#fff'), .28); }
  box() { const b = this.geo.boundingBox.clone(); if (this.name === 'beanie') b.max.y += 4.8; if (this.name === 'mitt') b.max.x += 14; if (this.name === 'scarf') b.min.y -= 6; return b; }
  dispose() { this.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
}
