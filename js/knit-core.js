// Builds knitted fabric as one continuous yarn centreline.
// Shared by the offline model builder (Node) and the browser.
export const ROW = 0.74;      // row height, in stitch widths
export const LOOP = 1.3;      // height of a loop: it reaches through the row above
export const R = 0.175;       // yarn radius
export const PPL = 26;        // centreline points per loop
const D = 0.235;              // half depth of the fabric
const TAU = Math.PI * 2;
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;

/*
 fabric = {
   round: bool,
   rows: [ [ {s:+1|-1, parents:[i..], yo?, co?, dx?, dz?} ... ] ... ]   left → right, seen from the right side
   dirs: [ -1 | +1 ]  the direction the yarn travels in each row
   slit: [from,to]    rows of a tube worked flat, leaving an opening
   bindOff: bool
   place(x, y, z, n) → [X,Y,Z]    x is in stitches 0..n (n = stitches in that row), y in stitch widths
 }
*/
export function layYarn(f) {
  const { rows, round } = f;
  const child = rows.map(r => r.map(() => null));
  rows.forEach((row, r) => row.forEach((st, c) => (st.parents || []).forEach((p, k) => {
    child[r - 1][p] = { c, k, n: st.parents.length };
  })));
  const pts = [], rowStart = [], loopRow = [];
  const unit = (r) => rows[r].length;
  const foot = (r, c) => {           // normalised position 0..1 of a foot
    const st = rows[r][c]; return (c + 0.5 + (st.dx || 0)) / unit(r);
  };
  const put = (u, y, z, r) => {
    const n = unit(Math.min(r, rows.length - 1));
    const lift = round ? (1 - u) * ROW : 0;
    pts.push(...f.place(u * n, y + lift, z, n, r));
  };
  rows.forEach((row, r) => {
    rowStart.push(pts.length / 3);
    const n = row.length, dir = f.dirs[r], y0 = r * ROW;
    const flat = !round || (f.slit && r >= f.slit[0] && r <= f.slit[1]);
    for (let q = 0; q < n; q++) {
      const c = dir > 0 ? q : n - 1 - q, st = row[c], ch = child[r][c];
      const uf = foot(r, c);
      let uh = uf, sh = st.s, layer = 0, wh = 1 / n, dzh = st.dz || 0;
      if (ch) {
        const cs = rows[r + 1][ch.c];
        uh = foot(r + 1, ch.c); sh = cs.s; wh = 1 / unit(r + 1); dzh = ((cs.dz || 0) + (st.dz || 0)) / 2;
        // decreases: both heads sit behind the new loop, fanned out a little
        if (ch.n > 1) { layer = cs.lean > 0 ? ch.k : (ch.n - 1 - ch.k); uh += (ch.k - (ch.n - 1) / 2) * 0.32 * wh; }
        if (uh - uf > 0.5) uh -= 1; if (uf - uh > 0.5) uh += 1;
      }
      const nb = (d) => {             // midpoint towards a neighbour: where the yarn passes between loops
        let k = c + d, wrap = 0;
        if (k < 0 || k >= n) {
          if (flat) return null;
          wrap = d; k = (k + n) % n;
        }
        const o = row[k];
        return { u: (uf + foot(r, k) + wrap) / 2, z: -(st.s + o.s) / 2 * D + ((st.dz || 0) + (o.dz || 0)) / 2 };
      };
      const L = nb(-1), Rr = nb(1);
      const A = 0.255, seg = [];
      for (let i = 0; i < PPL; i++) {
        const t = (i + 0.5) / PPL, up = 0.5 - 0.5 * Math.cos(TAU * t);
        const low = 1 - ss(0.35, 0.65, up);
        const aLow = st.co ? 0.42 : st.yo ? 0.02 : A;
        const lx = (t - 0.5) + lerp(A, aLow, low) * Math.sin(2 * TAU * t);
        const k = ss(0.1, 0.95, up);
        let u = lerp(uf, uh, k) + lx * lerp(1 / n, wh, k);
        const wave = -Math.cos(2 * TAU * t);
        let z = lerp(st.s, sh, ss(0.44, 0.62, up)) * wave * D + lerp(st.dz || 0, dzh, k);
        if (layer) z -= sh * layer * R * 1.9 * ss(0.6, 1, up);
        if (st.co) z += (t < 0.5 ? 1 : -1) * R * 1.1 * low * ss(0, 0.12, Math.min(t, 1 - t));
        const side = t < 0.5 ? L : Rr, w = 1 - ss(0, 0.16, Math.min(t, 1 - t));
        if (side) {
          u += w * (side.u - (uf + (t < 0.5 ? -0.5 : 0.5) / n));
          z += w * (side.z - (-st.s * D + (st.dz || 0)));
        }
        seg.push([u, y0 + up * LOOP * (st.tall || 1), z]);
      }
      if (dir < 0) seg.reverse();
      for (const s of seg) put(s[0], s[1], s[2], r);
      loopRow.push(r);
    }
    // turning at a selvedge
    if (flat && r < rows.length - 1 && !(round && r === f.slit[1])) {
      const e = dir > 0 ? 1 + 0.12 / n : -0.12 / n;
      for (const k of [0.2, 0.4, 0.6, 0.8]) put(e, y0 + k * ROW, 0, r);
    }
  });
  if (f.bindOff) {
    rowStart.push(pts.length / 3);
    const r = rows.length, n = rows[r - 1].length, y0 = r * ROW, q = f.boDir || -1;
    const key = [[-.42, .02, -1], [-.22, .16, -.6], [-.14, .42, .75], [-.1, .66, .5], [.2, .86, .8], [.75, .78, .95], [1.18, .62, .55],
      [1.27, .58, -.1], [1.12, .62, -.75], [.7, .8, -.9], [.25, .84, -.55], [.13, .62, -.05], [.16, .4, .7], [.24, .16, -.6], [.42, .02, -1]];
    for (let i = 0; i < n; i++) {
      const c = q > 0 ? i : n - 1 - i, st = rows[r - 1][c];
      const path = key.map(([x, y, z]) => [c + 0.5 + (st.dx || 0) + q * x, y0 + y, z * D * 1.15 + (st.dz || 0)]);
      if (i === n - 1 && !round) path.splice(5, 5, [.3, 1.0, .3].map((v, k) => k ? (k === 1 ? y0 + v : v * D) : c + .5 + q * v));
      for (const p of resample(path, 30)) put(p[0] / n, p[1], p[2], r);
    }
  }
  rowStart.push(pts.length / 3);
  return { p: Float32Array.from(pts), rowStart };
}

