import { fromChart, cable, ROW } from '../js/knit-core.js';
const flatDirs = n => Array.from({ length: n }, (_, r) => r % 2 ? -1 : 1);
const hang = (bend = .012) => (x, y, z, n) => {
  const u = x - n / 2; return [u, y, z - bend * u * u + .22 * Math.sin(y * .33 + u * .16)];
};
const swatch = (n, rows, chart, opt = {}, shown = chart) => ({
  rows: fromChart(rows, n, chart, opt), dirs: flatDirs(rows), bindOff: true, boDir: rows % 2 ? -1 : 1,
  place: opt.place || hang(), chart: { n, rows, chart: shown },
});
const ribDz = f => (r, c) => (f(c) === 'k' ? .2 : -.2) * Math.min(1, r / 2.5);
const tight = k => { const h = hang(); return (x, y, z, n) => h((x - n / 2) * k + n / 2, y, z, n); };
const rib = m => c => Math.floor((c + (m === 2 ? 0 : 0)) / m) % 2 ? 'p' : 'k';
const basket = (r, c) => { const a = Math.floor((r - 1) / 5), b = Math.floor(c / 4); return (a + b) % 2 ? 'p' : 'k'; };
const cb = cable({ start: 5, half: 3, every: 8, first: 7, front: -1 });
const cbChart = (r, c) => (cb.inside(c) ? 'k' : c < 2 || c > 13 ? 'k' : 'p');
// diamond of eyelets: each hole (o) sits beside its decrease
const lace = (r, c) => {
  if (c < 2 || c > 16 || r < 3 || r > 21 || r % 2 === 0) return 'k';
  const k = ((r - 3) / 2) % 8, m = 9, d = k < 4 ? k : 7 - k;      // 0..3..0
  const L = m - 1 - d * 2 + 0, Rr = m + 1 + d * 2;
  if (k < 4) { if (c === L) return 'o'; if (c === L - 1) return 'x1'; if (c === Rr) return 'o'; if (c === Rr + 1) return 'x2'; }
  else { if (c === L) return 'o'; if (c === L + 1) return 'x2'; if (c === Rr) return 'o'; if (c === Rr - 1) return 'x1'; }
  return 'k';
};
const laceRows = (n, rows) => {
  const g = fromChart(rows, n, (r, c) => { const s = lace(r, c); return s[0] === 'x' ? 'k' : s; });
  for (let r = 1; r < rows; r++) for (let c = 0; c < n; c++) {
    const s = lace(r, c);
    if (s === 'x1') { g[r][c].parents = [c, c + 1]; g[r][c].lean = 1; }      // yarn over on its right
    if (s === 'x2') { g[r][c].parents = [c - 1, c]; g[r][c].lean = -1; }
  }
  for (let r = 1; r < rows; r++) for (let c = 0; c < n; c++) {   // loops eased away from each hole
    if (g[r][c].yo) { if (g[r][c - 1]) g[r][c - 1].dx -= .3; if (g[r][c + 1]) g[r][c + 1].dx += .3; if (g[r - 1][c - 1]) g[r - 1][c - 1].dx -= .12; if (g[r - 1][c + 1]) g[r - 1][c + 1].dx += .12; }
  }
  return g;
};

/* ---- finished pieces ---- */
const polar = (rad, a, y, z) => [(rad + z) * Math.sin(a), y, (rad + z) * Math.cos(a)];
const TAU = Math.PI * 2;

