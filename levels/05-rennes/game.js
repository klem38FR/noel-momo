/* État du jeu, joueur, interactions, file de rennes, livraison, sauvegarde. */
'use strict';
const NAMES = ['', 'Tornade', 'Danseur', 'Furie', 'Fringant', 'Comète', 'Cupidon', 'Éclair', 'Tonnerre', 'Rodolphe'];
const CAPTURE_LINE = {
  1: "D'accord, d'accord, j'ai assez fait de tours !", 2: 'Quel sens du rythme ! Je danse avec toi jusqu\'au pôle.',
  3: 'Pardon, Père Noël. C\'était la faute du Fouettard.', 4: 'Bon, d\'accord. Mais je passe devant.',
  5: 'Tu m\'as suivie à la trace. Bravo !', 6: 'Croc ! Tu as le coeur sur la main, Père Noël.',
  7: 'On vient ensemble, sinon on ne vient pas !', 8: 'On vient ensemble, sinon on ne vient pas !',
  9: 'Enfin quelqu\'un de lumineux pour guider le traîneau !' };
const px = t => (t + 0.5) * TS;
const G = {
  mode: 'briefing', time: 0, clock: 0, started: false, finished: false,
  cam: { x: 0, y: 0 }, input: 'kb',
  p: { x: px(MARK.S.x), y: px(MARK.S.y), vx: 0, vy: 0, dir: 0, step: 0, stam: 1, locked: false, sprint: false, moving: false, hit: 0, ft: 0 },
  items: [], queue: [], buf: [], bufT: 0, delivered: 0, snowmanNose: true,
  expl: new Uint8Array(MW * MH), explT: 0, explCount: 0, mapDirty: true, hints: [], prints: [],
  dlg: null, bubbles: [], floaters: [], parts: [], foot: [], banner: null, target: null, rennes: [], pickups: [], saveT: 0, ambient: { t: {} },
  twin: { calm: 0, max: 8, touched: {}, cool: 0 }, compass: { a: 0, on: true }, winAt: 0, seen: {}
};
G.rennes = [null];
G.sprinted = false;
for (let i = 1; i <= 9; i++) G.rennes.push({ id: i, name: NAMES[i], x: px(MARK[i].x), y: px(MARK[i].y), ox: px(MARK[i].x), oy: px(MARK[i].y), dir: 0, step: 0, state: 'WILD', counted: false, d: {}, run: false });
G.pickups = [{ id: 'lanterne', x: MARK.l.x, y: MARK.l.y, text: 'La lanterne de Pipo.' },
             { id: 'cloche', x: MARK.b.x, y: MARK.b.y, text: 'Un grelot tinte doucement.' }];

/* panneaux / lutins / décors interactifs */
const SIGNS = {
  '12,28': ['P3', 'Grotte. Il y fait noir, et quelqu\'un y est de mauvaise humeur.', null] };
const ELVES = {
  '42,44': ['E1', 'Pipo', ['Ho ho... enfin, c\'est moi qui le dis d\'habitude !', 'Neuf rennes se sont enfuis ! Lac et grotte à l\'ouest, colline à l\'est, brouillard au nord. Écoute bien : ils font du bruit.', 'Ramène-les, ou siffle ({sif}) pour qu\'ils rentrent seuls. Ma lanterne est restée contre la cabane.'], null],
  '31,40': ['E2', 'Grelot', ['Fringant se mire dans la glace, sur son île. Il adore les compliments.', 'Passe par l\'ouest, la glace te portera. J\'ai vu des grelots briller sur la rive.'], [19, 35]],
  '55,30': ['E3', 'Frimas', ['Cupidon a le coeur tendre et l\'estomac vide : une carotte, et il te suit.', 'Prends celle du bonhomme de neige, à l\'ouest du lac. Et là-haut, deux jumeaux n\'écoutent qu\'un grelot.'], [[6, 37], [66, 17]]] };