export function catmull(P, t) {
  const n = P.length - 1, x = Math.min(0.99999, Math.max(0, t)) * n, i = Math.floor(x), f = x - i;
  const a = P[Math.max(0, i - 1)], b = P[i], c = P[Math.min(n, i + 1)], d = P[Math.min(n, i + 2)];
  return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
}
export function resample(P, n) {      // evenly spaced points on a smooth curve
  const M = P.length * 10, q = [], l = [0];
  for (let i = 0; i <= M; i++) { q.push(catmull(P, i / M)); if (i) l.push(l[i - 1] + Math.hypot(...q[i].map((v, k) => v - q[i - 1][k]))); }
  const out = []; let j = 0;
  for (let i = 0; i < n; i++) {
    const s = l[M] * i / (n - 1);
    while (j < M - 1 && l[j + 1] < s) j++;
    const f = (s - l[j]) / (l[j + 1] - l[j] || 1);
    out.push(q[j].map((v, k) => lerp(v, q[j + 1][k], f)));
  }
  return out;
}

class Grid {
  constructor(cell) { this.cell = cell; }
  fill(p) {
    const n = p.length / 3, c = this.cell;
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = p[i * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    this.lo = lo; this.nx = Math.floor((hi[0] - lo[0]) / c) + 3; this.ny = Math.floor((hi[1] - lo[1]) / c) + 3;
    this.map = new Map(); this.next = new Int32Array(n).fill(-1);
    for (let i = 0; i < n; i++) { const k = this.key(p, i); const h = this.map.get(k); if (h !== undefined) this.next[i] = h; this.map.set(k, i); }
  }
  key(p, i) { const c = this.cell, l = this.lo; return Math.floor((p[i * 3] - l[0]) / c) + 1 + this.nx * (Math.floor((p[i * 3 + 1] - l[1]) / c) + 1 + this.ny * (Math.floor((p[i * 3 + 2] - l[2]) / c) + 1)); }
  each(p, i, fn) {
    const k0 = this.key(p, i);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      let j = this.map.get(k0 + a + this.nx * (b + this.ny * c));
      while (j !== undefined && j !== -1) { fn(j); j = this.next[j]; }
    }
  }
}

