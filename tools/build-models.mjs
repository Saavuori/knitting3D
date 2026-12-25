// node tools/build-models.mjs [name...]  → models/<name>.bin + models/index.json
import fs from 'node:fs';
import { layYarn, relax, occlusion, R } from '../js/knit-core.js';
import { models } from './patterns.mjs';
const want = process.argv.slice(2), idx = fs.existsSync('models/index.json') ? JSON.parse(fs.readFileSync('models/index.json')) : {};
for (const [name, make] of Object.entries(models)) {
  if (want.length && !want.includes(name)) continue;
  const t = Date.now(), f = make(), y = layYarn(f), r = R * (f.r || 1);
  if (y.p.some(Number.isNaN)) throw Error(name + ': NaN');
  relax(y.p, { r, iters: +process.env.ITERS || 160 });
  const n = y.p.length / 3, ao = occlusion(y.p, r);
  let hit = 0, worst = 9;
  { // quality check: how many points still overlap another strand by more than 15%
    const cell = new Map(), k = (a, b, c) => a + ',' + b + ',' + c, g = .4;
    for (let i = 0; i < n; i++) { const q = k(...[0, 1, 2].map(j => Math.floor(y.p[i * 3 + j] / g))); (cell.get(q) || cell.set(q, []).get(q)).push(i); }
    for (let i = 0; i < n; i++) { const b = [0, 1, 2].map(j => Math.floor(y.p[i * 3 + j] / g)); let m = 9;
      for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (let e = -1; e < 2; e++) for (const j of cell.get(k(b[0] + a, b[1] + c, b[2] + e)) || []) if (Math.abs(i - j) > 5) m = Math.min(m, Math.hypot(y.p[i * 3] - y.p[j * 3], y.p[i * 3 + 1] - y.p[j * 3 + 1], y.p[i * 3 + 2] - y.p[j * 3 + 2]));
      if (m < 2 * r * .85) hit++; worst = Math.min(worst, m); }
  }
  const lo = [0, 1, 2].map(k => { let m = 1e9; for (let i = 0; i < n; i++) m = Math.min(m, y.p[i * 3 + k]); return m; });
  const hi = [0, 1, 2].map(k => { let m = -1e9; for (let i = 0; i < n; i++) m = Math.max(m, y.p[i * 3 + k]); return m; });
  const pos = new Uint16Array(n * 3), sh = new Int8Array(n * 4);
  for (let i = 0; i < n * 3; i++) pos[i] = Math.round((y.p[i] - lo[i % 3]) / (hi[i % 3] - lo[i % 3]) * 65535);
  for (let i = 0; i < n * 4; i++) sh[i] = Math.max(-127, Math.min(127, Math.round(ao[i] * 16)));
  fs.writeFileSync(`models/${name}.bin`, Buffer.concat([Buffer.from(pos.buffer), Buffer.from(sh.buffer)]));
  let len = 0; for (let i = 1; i < n; i++) len += Math.hypot(y.p[i * 3] - y.p[i * 3 - 3], y.p[i * 3 + 1] - y.p[i * 3 - 2], y.p[i * 3 + 2] - y.p[i * 3 - 1]);
  const stitches = f.rows.reduce((a, b) => a + b.length, 0);
  idx[name] = { n, lo, hi, rowStart: y.rowStart, stitches, rows: f.rows.length, len: Math.round(len), top: f.crownTop, r0: f.r0, rad: f.rad, r };
  if (f.chart) { const { n: w, rows, chart } = f.chart; idx[name].chart = Array.from({ length: rows - 1 }, (_, r) => Array.from({ length: w }, (_, c) => ({ k: 'k', p: 'p', o: 'o', x1: '/', x2: '\\', c: 'c' })[chart(r + 1, c)] || 'k').join('')); }
  console.log(name.padEnd(12), stitches, 'sts', n, 'pts', `overlap ${(hit / n * 100).toFixed(2)}% min ${(worst / (2 * r)).toFixed(2)}`, Date.now() - t, 'ms');
}
fs.writeFileSync('models/index.json', JSON.stringify(idx));