const SECRET_SPOT = { x: 72, y: 6 };
/* difficulté : les rennes vont plus ou moins vite, les fenêtres de réussite sont plus ou moins larges */
const DIFFS = { facile: { tor: 0.8, win: 0.36, twin: 11, dance: 0.8, furie: 300, rod: 40 }, normal: { tor: 1, win: 0.25, twin: 8, dance: 0.6, furie: 352, rod: 51.2 }, difficile: { tor: 1.15, win: 0.17, twin: 6, dance: 0.45, furie: 400, rod: 64 } };
const DF = () => DIFFS[NM.settings().difficulte] || DIFFS.normal;
const SEC = (id, t) => NM.findSecret('05-rennes', id, t);
const devKey = a => { const m = G.input; return ({ act: ['E', 'A', 'Toucher'], whistle: ['F', 'X', 'Siffler'], map: ['Tab ou C', 'Y', 'Carte'] }[a])[m === 'pad' ? 1 : m === 'touch' ? 2 : 0]; };
const DECOYS = [[50, 4], [30, 5], [36, 9], [54, 10], [40, 12]];
const SNOWMAN = { x: MARK.N ? 0 : 6, y: 37 };
/* piste de Comète */
const TRAIL = [[36, 42], [34, 40], [33, 38], [32, 36], [31, 32], [30, 28], [28, 25], [27, 22], [25, 19], [22, 16], [19, 13], [15, 10], [11, 8], [7, 6]];
const FAKE1 = [[27, 22], [25, 23], [23, 25], [21, 26]], FAKE2 = [[19, 13], [20, 11], [22, 9]];
(function () {
  const add = (pts, fake) => { let k = 0; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax); for (let d = (i ? 0 : 0); d < L; d += 2) { const x = ax + (bx - ax) * d / L, y = ay + (by - ay) * d / L, s = (k++ & 1) ? 1 : -1; G.prints.push({ x: (x + 0.5) * TS - Math.sin(a) * 4 * s, y: (y + 0.5) * TS + Math.cos(a) * 4 * s, a, fake, seen: 0, mem: false, k: G.prints.length }); } } };
  add(TRAIL, false); add(FAKE1, true); add(FAKE2, true);
  const nearest = (x, y) => { for (let r = 0; r < 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (walk(x + dx, y + dy)) return { x: x + dx, y: y + dy }; return { x, y }; };
  G.sock = nearest(21, 26); G.nest = nearest(22, 9);
})();

/* ------------ utilitaires ------------ */
const hasItem = i => G.items.includes(i);
function giveItem(i) { if (!hasItem(i)) { G.items.push(i); save(); } }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function say(speaker, lines) { G.dlg = { sp: speaker, lines, i: 0, n: 0 }; G.p.vx = G.p.vy = 0; }
function bubble(e, text, dur = 2.5) { G.bubbles = G.bubbles.filter(b => b.e !== e); G.bubbles.push({ e, text, t: dur }); }
function floater(x, y, text, col) { G.floaters.push({ x, y, text, t: 1.6, col: col || '#f4c95d' }); }
function banner(text, dur = 4) { G.banner = { text, t: dur }; }
function part(o) { if (G.parts.length < 400) G.parts.push(Object.assign({ vx: 0, vy: 0, life: 1, max: 1, g: 0, r: 3, col: '#fff', kind: 'dot' }, o, { max: o.life || 1 })); }
function hint(t) { if (!t) return; const s = Math.floor(t[0] / 10) + ',' + Math.floor(t[1] / 8); if (!G.hints.includes(s)) { G.hints.push(s); G.mapDirty = true; save(); } }
const tone = (...a) => NM.sfx.tone(...a), noise = (...a) => NM.sfx.noise(...a);