// Lets the strands settle: they keep their length, resist bending and cannot pass through each other.
export function relax(p, { iters = 120, r = R, tether = 0.012, smooth = 0.12, shrink = 1, skip = 4, breaks = [], hook } = {}) {
  const n = p.length / 3, p0 = p.slice(), d = new Float32Array(p.length), brk = new Uint8Array(n + 1);
  breaks.forEach(b => brk[b] = 1);
  const rest = new Float32Array(n);
  for (let i = 0; i < n - 1; i++) rest[i] = Math.hypot(p[i * 3 + 3] - p[i * 3], p[i * 3 + 4] - p[i * 3 + 1], p[i * 3 + 5] - p[i * 3 + 2]) * shrink;
  for (let s = 0; s < 4; s++) { const o = rest.slice(); for (let i = 3; i < n - 4; i++) { let a = 0; for (let k = -3; k <= 3; k++) a += o[i + k]; rest[i] = a / 7; } }
  const grid = new Grid(2 * r + 0.06), min = 2 * r;
  for (let it = 0; it < iters; it++) {
    d.fill(0);
    for (let i = 1; i < n - 1; i++) {
      if (brk[i] || brk[i + 1]) continue;
      for (let k = 0; k < 3; k++) d[i * 3 + k] += smooth * ((p[i * 3 - 3 + k] + p[i * 3 + 3 + k]) / 2 - p[i * 3 + k]);
    }
    for (let i = 0; i < n - 1; i++) {
      if (brk[i + 1]) continue;
      const a = i * 3, x = p[a + 3] - p[a], y = p[a + 4] - p[a + 1], z = p[a + 5] - p[a + 2], l = Math.hypot(x, y, z) || 1e-6;
      const g = 0.3 * (l - rest[i]) / l;
      d[a] += x * g; d[a + 1] += y * g; d[a + 2] += z * g; d[a + 3] -= x * g; d[a + 4] -= y * g; d[a + 5] -= z * g;
    }
    if (it % (hook ? 6 : 3) === 0) grid.fill(p);
    for (let i = 0; i < n; i++) grid.each(p, i, j => {
      if (j <= i + skip) return;
      const a = i * 3, b = j * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l2 = x * x + y * y + z * z;
      if (l2 >= min * min || l2 < 1e-10) return;
      const l = Math.sqrt(l2), g = 0.2 * (min - l) / l;
      d[a] -= x * g; d[a + 1] -= y * g; d[a + 2] -= z * g; d[b] += x * g; d[b + 1] += y * g; d[b + 2] += z * g;
    });
    for (let i = 0; i < n; i++) {
      const a = i * 3; let x = d[a] + tether * (p0[a] - p[a]), y = d[a + 1] + tether * (p0[a + 1] - p[a + 1]), z = d[a + 2] + tether * (p0[a + 2] - p[a + 2]);
      const l = Math.hypot(x, y, z), m = 0.25 * r; if (l > m) { x *= m / l; y *= m / l; z *= m / l; }
      p[a] += x; p[a + 1] += y; p[a + 2] += z;
    }
    if (hook) hook(p);
  }
  return p;
}

