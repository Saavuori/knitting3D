// Animated needlework: needles and yarn posed by keyframes, with strands settling against needles every frame.
import * as THREE from 'three';
import { YarnGeometry, yarnMaterial, fuzz } from './yarn.js';
import { layYarn, relax, occlusion, resample, catmull, ROW, LOOP, R } from './knit-core.js';

const NR = .34, G = NR + R * 1.06, F = .24, XA = 4, N = 7;
const y3 = 3 * ROW, y4 = 4 * ROW, yL = y3 + 1.55, yR = y4 + 1.55, UP = .6, yLi = yL + UP, yC = yLi - .74;
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const pose = (t, d) => ({ t, d: unit(d) });
const mix = (a, b, f) => typeof a === 'number' ? a + (b - a) * f : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], f)) : a && typeof a === 'object' ? Object.fromEntries(Object.keys(a).map(k => [k, mix(a[k], b[k], f)])) : a;
const atX = (n, x) => { const s = Math.max(.1, (x - n.t[0]) / n.d[0]); return add(n.t, n.d, s); };

// Every loop is seven points, right to left: foot, leg, front, top, back, leg, foot.
const held = (n, x, xf = x, yf = y4, s = 1) => { const c = atX(n, x); return [[xf + .4, yf, -s * F], [xf + .2, yf + .42, s * F], [c[0] + .17, c[1] - .12, c[2] + G], [c[0], c[1] + G, c[2]], [c[0] - .17, c[1] - .12, c[2] - G], [xf - .2, yf + .42, s * F], [xf - .4, yf, -s * F]]; };
const caught = (xf, yf, xh = xf, s = 1, sh = 1, dz = 0) => { const m = (xf + xh) / 2; return [[xf + .4, yf, -s * F], [xf + .2, yf + .4, s * F + dz * .5], [m + .33, yf + .88, sh * F + dz], [xh, yf + LOOP, -sh * F + dz * .6], [m - .33, yf + .88, sh * F + dz], [xf - .2, yf + .4, s * F + dz * .5], [xf - .4, yf, -s * F]]; };
const line = (a, b, n) => Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)));
const along = (P, n) => resample(P, n);

const HB = [XA + 1.9, yL + 3.4, -3.2], HF = [XA + 1.5, y4 - 2.6, 3.2];
const Lrest = pose([XA + .75, yL, 0], [-1, -.05, .03]), Rrest = pose([XA + .3, yR, 0], [1, -.05, .03]);
const Lup = pose([XA + .75, yLi, 0], [-1, -.05, .03]), Loff = pose([XA - .5, yL, 0], [-1, -.05, .03]);
const leftOnes = (n, to = XA - 1, first = XA - 1.25) => { const o = []; for (let c = 0; c <= to; c++) o.push(held(n, first - (to - c) * 1.0, c, y3)); return o; };
const rightOnes = (n, s = 1) => [6, 5].map(c => held(n, c, c, y4, s));

/* one frame of the scene: which loops hang where */
function frame({ L, R: Rn, C, old, nw, hand, done, left, s = 1 }) {
  return { L, R: Rn, ...(C ? { C } : {}), left: left || leftOnes(L), old, done: done || rightOnes(Rn, s), nw, hand };
}