/* ------------ interactions proches ------------ */
function interTargets() {
  const out = [], p = G.p, near = (tx, ty) => Math.hypot(px(tx) - p.x, px(ty) - p.y) <= 1.4 * TS;
  const push = (tx, ty, label, fn) => { if (near(tx, ty)) out.push({ x: px(tx), y: px(ty), fn, label, d: Math.hypot(px(tx) - p.x, px(ty) - p.y) }); };
  for (const k in SIGNS) { const [x, y] = k.split(',').map(Number), s = SIGNS[k]; push(x, y, 'Lire', () => { NM.sfx.ok(); say('Panneau', [s[1]]); hint(s[2]); }); }
  for (const k in ELVES) { const [x, y] = k.split(',').map(Number), s = ELVES[k]; push(x, y, 'Parler', () => { NM.sfx.click(); const seen = G.seen[s[0]]; G.seen[s[0]] = 1; say(s[1], (seen ? [s[2][s[2].length - 1]] : s[2]).map(l => l.replace('{sif}', devKey('whistle')))); if (s[3]) (Array.isArray(s[3][0]) ? s[3] : [s[3]]).forEach(hint); }); }
  push(6, 37, G.snowmanNose ? 'Prendre le nez' : hasItem('carotte') ? 'Rendre le nez' : 'Regarder', () => {
    if (G.snowmanNose) { G.snowmanNose = false; giveItem('carotte'); NM.sfx.click(); say('Bonhomme de neige', ['Tu retires le nez du bonhomme de neige. Il fait la moue.']); save(); }
    else if (hasItem('carotte')) { G.snowmanNose = true; G.items = G.items.filter(i => i !== 'carotte'); NM.sfx.ok(); NM.rumble(0.3, 120); say('Bonhomme de neige', ['Tu remets le nez en place. Le bonhomme de neige sourit.']); SEC('nez', 'Le nez retrouvé'); save(); }
    else say('Bonhomme de neige', ['Il fait la moue, sans son nez.']);
  });
  if (!G.seen.cabane) push(SECRET_SPOT.x, SECRET_SPOT.y, 'Fouiller', () => {
    G.seen.cabane = 1; NM.sfx.ok(); NM.rumble(0.5, 220);
    say('Cabane', ['Un sac de charbon, des bottes noires, un fouet de brindilles... et un mot : « Je voulais juste un câlin. » Signé P.F.']); SEC('planque', 'Planque du Fouettard'); save();
  });
  for (const [x, y] of DECOYS) push(x, y, 'Regarder', () => { NM.sfx.click(); say('Sapin', ['Ce n\'est qu\'une boule de Noël accrochée par un lutin farceur.']); });
  for (const it of G.pickups) if (!hasItem(it.id)) push(it.x, it.y, 'Prendre', () => { giveItem(it.id); NM.sfx.ok(); say('Objet', [it.text]); floater(px(it.x), px(it.y) - 20, it.id === 'cloche' ? '+ cloche' : '+ lanterne'); });
  push(G.sock.x, G.sock.y, 'Regarder', () => { NM.sfx.click(); say('Piste', ['La chaussette de Pipo !']); });
  push(G.nest.x, G.nest.y, 'Regarder', () => { NM.sfx.click(); say('Piste', ['Un nid... vide.']); });
  for (let i = 1; i <= 9; i++) {
    const r = G.rennes[i]; if (r.state !== 'WILD') continue;
    const d = Math.hypot(r.x - p.x, r.y - p.y);
    if (d <= 1.4 * TS && RACT[i]) { const a = RACT[i](r, false); if (a) out.push({ x: r.x, y: r.y, fn: () => RACT[i](r, true), label: a, d }); }
  }
  // cloche des jumeaux
  if (hasItem('cloche') && G.twin.calm <= 0 && G.twin.cool <= 0) {
    for (const i of [7, 8]) { const r = G.rennes[i]; if (r.state === 'WILD' && Math.hypot(r.x - p.x, r.y - p.y) < 7 * TS) { out.push({ x: p.x, y: p.y, fn: ringBell, label: 'Sonner la cloche', d: 99 }); break; } }
  }
  out.sort((a, b) => a.d - b.d); return out;
}
function ringBell() {
  NM.sfx.bell(1320); setTimeout(() => NM.sfx.bell(1760), 120);
  G.twin.calm = G.twin.max = DF().twin; G.twin.touched = {}; NM.rumble(0.3, 120);
  for (const i of [7, 8]) part({ x: G.rennes[i].x, y: G.rennes[i].y - 20, life: 0.8, vy: -30, r: 6, kind: 'note', col: '#f4c95d' });
}
function action() {
  if (G.mode !== 'play') return;
  if (G.dlg) { const d = G.dlg, line = d.lines[d.i]; if (d.n < line.length) d.n = line.length; else if (++d.i >= d.lines.length) G.dlg = null; else d.n = 0; return; }
  const f = G.rennes[4]; if (f.d.ring) { fringantJudge(f); return; }
  const t = G.target; if (t) t.fn();
}
function whistle() {
  if (G.mode !== 'play' || G.dlg || !G.queue.length) return;
  const T = NM.sfx; T.tone(1400, 0.35, 0.12, 'sine', 0, 0.5);
  for (const grp of G.queue) for (const r of grp) sendHome(r, false);
  G.queue = []; save();
}