function beanie() {
  const N = 56, brim = 10, body = 11, rows = [], dirs = [];
  const rb = c => Math.floor(c / 2) % 2 ? -1 : 1;
  rows.push(Array.from({ length: N }, () => ({ s: 1, co: true })));
  for (let r = 1; r < brim + body; r++) rows.push(Array.from({ length: N }, (_, c) =>
    ({ s: r < brim ? rb(c) : 1, dz: r < brim ? rb(c) * .24 * Math.min(1, r / 2) : 0, parents: [c] })));
  const counts = [];
  for (let k = 7; k >= 1; k--) { counts.push([k, true]); if (k > 2) counts.push([k, false]); }
  for (const [k, dec] of counts) {
    const row = [];
    for (let w = 0; w < 7; w++) for (let i = 0; i < k; i++) {
      const base = w * (dec ? k + 1 : k);
      row.push(dec && i === k - 1 ? { s: 1, parents: [base + i, base + i + 1], lean: 1 } : { s: 1, parents: [base + i] });
    }
    rows.push(row);
  }
  const total = rows.length, r0 = N / TAU, yb = (brim + body) * ROW, crown = (total - brim - body + .4) * ROW;
  // crown profile: a superellipse walked by arc length
  const prof = [], H = 8.2; let s = 0, last = null;
  for (let i = 0; i <= 400; i++) { const t = i / 400 * Math.PI / 2, x = r0 * Math.cos(t) ** .92, y = H * Math.sin(t) ** .95; if (last) s += Math.hypot(x - last[0], y - last[1]); prof.push([s, x, y]); last = [x, y]; }
  const at = q => { q = Math.min(.985, q) * s; let i = 1; while (i < 400 && prof[i][0] < q) i++; const [a, x0, y0] = prof[i - 1], [b, x1, y1] = prof[i]; const f = (q - a) / (b - a); return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, x1 - x0, y1 - y0]; };
  const place = (x, y, z, n) => {
    const a = x / n * TAU;
    if (y < yb) { const g = r0 * (1 - .075 * Math.exp(-(((y - 3.2) / 3.6) ** 2)) + .02 * Math.sin(y / yb * Math.PI)); return polar(g + .1 * Math.sin(a * 3 + 1) + .12 * Math.sin(2 * a), a, y, z); }
    const [px, py, dx, dy] = at((y - yb) / crown), l = Math.hypot(dx, dy) || 1, wob = (.1 * Math.sin(a * 3 + 1) + .12 * Math.sin(2 * a)) * px / r0;
    return polar(px + wob + z * dy / l, a, yb + py - z * dx / l, 0);
  };
  return { round: true, rows, dirs: rows.map(() => -1), place, crownTop: yb + H, r0 };
}
function cowl() {
  const N = 61, n = 26, r0 = N / TAU;
  const rows = fromChart(n, N, (r, c) => (r + c) % 2 ? 'p' : 'k');
  const place = (x, y, z, k) => { const a = x / k * TAU, h = y / (n * ROW); return polar(r0 * (1.02 - .1 * Math.sin(h * Math.PI) + .05 * h) + .35 * Math.sin(3 * a + h * 2) * (.4 + h) + .22 * Math.sin(5 * a - h * 3), a, y * .93 + .45 * h * Math.sin(2 * a + .6), z); };
  return { round: true, rows, dirs: rows.map(() => -1), bindOff: true, place };
}
function mitt() {
  const N = 32, n = 50, slit = [28, 37], r0 = N / TAU;
  const ribs = r => r < 14 || r > 42;
  const cab = cable({ start: 13, half: 3, every: 8, first: 19, front: -1 });
  const inC = (r, c) => !ribs(r) && r > 14 && r < 42 && cab.inside(c);
  const sym = (r, c) => ribs(r) ? (Math.floor((c + 1) / 2) % 2 ? 'p' : 'k') : (c === 12 || c === 19) ? 'p' : 'k';
  const live = r => r >= 16 && r <= 41;
  const rows = fromChart(n, N, sym, {
    from: (r, c) => live(r) ? cab.from(r, c) : c,
    dx: (r, c) => inC(r, c) && live(r) ? cab.dx(r, c) : 0,
    dz: (r, c) => ribs(r) ? (sym(r, c) === 'k' ? .15 : -.15) * Math.min(1, r / 2) : inC(r, c) && live(r) ? cab.dz(r, c) : (c === 12 || c === 19) ? -.15 : 0,
  });
  const dirs = rows.map((_, r) => r > slit[0] && r <= slit[1] && (r - slit[0]) % 2 ? 1 : -1);
  const place = (x, y, z, k) => {
    const v = y / ROW, mid = (slit[0] + slit[1]) / 2 + .8, half = (slit[1] - slit[0]) / 2 + .6;
    const o = Math.max(0, 1 - ((v - mid) / half) ** 2), gap = .33 * Math.sqrt(o) ;
    const a = Math.PI + gap / 2 + (x / k) * (TAU - gap) - Math.PI;
    const g = r0 * (.93 + .1 * Math.exp(-(((v - 32) / 11) ** 2)) - .03 * Math.exp(-(((v - 12) / 4) ** 2)));
    const X = (g + z) * Math.sin(a - Math.PI / 2 * 0) * 1.06, Z = (g + z) * Math.cos(a) * .86;
    return [X, y, Z];
  };
  return { round: true, rows, dirs, slit, bindOff: true, place };
}
function scarf() {
  const n = 22, N = 138;
  const c1 = cable({ start: 8, half: 3, every: 8, first: 9, front: -1 });
  const sym = (r, c) => {
    if (c < 3 || c > 18) return r % 2 ? 'p' : 'k';                      // garter edge
    if (r < 4 || r > N - 4) return r % 2 ? 'p' : 'k';
    if (c1.inside(c)) return 'k'; if (c === 6 || c === 7 || c === 14 || c === 15) return 'p';
    return 'k';
  };
  const live = r => r >= 5 && r <= N - 5;
  const rows = fromChart(N, n, sym, { from: (r, c) => live(r) ? c1.from(r, c) : c, dx: (r, c) => live(r) ? c1.dx(r, c) : 0, dz: (r, c) => live(r) ? (c1.inside(c) ? c1.dz(r, c) : sym(r, c) === 'p' && c > 2 && c < 19 ? -.14 : 0) : 0 });
  const LEN = N * ROW, rad = 1.6, arc = Math.PI * rad, front = LEN * .56;
  const place = (x, y, z, k) => {
    const u = x - k / 2, w = .3 * Math.sin(u * .33 + y * .07);
    if (y < front) { const h = front - y, g = Math.min(1, h / 8); return [u * .94 + g * .25 * Math.sin(y * .1), -h, rad + z + g * (w + .5 * Math.sin(h * .09))]; }
    if (y < front + arc) { const a = (y - front) / rad; return [u * .94, (rad + z) * Math.sin(a), (rad + z) * Math.cos(a)]; }
    const h = y - front - arc, g = Math.min(1, h / 8); return [u * .94 + g * .9 * Math.sin(h * .05), -h, -rad - z - g * (w * .8 + .4 * Math.sin(h * .1))];
  };
  return { rows, dirs: flatDirs(N), bindOff: true, boDir: N % 2 ? -1 : 1, place, rad };
}
export const models = {
  stockinette: () => swatch(15, 21, () => 'k'),
  garter: () => ({ ...swatch(15, 25, r => r % 2 ? 'k' : 'p', { place: (x, y, z, n) => hang()(x * 1.04 - .02 * n, y * .84, z * 1.25, n) }) }),
  rib1: () => swatch(17, 21, (r, c) => rib(1)(c), { dz: ribDz(rib(1)), place: tight(.84) }),
  rib2: () => swatch(18, 21, (r, c) => rib(2)(c), { dz: ribDz(rib(2)), place: tight(.88) }),
  seed: () => swatch(15, 21, (r, c) => (r + c) % 2 ? 'p' : 'k'),
  basket: () => swatch(16, 26, basket, { dz: (r, c) => r && basket(r, c) === 'p' ? .07 : 0 }),
  cable: () => swatch(16, 28, cbChart, { from: cb.from, dx: cb.dx, dz: (r, c) => cb.inside(c) ? cb.dz(r, c) : cbChart(r, c) === 'p' ? -.16 : 0 }, (r, c) => cb.inside(c) && (r === 7 || r === 15 || r === 23) ? 'c' : cbChart(r, c)),
  lace: () => { const f = swatch(19, 25, () => 'k'); f.rows = laceRows(19, 25); f.chart.chart = lace; f.r = .74; return f; },
  beanie, cowl, mitt, scarf,
};