function knitKeys({ two = false, yo = false } = {}) {
  const shift = two ? -.45 : 0, cx = XA + shift / 2;
  const foot0 = yo ? XA + .15 : XA;
  const start = [XA + .5, y4, -F];
  const Pc = [cx, yC, 0], d = unit([.8, .12, .6]);
  const Rin = pose(add(Pc, d, -1.4), d), W = add(Pc, d, -.78);
  const Rpre = pose([XA + .2, yC - .05, 1.2], d);
  const Rout = pose([cx - .6, yC - .05, 1.05], [.93, .1, .3]), Wo = add(Rout.t, Rout.d, .5);
  const olds = n => two ? [held(n, XA - .75, XA - 1, y3), held(n, XA, XA, y3)] : [held(n, XA, XA, y3)];
  const open = n => { const c = atX(n, cx); const f = (xf, o) => [[xf + .4, y3, -F], [cx + .36 + o, yC - .1, -.36], [cx + .2 + o, c[1] - .02, G], [cx + o, c[1] + G, 0], [cx - .2 + o, c[1] - .02, -G], [cx - .36 + o, yC - .1, .3], [xf - .4, y3, -F]]; return two ? [f(XA - 1, -.24), f(XA, .2)] : [f(XA, 0)]; };
  const around = n => { const c = atX(n, cx); const f = (xf, o) => [[xf + .4, y3, -F], [cx + .32 + o, yC - .45, .05], [cx + .2 + o, c[1] - .02, G], [cx + o, c[1] + G, 0], [cx - .2 + o, c[1] - .02, -G], [cx - .32 + o, yC - .45, .05], [xf - .4, y3, -F]]; return two ? [f(XA - 1, -.2), f(XA, .18)] : [f(XA, 0)]; };
  const rest = along([start, [XA + .6, y4 + .5, -1], [XA + 1.2, yL + 1.6, -2.2], HB], 8), nwRest = rest.slice(0, 7);
  const handAt = (...q) => q;
  const L = two ? pose([XA + .75, yL, 0], [-1, -.05, .03]) : Lrest;
  const lf = (n, z) => leftOnes(n, two ? XA - 2 : XA - 1, two ? XA - 1.9 : XA - 1.25);
  const pre = yo ? { yo: null } : {};
  const mk = o => frame({ ...o, left: lf(o.L) });
  const half = [[XA + .5, y4, -F], [XA - .1, yC - .85, -.8], add(W, [-.45, -.55, -.2]), add(W, [-.95, -.15, -.25]), add(W, [-1.0, .55, -.6]), add(W, [-.4, 1.3, -1.2]), add(W, [.4, 1.9, -1.8])];
  const wrapped = [[XA + .5, y4, -F], [XA - .05, yC - .8, -.75], add(W, [-.12, -.2, G]), add(W, [.02, G, .05]), add(W, [.16, .05, -G - .05]), add(W, [.75, .55, -.95]), add(W, [1.2, 1.3, -1.5])];
  const through = [[XA + .5, y4, -F - .1], [cx + .14, yC - .22, -.05], add(Wo, [.16, -.08, G]), add(Wo, [0, G, 0]), add(Wo, [-.16, -.1, -G]), [cx - .14, yC - .22, -.05], [cx - .1, y4 + .3, -.7]];
  const midR = pose(add(Pc, d, -.5), d), Wm = add(Pc, d, -.22);
  const mid = [[XA + .5, y4, -F - .1], [cx + .2, yC - .5, -.6], add(Wm, [-.12, -.2, G]), add(Wm, [.02, G * .9, .05]), add(Wm, [.16, .0, -G]), [cx + .1, yC - .2, -.95], [cx + .3, yC + .2, -1.4]];
  const fin = held(Rrest, XA, XA, y4);
  const settle = two ? [caught(XA - 1, y3, XA + .0, 1, 1, -.12), caught(XA, y3, XA + .02, 1, 1, -.42)] : [caught(XA, y3)];
  const k = [
    mk({ L, R: Rrest, old: olds(L), nw: nwRest, hand: rest[7] }),
    mk({ L: Lup, R: Rpre, old: olds(Lup), nw: nwRest, hand: HB }),
    mk({ L: Lup, R: Rin, old: open(Lup), nw: nwRest, hand: HB }),
    mk({ L: Lup, R: Rin, old: open(Lup), nw: half, hand: [XA + .4, yL + 3.2, -3.4] }),
    mk({ L: Lup, R: Rin, old: open(Lup), nw: wrapped, hand: HB }),
    mk({ L: Lup, R: midR, old: open(Lup), nw: mid, hand: HB }),
    mk({ L: Lup, R: Rout, old: around(Lup), nw: through, hand: HB }),
    mk({ L: { ...Loff, t: two ? [XA - 1.3, yL, 0] : Loff.t }, R: pose([XA - .5, yR - .15, .4], [1, -.05, .08]), old: around(Lup).map((o, i) => mix(o, settle[i], .55)), nw: mix(through, fin, .6), hand: HB }),
    mk({ L: { ...Loff, t: two ? [XA - 1.4, yL, 0] : Loff.t }, R: pose([XA - .75, yR, 0], [1, -.05, .03]), old: settle, nw: fin, hand: [XA - .3, yL + 3.2, -3.2] }),
  ];
  return k;
}
function purlKeys() {
  const d = unit([.9, -.36, .2]), Pc = [XA, yLi + .02, .74], Rin = pose(add(Pc, d, -1.35), d), W = add(Pc, d, -.78);
  const start = [XA + .5, y4, F], rest = along([start, [XA + .55, y4 - .1, 1.0], [XA + .9, y4 - .9, 1.9], HF], 8), nwRest = rest.slice(0, 7);
  const foot = [[XA + .4, y3, -F], [XA - .4, y3, -F]];
  const open = [foot[0], [XA + .34, yLi - .75, .5], [XA + .2, yLi - .08, .74 + G], [XA + .02, yLi + G + .28, .45], [XA - .2, yLi, -G], [XA - .28, yLi - .8, -.1], foot[1]];
  const around = [foot[0], [XA + .32, yC - .4, .05], [XA + .2, yLi, G], [XA, yLi + G, 0], [XA - .2, yLi, -G], [XA - .32, yC - .4, .05], foot[1]];
  const wrapped = [start, [XA + .55, yLi - .6, 1.5], add(W, [.3, .05, G + .02]), add(W, [.04, G, .02]), add(W, [-.16, .02, -G]), add(W, [-.32, -.45, .1]), add(W, [-.1, -.8, .9])];
  const half = [start, [XA + .55, yLi - .5, 1.6], add(W, [.35, .35, G + .3]), add(W, [.05, 1.0, .5]), add(W, [-.35, 1.2, .3]), add(W, [-.8, 1.0, .8]), add(W, [-.9, .6, 1.8])];
  const Rm = pose([XA + .02, yC - .1, .42], [.97, .2, .16]), Wm = add(Rm.t, Rm.d, .28);
  const mid = [start, [XA + .4, yC - .3, .9], add(Wm, [.14, -.08, G]), add(Wm, [0, G * .95, 0]), add(Wm, [-.14, -.1, -G * .8]), [XA - .2, yC - .5, .3], [XA - .1, yC - .6, 1.1]];
  const Ro = pose([XA - .65, yC - .05, -1.0], [.95, .12, -.18]), Wo = add(Ro.t, Ro.d, .55);
  const through = [[XA + .5, y4, F + .1], [XA + .14, yC - .22, .05], add(Wo, [.16, -.1, G]), add(Wo, [0, G, 0]), add(Wo, [-.16, -.1, -G]), [XA - .14, yC - .24, .0], [XA - .1, y4 + .25, .75]];
  const Re = pose([XA - .75, yR, 0], [1, -.05, .03]), fin = held(Rrest, XA, XA, y4, -1), settle = caught(XA, y3, XA, 1, -1);
  const mk = o => frame({ s: -1, ...o }), H2 = [XA + .9, y4 - 2.8, 3.2];
  return [
    mk({ L: Lrest, R: Rrest, old: [held(Lrest, XA, XA, y3)], nw: nwRest, hand: HF }),
    mk({ L: Lup, R: pose([XA + .6, yLi - .15, .75], d), old: [held(Lup, XA, XA, y3)], nw: nwRest, hand: HF }),
    mk({ L: Lup, R: Rin, old: [open], nw: nwRest, hand: HF }),
    mk({ L: Lup, R: Rin, old: [open], nw: half, hand: [XA - 1.6, yL - .6, 4] }),
    mk({ L: Lup, R: Rin, old: [open], nw: wrapped, hand: H2 }),
    mk({ L: Lup, R: Rm, old: [mix(open, around, .7)], nw: mid, hand: H2 }),
    mk({ L: Lup, R: Ro, old: [around], nw: through, hand: H2 }),
    mk({ L: Loff, R: pose([XA - .5, yR - .15, -.35], [1, -.05, 0]), old: [mix(around, settle, .55)], nw: mix(through, fin, .6), hand: H2 }),
    mk({ L: Loff, R: Re, old: [settle], nw: fin, hand: [XA + .1, y4 - 2.9, 3] }),
  ];
}
function yoKeys() {
  // the yarn comes forward, passes over the right needle, and the next stitch is knitted normally
  const x = XA + .3;
  const s = [XA + .5, y4, -F];
  const over = n => { const c = atX(n, x); return [[x + .42, y4 + .1, .05], [x + .3, c[1] - .6, c[2] + .55], [c[0] + .15, c[1] - .1, c[2] + G], [c[0], c[1] + G, c[2]], [c[0] - .12, c[1], c[2] - G], [x - .22, c[1] - .7, c[2] - .5], [x - .35, y4 + .35, -.5]]; };
  const R0 = pose([XA - .3, yR, 0], [1, -.05, .03]);
  const fwd = along([s, [XA + .45, y4 + .15, .5], [XA + .6, y4 - .6, 1.7], HF], 15), bk = along([s, [XA + .6, y4 + .5, -1], [XA + 1.2, yL + 1.6, -2.2], HB], 15);
  const mk = (R, yo, nw, hand) => ({ ...frame({ L: Loff2, R, old: [held(Loff2, XA - .62, XA, y3)], nw, hand, left: leftOnes(Loff2, XA - 1, XA - 1.62) }), yo });
  const Loff2 = pose([XA - .1, yL, 0], [-1, -.05, .03]);
  const o = over(R0), tailB = along([o[6], [x - .2, yL + .6, -1.4], [XA + .8, yL + 2, -2.4], HB], 8);
  const up = [s, [XA + .5, y4 + .5, .8], [x + .3, yR + .1, 1.1], [x + .1, yR + 1.1, .7], [x, yR + 1.6, -.2], [x + .1, yR + 1.7, -1], [x + .4, yR + 1.8, -1.6]];
  // following stitch: slide its new loop up and through
  const nx = XA - .55, R1 = pose([nx - .72, yR, 0], [1, -.05, .03]), R2 = pose([nx - .5, yC + .05, 1.0], [.95, .1, .22]), Wo = add(R2.t, R2.d, .5), o2 = over(R2), o1 = over(R1);
  const pull = [o2[6], [nx + .14, y4 + .5, -.05], add(Wo, [.16, -.08, G]), add(Wo, [0, G, 0]), add(Wo, [-.16, -.1, -G]), [nx - .14, y4 + .5, -.05], [nx - .2, y4 + .3, -.7]];
  const L3 = pose([nx - .75, yL, 0], [-1, -.05, .03]);
  const held2 = held(L3, nx, XA, y3), end = held(R1, nx, nx, y4);
  const oldAround = [[XA + .4, y3, -F], [nx + .4, y4 + .3, .05], [nx + .22, yL, G], [nx, yL + G, 0], [nx - .22, yL, -G], [nx - .35, y4 + .3, .05], [XA - .4, y3, -F]];
  const mk2 = (L, R, old, yo, nw, hand) => ({ ...frame({ L, R, old: [old], nw, hand, left: leftOnes(L, XA - 1, XA - 1.75) }), yo });
  return [
    mk(R0, bk.slice(0, 7), bk.slice(7, 14), HB), mk(R0, fwd.slice(0, 7), fwd.slice(7, 14), HF),
    mk(R0, up, along([[x + .4, yR + 1.8, -1.6], HB], 8).slice(0, 7), HB), mk(R0, o, tailB.slice(0, 7), HB),
    mk2(Loff2, R2, oldAround, o2, pull, HB), mk2(L3, R1, caught(XA, y3, nx), o1, end, [nx - .2, yL + 3.2, -3.2]),
  ];
}
function bindKeys() {
  const A = 5, B = 4, Rn = pose([B - .7, yR, 0], [1, -.05, .03]), L0 = pose([B - .95, yL, 0], [-1, -.05, .03]);
  const left = n => leftOnes(n, 3, B - 1.6);
  const bw = along([[B - .4, y4, -F], [B - .3, yL + .6, -1.2], [B + .2, yL + 2, -2.4], HB], 8);
  const a = held(Rn, A, A, y4), set = (fr, tp, bk) => [a[0], a[1], fr, tp, bk, a[5], a[6]];
  const mk = (L, aa, h) => ({ ...frame({ L, R: Rn, old: [], nw: aa, hand: null, done: [], left: left(L) }), b: held(Rn, B, B, y4), work: bw, });
  const L1 = pose([A + .55, yR - .42, .78], [-1, -.03, .04]), L2 = pose([B + .25, yR + 1.35, .45], [-.92, -.4, -.06]), L3 = pose([B - .95, yR + .4, .5], [-.96, -.25, -.08]);
  return [
    mk(L0, a),
    mk(L1, set([A + .2, yR - .3, 1.32], [A, yR + G, .1], [A - .17, yR - .1, -G])),
    mk(L2, set([B + .5, yR + .7, .95], [B, yR + 1.88, .35], [B + .3, yR + .7, -.75])),
    mk(L3, set([B - .2, yR + .15, .95], [B - 1.35, yR + .75, .2], [B - .1, yR + .15, -.8])),
    mk(L0, set([B + .1, y4 + .62, .52], [B - .48, y4 + .5, .02], [B + .1, y4 + .62, -.5])),
  ];
}
function castKeys() {
  const y = yR, Rn = pose([XA - .9, y, 0], [1, -.03, .02]);
  const hitch = (cx, k, cy = y, cz = 0) => [[XA + .45, y - .72, 0], [cx - .14 * k, cy - .55 * k, -.32 * k], [cx - .16 * k, cy, -.55 * k], [cx, cy + .55 * k, 0], [cx + .16 * k, cy, .55 * k], [cx + .06 * k, cy - .55 * k, .3 * k], [cx - .45 * k, cy - .74 * k, .08]].map(([a, b, c]) => [a, b, c + cz]);
  hitch;
  const st = c => { const h = [[c + .45, y - .74, 0], [c - .14, y - .55, -.32], [c - .16, y, -.53], [c, y + .53, 0], [c + .16, y, .53], [c + .06, y - .55, .3], [c - .45, y - .74, .06]]; return h; };
  const done = [7, 6, 5].map(st), H = [XA - 3.4, y - 1.8, 1.6];
  const flat = along([[XA + .45, y - .74, .05], [XA - .6, y - 1.1, .5], [XA - 2, y - 1.6, 1.2], H], 8);
  const mk = (nw, hand) => ({ R: Rn, left: [], old: [], done, nw, hand });
  const loop = (cx, k) => hitch(cx, k).map((p, i) => i ? p : [XA + .45, y - .74, .05]);
  return [mk(flat.slice(0, 7), H), mk(loop(XA - 2.3, 1.9), [XA - 4, y - 2.6, 1.4]), mk(loop(XA - .2, 1.7), [XA - 2.6, y - 2.8, 1.2]), mk(st(XA), [XA - 2.2, y - 2.4, 1])];
}
function cableKeys() {
  const X = 5, L0 = pose([X + .7, yL, 0], [-1, -.05, .03]), R0 = pose([X + .35, yR, 0], [1, -.05, .03]);
  const H = [HB[0] + 2, HB[1] + 5, HB[2] - 2], dn = R => [held(R, 6, 6, y4)], lf = (L, o = 0) => [0, 1].map(c => held(L, c - .1 + o, c, y3));
  const C0 = pose([X + 4.6, yL - .3, 1.5], [-1, 0, .02]), Cin = pose([X + .75, yL + .2, .5], [-1, 0, .02]), Cf = pose([X + .7, yL - .25, 1.75], [-1, -.02, .06]);
  const all = (n, xs = [5, 4, 3, 2]) => xs.map((x, i) => held(n, x, 5 - i, y3));
  const start = [X + .5, y4, -F], bk = along([start, [X + .6, y4 + .6, -1.2], [X + 1, yL + 1.6, -2.2], H], 29);
  const cut = P => [0, 7, 14, 21].map(i => P.slice(i, i + 7));
  const mk = (L, R, C, old, nw, hand) => ({ L, R, C, left: lf(L), old, done: dn(R), nw: nw.flat(), hand });
  const L1 = pose([3.2, yL, 0], [-1, -.05, .03]), L2 = pose([1.5, yL, 0], [-1, -.05, .03]);
  const R1 = pose([3.3, yR, 0], [1, -.05, .03]), R2 = pose([1.3, yR, 0], [1, -.05, .03]);
  const on = (n, c) => held(n, c, c, y4);
  const t1 = along([[3.6, y4, -F], [3.2, y4 + .6, -1.2], [3.8, yL + 1.8, -2.4], [5.4, HB[1] + 1, HB[2]]], 15);
  const mine = [caught(5, y3, 3, 1, 1, .5), caught(4, y3, 2, 1, 1, .5)], theirs = [caught(3, y3, 5, 1, 1, -.35), caught(2, y3, 4, 1, 1, -.35)];
  const onC = [held(Cf, 4.75, 5, y3), held(Cf, 3.75, 4, y3)];
  return [
    mk(L0, R0, C0, all(L0), cut(bk), H),
    mk(L1, R0, Cin, [held(Cin, 5, 5, y3), held(Cin, 4, 4, y3), held(L1, 2.72, 3, y3), held(L1, 1.76, 2, y3)], cut(bk), H),
    mk(L1, R0, Cf, [...onC, held(L1, 2.72, 3, y3), held(L1, 1.76, 2, y3)], cut(bk), H),
    mk(L2, R1, Cf, [...onC, ...theirs], [on(R1, 5), on(R1, 4), t1.slice(0, 7), t1.slice(7, 14)], [5.4, HB[1] + 1, HB[2]]),
    mk(L2, R2, pose([X + 6, yL + 3.5, 3.2], [-1, -.02, .06]), [...mine, ...theirs], [on(R2, 5), on(R2, 4), on(R2, 3), on(R2, 2)], [2, HB[1], HB[2]]),
  ];
}
// steps: [first key, last key, title, text]
export const techniques = {
  caston: { name: 'Cast on', keys: castKeys, base: false, dir: [-.15, .12, 1], look: [XA - .1, yR - .4, 0], size: [8.6, 5], intro: 'Puts the first stitches on the needle. This is the thumb-loop method, the quickest one to learn.', steps: [
    [0, 0, 'Hold the needle', 'Hold the needle in your right hand. The yarn runs from the last stitch to your left hand.'],
    [0, 1, 'Twist a loop', 'Turn the yarn over your thumb so it crosses itself and makes an open loop.'],
    [1, 2, 'Slip it on', 'Put the needle tip up through the loop and take your thumb away.'],
    [2, 3, 'Pull it snug', 'Pull the yarn until the loop hugs the needle but still slides. Repeat for each stitch you need.']] },
  knit: { name: 'Knit stitch', keys: knitKeys, dir: [.28, .2, 1], intro: 'The stitch everything else builds on. It leaves a smooth V on the side facing you.', steps: [
    [0, 0, 'Get ready', 'Hold the stitches in your left hand. Keep the yarn at the back of the work.'],
    [0, 2, 'Insert', 'Slide the right needle into the first stitch from front to back. It goes under the left needle and comes out behind it.', [.55, .3, 1]],
    [2, 4, 'Wrap', 'Bring the yarn around the tip of the right needle, counter-clockwise, so it lies between the two needles. You’re looking from behind the work here.', [-.4, .6, -1]],
    [4, 6, 'Pull through', 'Draw the right needle back towards you, bringing the new loop through the old stitch.', [.3, .45, 1]],
    [6, 8, 'Slide off', 'Let the old stitch drop off the left needle. The new stitch now sits on the right needle.']] },
  purl: { name: 'Purl stitch', keys: purlKeys, dir: [-.22, .3, 1], intro: 'A knit stitch worked from the other side. It leaves a bump on the side facing you.', steps: [
    [0, 0, 'Get ready', 'Hold the stitches in your left hand. This time bring the yarn to the front of the work.'],
    [0, 2, 'Insert', 'Slide the right needle into the first stitch from right to left. It stays in front of the left needle.'],
    [2, 4, 'Wrap', 'Take the yarn over the top of the right needle, down between the needles, and back to the front.', [-.3, .75, 1]],
    [4, 6, 'Push through', 'Push the right needle tip back through the old stitch, taking the new loop with it.', [-.35, .7, 1]],
    [6, 8, 'Slide off', 'Let the old stitch drop off the left needle. Its top now shows at the front as a purl bump.']] },
  yo: { name: 'Yarn over', keys: yoKeys, dir: [.2, .28, 1], intro: 'Adds a stitch and leaves a hole on purpose. Lace is made of these.', steps: [
    [0, 1, 'Yarn forward', 'Bring the yarn to the front, passing it between the two needles.'],
    [1, 3, 'Over the needle', 'Lay the yarn over the top of the right needle and take it to the back again. That strand is your extra stitch.', [.05, .75, 1]],
    [3, 5, 'Knit the next stitch', 'Knit the next stitch as usual to lock the strand in place. On the next row, work the strand like any other stitch.']] },
  k2tog: { name: 'Knit 2 together', keys: () => knitKeys({ two: true }), dir: [.28, .2, 1], intro: 'Turns two stitches into one. It shapes the top of a hat and balances yarn overs in lace.', steps: [
    [0, 0, 'Find two stitches', 'Look at the first two stitches on the left needle. You will treat them as one.'],
    [0, 2, 'Insert into both', 'Slide the right needle through the second stitch and the first at once, from front to back.', [.55, .3, 1]],
    [2, 4, 'Wrap', 'Wrap the yarn around the right needle, just as for a knit stitch. You’re looking from behind the work here.', [-.4, .6, -1]],
    [4, 6, 'Pull through both', 'Draw the new loop through both old stitches.', [.3, .45, 1]],
    [6, 8, 'Slide both off', 'Drop both old stitches off the left needle. One stitch remains, leaning to the right.']] },
  cable: { name: 'Cable cross', keys: cableKeys, dir: [.25, .22, 1], look: [3.6, yL - .1, .2], size: [9.4, 5.6], intro: 'Two pairs of stitches swap places. This is C4F, “cable 4 front”.', steps: [
    [0, 1, 'Slip two', 'Slip the next two stitches onto a short cable needle. Don’t knit them yet.'],
    [1, 2, 'Hold in front', 'Let the cable needle hang at the front of the work.'],
    [2, 3, 'Knit the next two', 'Knit two stitches from the left needle. They pass behind the waiting pair.'],
    [3, 4, 'Knit the waiting two', 'Now knit the two stitches from the cable needle. The front pair crosses to the left.']] },
  bindoff: { name: 'Bind off', keys: bindKeys, dir: [-.1, .3, 1], look: [4.1, yL + .3, 0], size: [8.4, 5.4], intro: 'Closes the stitches so the finished edge can’t unravel.', steps: [
    [0, 0, 'Knit two', 'Knit two stitches so both sit on the right needle.'],
    [0, 1, 'Pick up the first', 'Put the left needle tip into the first stitch you knitted, the one further from the tip.'],
    [1, 3, 'Lift it over', 'Lift that stitch over the second one and off the end of the needle.'],
    [3, 4, 'Let it settle', 'The lifted stitch now wraps the base of its neighbour. Knit one more and repeat to the end, then pull the yarn through the last loop.']] },
};