/* ------------ file, capture, livraison ------------ */
function totalFollow() { return G.queue.reduce((n, g) => n + g.length, 0); }
function capture(id, noSpeech) {
  if (id === 7 || id === 8) return captureTwins();
  const r = G.rennes[id]; if (!r || r.state !== 'WILD') return;
  r.state = 'SUIT'; r.d = {}; NM.sfx.jingle(); NM.rumble(0.5, 180); if (!noSpeech) bubble(r, CAPTURE_LINE[id]);
  for (let i = 0; i < 12; i++) part({ x: r.x, y: r.y - 14, vx: (Math.random() - .5) * 90, vy: -30 - Math.random() * 60, g: 80, life: 0.8, r: 2.5, col: i % 2 ? '#f4c95d' : '#f5f7fb' });
  G.queue.push([r]);
  enforce(); save();
}
function captureTwins() {
  const a = G.rennes[7], b = G.rennes[8]; if (a.state !== 'WILD' && b.state !== 'WILD') return;
  for (const r of [a, b]) { r.state = 'SUIT'; r.d = {}; }
  G.twin.calm = 0; NM.sfx.jingle(); NM.rumble(0.6, 220); bubble(a, CAPTURE_LINE[7]);
  for (let i = 0; i < 16; i++) part({ x: a.x + (i & 1) * (b.x - a.x), y: a.y - 14, vx: (Math.random() - .5) * 90, vy: -30 - Math.random() * 60, g: 80, life: 0.8, r: 2.5, col: i % 2 ? '#f4c95d' : '#f5f7fb' });
  G.queue.push([a, b]); enforce(); save();
}
function enforce() {
  const lastTwin = () => { const g = G.queue[G.queue.length - 1]; return g && g.length === 2 && g[0].id === 7; };
  while (totalFollow() > (lastTwin() ? 4 : 3) && G.queue.length) { const g = G.queue.shift(); g.forEach(r => sendHome(r, false)); }
}
function slotOf(id) { const i = id - 1; return { x: 36 + (i % 5) * 2, y: 49 + Math.floor(i / 5) * 2 }; }
function sendHome(r, immediate) {
  r.state = 'GOING'; const s = slotOf(r.id), t0 = { x: Math.floor(r.x / TS), y: Math.floor(r.y / TS) };
  r.path = astar(walk(t0.x, t0.y) ? t0.x : Math.floor(G.p.x / TS), walk(t0.x, t0.y) ? t0.y : Math.floor(G.p.y / TS), s.x, s.y); r.pi = 0;
  if (immediate) countDelivered(r);
}
function countDelivered(r) {
  if (r.counted) return; r.counted = true; G.delivered++; NM.sfx.bell(); NM.rumble(0.35, 150); floater(r.x, r.y - 30, '+1 renne');
  save(); if (G.delivered === 5) banner('Plus que quatre ! Le traîneau commence à avoir de la gueule.');
  if (G.delivered >= 9) { NM.rumble(0.7, 400); banner('Les neuf rennes sont de retour ! Le traîneau peut décoller.', 6); G.winAt = G.time + 2.6; }
}
function updateQueue(dt) {
  const p = G.p; G.bufT += dt;
  if (G.bufT >= 0.1) { G.bufT = 0; const l = G.buf[G.buf.length - 1]; if (!l || Math.hypot(l.x - p.x, l.y - p.y) > 0.5) { G.buf.push({ x: p.x, y: p.y }); if (G.buf.length > 90) G.buf.shift(); } }
  G.queue.forEach((grp, gi) => {
    const b = G.buf[Math.max(0, G.buf.length - 1 - (gi + 1) * 5)] || p, nb = G.buf[Math.max(0, G.buf.length - 2 - (gi + 1) * 5)] || b;
    grp.forEach((r, k) => {
      let tx = b.x, ty = b.y; if (grp.length === 2) { const off = k ? 14 : -14; if (p.dir > 1) ty += off; else tx += off; }
      const k2 = 1 - Math.exp(-10 * dt), ox = r.x, oy = r.y; r.x += (tx - r.x) * k2; r.y += (ty - r.y) * k2;
      const mx = r.x - ox, my = r.y - oy, sp = Math.hypot(mx, my) / dt;
      if (sp > 8) { r.dir = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 2 : 3) : (my < 0 ? 1 : 0); r.step = Math.floor(G.time * 8) & 1; r.moving = true; } else r.moving = false;
    });
  });
  if (G.queue.length && inEnclos(Math.floor(p.x / TS), Math.floor(p.y / TS))) { if (totalFollow() >= 4 && !G.debugFin) SEC('attelage', 'Attelage complet'); for (const g of G.queue) g.forEach(r => sendHome(r, true)); G.queue = []; }
  for (let i = 1; i <= 9; i++) {
    const r = G.rennes[i];
    if (r.state === 'GOING') {
      let tgt = r.path[Math.min(r.pi, r.path.length - 1)], dx = tgt.x - r.x, dy = tgt.y - r.y, d = Math.hypot(dx, dy), sp = 192 * dt;
      if (d <= sp) { r.x = tgt.x; r.y = tgt.y; if (++r.pi >= r.path.length) { r.state = 'HOME'; r.moving = false; r.dir = 0; countDelivered(r); } }
      else { r.x += dx / d * sp; r.y += dy / d * sp; r.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0); r.step = Math.floor(G.time * 10) & 1; r.moving = true; }
    }
  }
}

