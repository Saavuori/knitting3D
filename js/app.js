import { Stage } from './stage.js';
import { Fabric, getIndex } from './fabric.js';
import { Technique, techniques } from './technique.js';
import { stitches, projects, yarns, legend, writeRow } from './content.js';

const $ = id => document.getElementById(id), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sets = { learn: techniques, stitches, projects };
const defaults = { cable: '#dcc7a1', scarf: '#dcc7a1', cowl: '#3a6d86', mitt: '#74833f', lace: '#e9e7e2', garter: '#d9962b', seed: '#6b4672', basket: '#3a6d86', rib2: '#74833f' };
let stage, model, tab, id, step = 0, anim = null, picked = null, token = 0, index;
try { stage = new Stage($('view')); } catch (e) { $('view').replaceWith(el('<div class="err"><h2>3D isn’t available here</h2><p>Turn on hardware acceleration or WebGL in your browser settings, then reload.</p></div>')); throw e; }
const colour = () => picked || defaults[id] || '#c0425f';
function paint() { document.documentElement.style.setProperty('--yarn', colour()); model?.tint(colour()); stage.wake(); document.querySelectorAll('#yarns button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === colour())); }

yarns.forEach(([n, c]) => { const b = el(`<button data-c="${c}" style="--c:${c}" title="${n}"><span class="sr">${n}</span></button>`); b.onclick = () => { picked = c; paint(); if (innerWidth < 860) $('colour').click(); }; $('yarns').append(b); });
$('colour').onclick = () => { const h = $('yarns').hidden = !$('yarns').hidden; $('colour').setAttribute('aria-expanded', !h); };
$('in').onclick = () => stage.zoom(.7); $('out').onclick = () => stage.zoom(1.4);
let side = 1;
const look = (now) => { const f = facing(); stage.touched = false; stage.frame(model.box(), [f[0] * side, f[1], f[2] * side], now, tab === 'learn' ? .98 : innerWidth < 860 ? 1.04 : 1.1); };
const facing = () => tab === 'learn' ? techniques[id].steps[step][4] || model.def.dir : id === 'cowl' ? [.3, .5, 1] : id === 'beanie' ? [.35, .3, 1] : id === 'mitt' ? [-.1, .14, 1] : [.28, .12, 1];
$('flip').onclick = () => { side *= -1; look(); };
$('reset').onclick = () => { side = 1; look(); };
stage.controls.addEventListener('start', () => { $('hint').style.opacity = 0; $('yarns').hidden = true; });

setTimeout(() => { $('hint').style.opacity = 0; }, 7000);
/* ---- routing ---- */
async function route() {
  let [t, i] = location.hash.slice(1).split('/'); if (!sets[t]) { t = 'projects'; i = 'beanie'; } if (!sets[t][i]) i = Object.keys(sets[t])[0];
  const my = ++token, newTab = t !== tab; tab = t; id = i; step = 0; anim = null; side = 1; $('yarns').hidden = true;
  document.querySelectorAll('nav a').forEach(a => a.dataset.tab === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.title = `${sets[t][i].name} · Loopwise`;
  if (newTab) { $('picker').replaceChildren(...Object.entries(sets[t]).map(([k, v]) => el(`<a href="#${t}/${k}" data-id="${k}"><img src="img/${t === "learn" && k === "cable" ? "cablecross" : k}.webp" alt="" width="160" height="160">${v.name}</a>`))); }
  for (const a of $('picker').children) { if (a.dataset.id === i) { a.setAttribute('aria-current', 'true'); $('picker').scrollTo({ left: a.offsetLeft - innerWidth / 2 + 40, behavior: 'smooth' }); } else a.removeAttribute('aria-current'); }
  $('body').parentElement.scrollTop = 0; document.body.classList.add('busy');
  await new Promise(r => setTimeout(r, 30));
  try {
    index ||= await getIndex();
    const m = t === 'learn' ? new Technique(i, colour()) : await Fabric.make(i, colour());
    if (my !== token) return m.dispose();
    if (model) { stage.scene.remove(model); model.dispose(); } model = m; stage.scene.add(m);
  } catch (e) { console.error(e); if (my === token) { document.body.classList.remove('busy'); $('body').replaceChildren(el('<div><h1>The model didn’t load</h1><p class="intro">Check your connection and reload the page.</p></div>')); $('dock').replaceChildren(); } return; }
  const b = model.box();
  if (t === 'projects' && i !== 'scarf') { const w = b.max.x - b.min.x, d = b.max.z - b.min.z; stage.ground(b.min.y - .05, w * 1.6, d * 1.8, (b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2); } else stage.ground(null);
  paint(); look(true); ({ learn: learnUI, stitches: stitchUI, projects: projectUI })[t]();
  document.body.classList.remove('busy');
}
stage.onFrame = dt => anim ? anim(dt) : false;

/* ---- shared pieces ---- */
const head = d => `<h1>${d.name}</h1><p class="intro">${d.intro}</p>`;
const learnLink = k => `<a class="link" href="#learn/${k}">Show me: ${techniques[k].name.toLowerCase()}</a>`;
function stepList(steps) {
  const ol = el('<ol class="steps"></ol>');
  steps.forEach((s, i) => { const li = el(`<li><button><b>${s.t}</b><span>${s.d}</span></button>${s.k ? learnLink(s.k) : ''}</li>`); li.firstChild.onclick = () => go(i, true); ol.append(li); });
  return ol;
}
let go = () => {};
const mark = i => document.querySelectorAll('.steps li').forEach((li, k) => { if (k === i) { li.setAttribute('aria-current', 'step'); const p = $('body').parentElement, a = li.getBoundingClientRect(), q = p.getBoundingClientRect(); if (a.bottom > q.bottom || a.top < q.top) p.scrollTo({ top: p.scrollTop + a.top - q.top - 12, behavior: calm ? 'auto' : 'smooth' }); } else li.removeAttribute('aria-current'); });
const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>', PAUSE = '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="4"/></svg>', BACK = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', AGAIN = '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 3-6.2M7 2v4h4"/></svg>';

/* ---- learn: animated technique ---- */
function learnUI() {
  const d = techniques[id], S = d.steps;
  $('body').replaceChildren(el(`<div>${head(d)}</div>`), stepList(S.map(s => ({ t: s[2], d: s[3] }))));
  const dock = el(`<div class="btns"><button id="b" aria-label="Previous step">${BACK}</button><button id="r">${AGAIN}Replay</button><button class="go" id="n"></button></div>`);
  $('dock').replaceChildren(dock);
  go = (i) => {
    step = i; mark(i); $('b').disabled = i === 0; $('n').textContent = i === S.length - 1 ? 'Start over' : 'Next step';
    if (!stage.touched) look(); const [a, b] = S[i]; let t = a, hold = 0; model.set(a); stage.wake();
    if (a === b) { anim = null; return; }
    if (calm) { model.set(b); anim = null; return; }
    anim = dt => { if (hold > 0) { hold -= dt; if (hold <= 0) t = a; return false; } t = Math.min(b, t + dt * .85); model.set(t); if (t >= b) hold = 1.8; return true; };
  };
  $('b').onclick = () => go(Math.max(0, step - 1)); $('r').onclick = () => go(step); $('n').onclick = () => go((step + 1) % S.length);
  go(0);
}

/* ---- rows: slider + knit-it playback ---- */
function rowDock(rows, label, onRow) {
  $('dock').replaceChildren(el(`<label><span id="rl"></span><input id="rg" type="range" min="1" max="${rows}" step="1" aria-label="Rows knitted"></label>`), el(`<div class="btns"><button id="b" aria-label="Back one">${BACK}</button><button id="pl"></button><button class="go" id="n"></button></div>`));
  const rg = $('rg'); let playing = false;
  const btn = () => { $('pl').innerHTML = playing ? PAUSE + 'Pause' : PLAY + 'Knit it'; };
  const set = (r, from) => { model.show(r); const w = Math.min(rows, Math.ceil(r - 1e-6)); rg.value = w; rg.style.setProperty('--p', (w - 1) / (rows - 1) * 100 + '%'); $('rl').textContent = label(w); onRow(w, from); stage.wake(); };
  const stop = () => { playing = false; anim = null; btn(); };
  const run = (a, b, secs) => { if (calm) { set(b); return stop(); } let r = a; playing = true; btn(); const v = (b - a) / secs; anim = dt => { r = Math.min(b, r + v * dt); set(r, 'play'); if (r >= b) stop(); return true; }; };
  rg.oninput = () => { stop(); set(+rg.value, 'drag'); };
  $('pl').onclick = () => { if (playing) return stop(); const s = model.at >= rows ? 0 : model.at; run(s, rows, Math.max(2, (rows - s) / rows * 14)); };
  btn(); return { set, run, stop };
}

/* ---- stitches: chart and swatch ---- */
function glyph(g, x, y, s, k, fg) {
  g.strokeStyle = g.fillStyle = fg; g.lineWidth = Math.max(1.4, s * .1); g.lineCap = 'round'; g.beginPath(); const c = x + s / 2, d = y + s / 2, r = s * .24;
  if (k === 'p') { g.arc(c, d, s * .13, 0, 7); g.fill(); return; }
  if (k === 'o') g.arc(c, d, r, 0, 7); if (k === '/') { g.moveTo(c - r, d + r); g.lineTo(c + r, d - r); g.moveTo(c, d); g.lineTo(c + r, d + r); } if (k === '\\') { g.moveTo(c - r, d - r); g.lineTo(c + r, d + r); g.moveTo(c, d); g.lineTo(c - r, d + r); }
  if (k === 'c') { g.moveTo(x, y + s * .8); g.lineTo(x + s, y + s * .2); } g.stroke();
}
function stitchUI() {
  const d = stitches[id], chart = index[id].chart, R = chart.length, W = chart[0].length, last = model.lastRow;
  const used = [...new Set(chart.join(''))];
  const cv = el('<canvas class="chart" role="img" aria-label="Stitch chart. Tap a row to see it on the model."></canvas>'), now = el('<div class="now" aria-live="polite"></div>');
  const lg = el('<ul class="legend"></ul>'); for (const k of used) { const li = el(`<li><canvas width="44" height="44"></canvas>${legend[k]}</li>`), g = li.firstChild.getContext('2d'); g.fillStyle = k === 'p' ? '#d7dcec' : '#fff'; g.fillRect(1, 1, 42, 42); g.strokeStyle = '#aab1cc'; g.strokeRect(1, 1, 42, 42); glyph(g, 0, 0, 44, k, '#1f2446'); lg.append(li); }
  $('body').replaceChildren(el(`<div>${head(d)}</div>`), now, cv, lg, el(`<div><dl class="facts"><div><dt>Good for</dt><dd>${d.use}</dd></div></dl><div class="uses">${d.uses.map(learnLink).join('')}</div></div>`));
  let cur = 0;
  const draw = () => {
    const w = cv.clientWidth || 360, q = Math.min(2, devicePixelRatio), pad = 26, s = (w - pad * 2) / W, h = s * .82; cv.width = w * q; cv.height = (h * R + 2) * q; cv.style.height = h * R + 2 + 'px';
    const g = cv.getContext('2d'); g.scale(q, q); g.textBaseline = 'middle'; g.font = `600 ${Math.min(13, h * .85)}px Atkinson`;
    for (let r = 1; r <= R; r++) {
      const y = (R - r) * h + 1, done = r < cur, on = r === cur;
      for (let c = 0; c < W; c++) { const k = chart[r - 1][c], x = pad + c * s; g.fillStyle = on ? '#ffb300' : k === 'p' ? '#d7dcec' : '#fff'; g.fillRect(x, y, s, h); if (done) { g.globalAlpha = k === 'p' ? .5 : .28; g.fillStyle = colour(); g.fillRect(x, y, s, h); g.globalAlpha = 1; } g.strokeStyle = '#bcc3da'; g.lineWidth = .7; g.strokeRect(x, y, s, h); if (k !== 'k') glyph(g, x + (s - h) / 2, y, h, k, '#1f2446'); }
      g.fillStyle = on ? '#1f2446' : '#7d83a3'; const odd = r % 2; g.textAlign = odd ? 'left' : 'right'; if (on || h > 13 || r % 4 === 1 || r % 4 === 0) g.fillText(r, odd ? w - pad + 6 : pad - 6, y + h / 2);
    }
  };
  const dock = rowDock(last, w => w === last ? 'Finished' : w === 1 ? 'Cast on' : `Row ${w - 1} of ${R}`, (w, from) => {
    const r = w - 1; if (cur === (w === last ? 0 : r) && from === 'play') return; cur = w === last ? 0 : r;
    model.highlight(cur >= 1 ? cur : null); draw();
    now.innerHTML = w === last ? `<b>Finished swatch</b>Drag the slider or tap a chart row to see how it’s built.` : r === 0 ? `<b>Cast on ${W} stitches</b>Then turn the work.` : `<b>Row ${r}, ${r % 2 ? 'right side' : 'wrong side'}</b>${writeRow(chart, r)}`;
  });
  cv.onclick = e => { const b = cv.getBoundingClientRect(), r = R - Math.floor((e.clientY - b.top) / b.height * R); dock.stop(); dock.set(Math.max(1, Math.min(R, r)) + 1); };
  $('n').textContent = 'Next row'; $('b').onclick = () => { dock.stop(); dock.set(Math.max(1, Math.ceil(model.at) - 1)); }; $('n').onclick = () => { dock.stop(); dock.set(model.at >= last ? 1 : Math.floor(model.at) + 1); };
  dock.set(last); new ResizeObserver(draw).observe(cv); document.fonts.ready.then(draw);
}

/* ---- projects ---- */
function projectUI() {
  const d = projects[id], S = d.steps, last = model.lastRow;
  $('body').replaceChildren(el(`<div>${head(d)}</div>`), el(`<dl class="facts">${d.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`), stepList(S.map(s => ({ t: s[1], d: s[2], k: s[3] }))));
  const ends = S.map(s => Math.min(last, s[0])); ends[ends.length - 1] = last;
  const round = d.tag !== 'Worked flat';
  let shown = -1;
  const dock = rowDock(last, w => w === last ? 'Finished' : w === 1 ? 'Cast on' : `${round ? 'Round' : 'Row'} ${w - 1}`, (w, from) => { const i = ends.findIndex(e => w <= e); if (i !== shown && from !== 'first') { shown = i; step = i; mark(i); } });
  go = i => { shown = step = i; mark(i); const a = i ? ends[i - 1] : 0; dock.run(a, ends[i], Math.min(4, 1.4 + (ends[i] - a) * .12)); };
  $('n').textContent = 'Next step'; $('n').onclick = () => go(shown < 0 || step === S.length - 1 ? 0 : step + 1); $('b').onclick = () => go(Math.max(0, step - 1));
  dock.set(last, 'first'); $('n').textContent = 'Next step';
}
addEventListener('hashchange', route);
addEventListener('keydown', e => { if (e.target.matches('input') || e.metaKey || e.ctrlKey) return; if (e.key === 'ArrowRight') $('n')?.click(); if (e.key === 'ArrowLeft') $('b')?.click(); });
let offer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { offer = null; $('install').hidden = true; });
$('install').onclick = async () => { if (!offer) return; const o = offer; offer = null; $('install').hidden = true; await o.prompt(); };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline mode is off:', e.message));
window.app = { stage, get model() { return model; } };
route();