function needle(color, len = 16, knob = true) {
  const pr = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; pr.push(new THREE.Vector2(.11 * Math.sin(a), .11 * (1 - Math.cos(a)))); }
  for (let i = 1; i <= 14; i++) { const t = i / 14; pr.push(new THREE.Vector2(.11 + (NR - .11) * Math.sin(t * Math.PI / 2) ** 1.15, .11 + t * 1.15)); }
  pr.push(new THREE.Vector2(NR, len)); if (!knob) { for (let i = 13; i >= 0; i--) { const t = i / 14; pr.push(new THREE.Vector2(.11 + (NR - .11) * Math.sin(t * Math.PI / 2), len + 1.2 - t * 1.15)); } pr.push(new THREE.Vector2(0, len + 1.3)); }
  const m = new THREE.Mesh(new THREE.LatheGeometry(pr, 48), new THREE.MeshPhysicalMaterial({ color, roughness: .34, metalness: .35, clearcoat: .5, clearcoatRoughness: .25 })); m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); if (knob) { const k = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .3, 40), m.material); k.position.y = len; g.add(k); } return g;
}
export class Technique extends THREE.Group {
  constructor(id, color) {
    super(); this.def = techniques[id]; this.keys = this.def.keys(); this.mat = yarnMaterial(color); const k = this.keys[0];
    this.needles = {}; if (k.L) this.needles.L = needle('#2f7f86'); if (k.R) this.needles.R = needle('#d79a2b'); if (k.C) this.needles.C = needle('#8d93a8', 1.6, false);
    for (const n of Object.values(this.needles)) this.add(n);
    if (this.def.base !== false) {      // rows already knitted
      const rows = [Array.from({ length: N }, () => ({ s: 1, co: true })), ...[1, 2, 3].map(() => Array.from({ length: N }, (_, c) => ({ s: 1, parents: [c] })))];
      const y = layYarn({ rows, dirs: [1, -1, 1, -1], place: (x, y, z) => [x - .5, y, z] }), p = y.p.slice(0, y.rowStart[3] * 3); relax(p, { iters: 60 });
      const g = new YarnGeometry(p.length / 3, 18).update(p, R * 1.08, { sh: occlusion(p), step: -1 }), m = new THREE.Mesh(g, this.mat); m.castShadow = m.receiveShadow = true; this.add(m); this.add(this.hair = fuzz(p, R, null, 9000, color)); this.baseEnd = [...p.slice(-3)];
    }
    this.set(0); this.tint(color);
  }
  points(s) {
    const P = []; let marks;
    if (s.left.length || s.old.length) {
      const row = [...s.left]; row.push(...[...s.old].sort((a, b) => a[0][0] - b[0][0]));     // left → right along the row on the left needle
      const seen = row.length; for (let c = seen; c < N; c++) row.push(caught(c, y3));
      P.push([-.62, y3 - .3, -.1]); for (const l of row) P.push(...[...l].reverse()); P.push([N - .38, y3 + .3, 0]);
    }
    if (s.b) { P.push(...caughtBound(6)); this.from = P.length; P.push(...s.nw, ...s.b, ...s.work.slice(1)); this.to = this.from + 7; return P; }
    for (const l of s.done) P.push(...l); this.from = P.length; if (s.yo) P.push(...s.yo); this.to = 1e6; P.push(...s.nw, s.hand); return P;
  }
  set(t) {                 // t in keyframes
    const K = this.keys, i = Math.min(K.length - 2, Math.max(0, Math.floor(t))), f = Math.min(1, t - i), e = f * f * (3 - 2 * f), s = mix(K[i], K[i + 1], e);
    for (const k in this.needles) { const n = this.needles[k], q = s[k]; q.d = unit(q.d); n.position.set(...q.t); n.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...q.d)); }
    const C = this.points(s), per = 4, n = (C.length - 1) * per + 1;
    if (!this.p || this.p.length !== n * 3) { this.p = new Float32Array(n * 3); }
    const p = this.p; for (let j = 0; j < n; j++) p.set(catmull(C, j / (n - 1)), j * 3);
    const nd = Object.keys(this.needles).map(k => s[k]);
    const hook = q => { for (const m of nd) for (let j = 0; j < n; j++) { const a = j * 3, x = q[a] - m.t[0], y = q[a + 1] - m.t[1], z = q[a + 2] - m.t[2], u = x * m.d[0] + y * m.d[1] + z * m.d[2]; if (u < 0) continue; const w = [x - u * m.d[0], y - u * m.d[1], z - u * m.d[2]], l = Math.hypot(...w), r = (u < 1.2 ? .11 + (NR - .11) * Math.min(1, u / 1.2) ** .8 : NR) + R; if (l < r && l > 1e-4) { const g = (r - l) / l * .6; q[a] += w[0] * g; q[a + 1] += w[1] * g; q[a + 2] += w[2] * g; } } };
    relax(p, { iters: 16, tether: .06, smooth: .32, skip: 6, hook });
    const sm = 3, m = (n - 1) * sm + 1; if (!this.dyn || this.dyn.geometry.n !== m) { this.dyn?.geometry.dispose(); this.dyn && this.remove(this.dyn); this.dyn = new THREE.Mesh(new YarnGeometry(m, 18), this.mat); this.dyn.frustumCulled = false; this.dyn.castShadow = this.dyn.receiveShadow = true; this.add(this.dyn); this.fine = new Float32Array(m * 3); this.fsh = new Float32Array(m * 4); }
    const sh = occlusion(p), D = this.fine;
    for (let j = 0; j < m; j++) { const a = Math.min(n - 2, Math.floor(j / sm)), g = j / sm - a, b0 = Math.max(0, a - 1), b3 = Math.min(n - 1, a + 2); for (let c = 0; c < 3; c++) { const A = p[b0 * 3 + c], B = p[a * 3 + c], Q = p[a * 3 + 3 + c], E = p[b3 * 3 + c]; D[j * 3 + c] = .5 * (2 * B + (Q - A) * g + (2 * A - 5 * B + 4 * Q - E) * g * g + (3 * B - A - 3 * Q + E) * g * g * g); } for (let c = 0; c < 4; c++) this.fsh[j * 4 + c] = sh[a * 4 + c] * (1 - g) + sh[a * 4 + 4 + c] * g; }
    this.dyn.geometry.update(D, R * 1.06, { sh: this.fsh, step: per * sm }); this.mat.userData.hi.value.set(this.from + .3, this.to);
    if (this.fz) { this.remove(this.fz); this.fz.geometry.dispose(); this.fz.material.dispose(); } this.fz = fuzz(p, R, null, 4000, '#fff'); this.add(this.fz); this.tint(this.mat.color); this.t = t;
  }
  tint(c) { this.mat.color.set(c); this.mat.userData.hiColor.value.set(c).lerp(new THREE.Color('#fff6d8'), .72); this.mat.sheenColor.set(c).lerp(new THREE.Color('#fff'), .55); for (const h of [this.hair, this.fz]) h?.material.color.set(c).lerp(new THREE.Color('#fff'), .28); }
  box() { const l = this.def.look || [XA - .1, yL + .1, 0], z = this.def.size || [8.2, 5]; return new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...l), new THREE.Vector3(z[0], z[1], 2)); }
  dispose() { this.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
}
function caughtBound(c) { return [[c + .45, y4, -F], [c + .1, y4 + .4, F], [c - .15, y4 + .72, .45], [c - .9, y4 + .62, .45], [c - 1.45, y4 + .5, 0], [c - .9, y4 + .62, -.45], [c - .1, y4 + .62, -.1], [c - .3, y4 + .1, -F]]; }