/* ------------ exploration, boussole ------------ */
const inSecret = (x, y) => x >= 63 && y <= 13;   /* le coin nord-est ne sert jamais de cible à la boussole */
const WALKCOUNT = {};
for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (walk(x, y) && !inSecret(x, y)) { const s = Math.floor(x / 10) + ',' + Math.floor(y / 8); WALKCOUNT[s] = (WALKCOUNT[s] || 0) + 1; }
function updateExplore() {
  const cx = G.p.x / TS, cy = G.p.y / TS;
  for (let y = Math.max(0, Math.floor(cy - 7)); y <= Math.min(MH - 1, Math.ceil(cy + 7)); y++) for (let x = Math.max(0, Math.floor(cx - 7)); x <= Math.min(MW - 1, Math.ceil(cx + 7)); x++)
    if (!G.expl[y * MW + x] && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= 7) { G.expl[y * MW + x] = 1; G.explCount++; G.mapDirty = true; }
  const cnt = {}; let best = null, bd = 1e9;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (G.expl[y * MW + x] && walk(x, y) && !inSecret(x, y)) { const s = Math.floor(x / 10) + ',' + Math.floor(y / 8); cnt[s] = (cnt[s] || 0) + 1; }
  for (const s in WALKCOUNT) { if ((cnt[s] || 0) >= WALKCOUNT[s] * 0.5) continue; const [i, j] = s.split(',').map(Number), d = Math.hypot(i * 10 + 5 - cx, j * 8 + 4 - cy); if (d < bd) { bd = d; best = [i * 10 + 5, j * 8 + 4]; } }
  G.compass.on = !!best && G.delivered < 9; if (best) G.compass.a = Math.atan2(best[1] - cy, best[0] - cx);
}
const pctExplored = () => Math.min(100, G.explCount / (MW * MH) * 100);

/* ------------ sauvegarde ------------ */
function packBits(a) { let s = ''; for (let i = 0; i < a.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) if (a[i + k]) b |= 1 << k; s += String.fromCharCode(b); } return btoa(s); }
function unpackBits(str, a) { try { const s = atob(str); for (let i = 0; i < a.length; i++) a[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1; } catch (e) {} }
function save() {
  if (G.finished) return;
  const ids = (f) => G.rennes.filter(r => r && f(r)).map(r => r.id);
  NM.save({ c5: { delivered: ids(r => r.counted), following: ids(r => r.state === 'SUIT'), items: G.items.slice(), explored: packBits(G.expl), t: Math.round(G.clock), sprinted: G.sprinted, snowmanNose: G.snowmanNose, hints: G.hints.slice(), prints: G.prints.filter(p => p.mem).map(p => p.k), pos: [G.p.x / TS, G.p.y / TS], seen: G.seen } });
}
function restore(c) {
  try {
    G.sprinted = !!c.sprinted; G.items = c.items || []; G.snowmanNose = c.snowmanNose !== false; G.clock = c.t || 0; G.hints = c.hints || []; G.seen = c.seen || {}; if (c.explored) unpackBits(c.explored, G.expl);
    G.explCount = G.expl.reduce((a, b) => a + b, 0); (c.prints || []).forEach(k => { if (G.prints[k]) G.prints[k].mem = true; });
    if (c.pos) { G.p.x = c.pos[0] * TS; G.p.y = c.pos[1] * TS; }
    (c.delivered || []).forEach(id => { const r = G.rennes[id], s = slotOf(id); r.state = 'HOME'; r.counted = true; G.delivered++; r.x = px(s.x); r.y = px(s.y); });
    const fl = (c.following || []).map(id => G.rennes[id]); fl.forEach(r => { r.state = 'SUIT'; r.x = G.p.x; r.y = G.p.y; });
    const tw = fl.filter(r => r.id >= 7 && r.id <= 8), oth = fl.filter(r => !(r.id >= 7 && r.id <= 8)); oth.forEach(r => G.queue.push([r])); if (tw.length === 2) G.queue.push(tw);
    G.mapDirty = true; G.started = G.clock > 0;
  } catch (e) {}
}