// Contact shading: how much nearby yarn hides each point, as a constant plus a direction.
export function occlusion(p, r = R, skip = 5) {
  const n = p.length / 3, out = new Float32Array(n * 4), g = new Grid(4.2 * r); g.fill(p);
  for (let i = 0; i < n; i++) {
    let a0 = 0, x1 = 0, y1 = 0, z1 = 0;
    g.each(p, i, j => {
      if (Math.abs(j - i) <= skip) return;
      const x = p[j * 3] - p[i * 3], y = p[j * 3 + 1] - p[i * 3 + 1], z = p[j * 3 + 2] - p[i * 3 + 2], l2 = x * x + y * y + z * z;
      if (l2 > 17 * r * r) return;
      const l = Math.sqrt(l2) + 1e-6, w = Math.min(1, r * r / l2 * 1.0) * (1 - l2 / (17 * r * r));
      a0 += w; x1 += w * x / l; y1 += w * y / l; z1 += w * z / l;
    });
    out[i * 4] = a0; out[i * 4 + 1] = x1; out[i * 4 + 2] = y1; out[i * 4 + 3] = z1;
  }
  return out;
}

/* ---------- charts ---------- */
// chart(r, c) returns 'k' | 'p' | 'k2' (k2tog) | 'sk' (ssk) | 'o' (yarn over)
export function fromChart(nRows, n, chart, opt = {}) {
  const rows = [];
  const first = [];
  for (let c = 0; c < n; c++) first.push({ s: 1, co: true, dz: opt.dz ? opt.dz(0, c) : 0 });
  rows.push(first);
  for (let r = 1; r < nRows; r++) {
    const row = [];
    const syms = []; for (let c = 0; c < n; c++) syms.push(chart(r, c));
    for (let c = 0; c < n; c++) {
      const y = syms[c], st = { s: y === 'p' ? -1 : 1, dz: opt.dz ? opt.dz(r, c) : 0, dx: opt.dx ? opt.dx(r, c) : 0 };
      if (y === 'o') { st.yo = true; st.parents = []; }
      else if (y === 'k2') { st.parents = syms[c - 1] === 'o' ? [c - 1, c] : [c, c + 1]; st.lean = 1; }
      else if (y === 'sk') { st.parents = syms[c + 1] === 'o' ? [c, c + 1] : [c - 1, c]; st.lean = -1; }
      else st.parents = [opt.from ? opt.from(r, c) : c];
      row.push(st);
    }
    rows.push(row);
  }
  return rows;
}
export function cable({ start, half, every, first, front = 1 }) {   // crossing rows: first, first+every, ...
  const near = r => { const k = Math.max(0, Math.round((r + .0 - first) / every)); return first + k * every; };
  const inside = c => c >= start && c < start + 2 * half;
  const phase = (r) => { const x = r - near(r) + 0.5; return ss(-2.6, 2.6, x); };
  return {
    from: (r, c) => inside(c) && r >= first && (r - first) % every === 0 ? start + ((c - start + half) % (2 * half)) : c,
    dx: (r, c) => {
      if (!inside(c)) return 0;
      const rc = near(r), i = c - start, f = phase(r), left = i < half;
      if (r < rc) return (left ? half : -half) * f;
      return (left ? half : -half) * (1 - f);
    },
    dz: (r, c) => {
      if (!inside(c)) return 0;
      const rc = near(r), f = phase(r), left = c - start < half, b = 4 * f * (1 - f);
      const goesRight = r < rc ? left : !left;
      return 0.16 + (goesRight ? front : -front) * 0.52 * b;
    },
    inside,
  };
}
