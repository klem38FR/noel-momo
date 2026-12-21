/* Comportements des rennes sauvages et énigmes. */
'use strict';
const PLATES = { '^': { x: 66, y: 40, f: 523, col: '#d7263d' }, '>': { x: 69, y: 42, f: 659, col: '#f4c95d' }, 'v': { x: 66, y: 44, f: 784, col: '#2fb36f' }, '<': { x: 63, y: 42, f: 880, col: '#4aa3ff' } };
const SEQS = [['^', '>', 'v'], ['<', '^', '>', '^'], ['v', '<', '^', '>', '<']];
const COMPL = ['Quelle ramure magnifique !', 'Ton pelage brille comme la neige !', 'Un vrai prince de la forêt !'];
const RODO_PTS = [[44, 7], [32, 7], [52, 6], [48, 11], [40, 10]];
const setDir = (r, dx, dy) => { if (Math.abs(dx) > Math.abs(dy)) r.dir = dx < 0 ? 2 : 3; else if (dy) r.dir = dy < 0 ? 1 : 0; };
function nearestWalk(tx, ty) { for (let k = 0; k < 5; k++) for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) if (walk(tx + dx, ty + dy)) return { x: tx + dx, y: ty + dy }; return { x: tx, y: ty }; }
const plateAt = (tx, ty) => { for (const k in PLATES) if (PLATES[k].x === tx && PLATES[k].y === ty) return k; return null; };
const lit = {}; // plaque -> {t, col}
function light(k, col) { lit[k] = { t: 0.5, col: col || PLATES[k].col }; }

/* ----- interactions (label si possible ; exécute si doIt) ----- */
const RACT = {
  2: (r, go) => { if (!go) return 'Danser'; const z = r.d.z; if (!z) { r.d.z = { mode: 'demo', round: 0, idx: 0, t: 0.4, step: -1 }; bubble(r, 'Suis mon rythme, Père Noël !'); } else if (z.mode !== 'between') { z.mode = 'demo'; z.t = 0.4; z.step = -1; z.idx = 0; } },
  3: (r, go) => { if (r.d.st !== 'calm') return null; if (!go) return 'Câlin'; capture(3); },
  4: (r, go) => { if (r.d.ring) return null; if (!go) return 'Complimenter'; r.d.ring = { t: 0, n: 0 }; bubble(r, COMPL[0], 2.4); },
  5: (r, go) => { if (!go) return 'Attraper'; if (!G.p.sprint) capture(5); },
  6: (r, go) => { if (r.d.eat) return null; if (!go) return hasItem('carotte') ? 'Donner la carotte' : 'Parler';
    if (hasItem('carotte')) { r.d.eat = 2; r.d.crocs = 0; bubble(r, 'Miam...', 2); } else { NM.rumble(0.15, 80); for (let i = 0; i < 4; i++) part({ x: r.x + (Math.random() - .5) * 20, y: r.y - 24, vy: -20, life: 1, kind: 'heart', col: '#8a97a8', r: 5 }); } },
  7: (r, go) => twinTalk(r, go, 'On ne se sépare jamais.'),
  8: (r, go) => twinTalk(r, go, 'Même pas sans notre cloche.'),
  9: (r, go) => { if (!go) return 'Attraper'; capture(9); }
};
function twinTalk(r, go, line) { if (hasItem('cloche')) return null; if (!go) return 'Parler'; bubble(r, line, 3); }
function fringantJudge(f) {
  const rg = f.d.ring, ok = Math.abs(rg.t - 1.2) <= DF().win;
  if (ok) { NM.sfx.ok(); if (++rg.n >= 3) { f.d.ring = null; capture(4); } else { rg.t = 0; bubble(f, COMPL[rg.n], 2.4); } }
  else { NM.sfx.ko(); rg.t = 0; }
}

/* ----- Tornade ----- */
function tornadePick(r) {
  const cur = dist(r, G.p); let best = null, bs = -1e9, bd = 0;
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, dx = Math.cos(a), dy = Math.sin(a); let n = 0;
    while (n < 10 && boxFree(r.x + dx * (n + 1) * 16, r.y + dy * (n + 1) * 16)) n++;
    if (n === 0) continue;
    const run = Math.min(172.8 * DF().tor * 0.5, n * 16), nd = Math.hypot(r.x + dx * run - G.p.x, r.y + dy * run - G.p.y), sc = nd / TS + 0.3 * (n / 2);
    if (sc > bs) { bs = sc; best = [dx, dy]; bd = nd; }
  }
  r.d.stuck = !best || bd - cur < 6; r.d.v = best || [0, 0];
}
const UP = {};
UP[1] = (r, dt) => {
  const d = r.d, p = G.p, dd = dist(r, p) / TS; d.st = d.st || 'idle'; d.run = d.run || 0; d.ang = d.ang || 0;
  if (d.st === 'pant') {
    r.moving = false; r.pant = true; d.pt -= dt; if (Math.random() < dt * 8) part({ x: r.x + 10, y: r.y - 18, vy: -20, vx: 10, life: 0.7, r: 3, col: '#f5f7fb', kind: 'puff' });
    if (dd * TS < TS) { capture(1); return; } if (d.pt <= 0) { d.st = 'idle'; d.run = 0; r.pant = false; } return;
  }
  if (dd < 8) { if (d.first == null) d.first = G.clock; d.st = 'run'; } else if (dd > 11) d.st = 'idle';
  if (d.st === 'run') {
    d.dt = (d.dt || 0) - dt; if (d.dt <= 0 || !d.v) { d.dt = 0.15; tornadePick(r); }
    const m = moveBox(r, d.v[0] * 172.8 * DF().tor * dt, d.v[1] * 172.8 * DF().tor * dt); if (m.hx || m.hy) d.dt = 0;
    setDir(r, d.v[0], d.v[1]); r.moving = true; r.run = true; r.step = Math.floor(G.time * 12) & 1; d.run += dt;
    if (Math.random() < dt * 10) part({ x: r.x, y: r.y + 8, vx: -d.v[0] * 20, vy: -10, life: 0.5, r: 3, col: '#f5f7fb', kind: 'puff' });
    if (d.stuck && dd * TS < TS) { capture(1); return; }
    if (d.run >= 4) { d.st = 'pant'; d.pt = (G.clock - d.first > 90) ? 5 : 2.5; r.run = false; }
  } else {
    r.run = false; d.ang += dt; const tx = r.ox + Math.cos(d.ang) * 96, ty = r.oy + Math.sin(d.ang) * 96, dx = tx - r.x, dy = ty - r.y, l = Math.hypot(dx, dy) || 1;
    moveBox(r, dx / l * Math.min(96 * dt, l), dy / l * Math.min(96 * dt, l)); setDir(r, dx, dy); r.moving = true; r.step = Math.floor(G.time * 8) & 1;
  }
};
/* ----- Danseur ----- */
let lastPlate = null;
UP[2] = (r, dt) => {
  const z = r.d.z, p = G.p; r.z = 0;
  const cur = plateAt(Math.floor(p.x / TS), Math.floor(p.y / TS));
  if (cur && cur !== lastPlate) {
    light(cur); tone(PLATES[cur].f, 0.3, 0.12, 'triangle');
    if (z && z.mode === 'input') {
      if (cur === SEQS[z.round][z.idx]) { if (++z.idx >= SEQS[z.round].length) { NM.sfx.ok(); if (z.round >= 2) { capture(2); return; } z.round++; z.mode = 'between'; z.t = 1.2; } }
      else { NM.sfx.ko(); NM.rumble(0.4, 160); for (const k in PLATES) light(k, '#d7263d'); z.mode = 'fail'; z.t = 1.0; }
    }
  }
  lastPlate = cur;
  if (!z) { r.dir = 0; return; }
  if (z.mode === 'between' || z.mode === 'fail') { z.t -= dt; if (z.t <= 0) { z.mode = 'demo'; z.t = 0.4; z.step = -1; z.idx = 0; } }
  else if (z.mode === 'demo') {
    z.t -= dt; const seq = SEQS[z.round];
    if (z.t <= 0) { z.step++; if (z.step >= seq.length) { z.mode = 'input'; z.idx = 0; r.hop = null; } else { const k = seq[z.step]; light(k); tone(PLATES[k].f, 0.35, 0.14, 'triangle'); z.t = DF().dance; r.hop = { from: { x: r.x, y: r.y }, to: { x: px(PLATES[k].x), y: px(PLATES[k].y) }, t: 0 }; } }
  }
  if (r.hop) { r.hop.t += dt / 0.4; const h = Math.min(1, r.hop.t); r.x = r.hop.from.x + (r.hop.to.x - r.hop.from.x) * h; r.y = r.hop.from.y + (r.hop.to.y - r.hop.from.y) * h; r.z = Math.sin(h * Math.PI) * 14; if (h >= 1) r.hop = null; }
  else { const k = 1 - Math.exp(-6 * dt); r.x += (r.ox - r.x) * k; r.y += (r.oy - r.y) * k; }
  r.step = Math.floor(G.time * 6) & 1;
};
/* ----- Furie ----- */
UP[3] = (r, dt) => {
  const d = r.d, pd = dist(r, G.p) / TS; d.st = d.st || 'idle'; d.imp = d.imp || 0; r.shake = 0;
  if (d.st === 'calm') { r.sit = true; return; }
  if (d.st === 'idle') { if (pd < 9) { d.st = 'ann'; d.t = 0.9; noise(0.4, 250, 0.2); } }
  else if (d.st === 'ann') {
    d.t -= dt; r.shake = 1; if (Math.random() < dt * 14) part({ x: r.x + (Math.random() - .5) * 16, y: r.y - 6, vy: -25, life: 0.6, r: 4, col: 'rgba(215,38,61,.7)', kind: 'puff' });
    if (d.t <= 0) { const a = Math.atan2(G.p.y - r.y, G.p.x - r.x); d.cx = Math.cos(a); d.cy = Math.sin(a); d.st = 'charge'; d.ct = 0; setDir(r, d.cx, d.cy); }
  } else if (d.st === 'charge') {
    d.ct += dt; r.moving = true; r.run = true; r.step = Math.floor(G.time * 14) & 1;
    const m = moveBox(r, d.cx * DF().furie * dt, d.cy * DF().furie * dt);
    if (Math.random() < dt * 20) part({ x: r.x, y: r.y + 6, life: 0.4, r: 3, col: '#f5f7fb', kind: 'puff' });
    if (G.p.hit <= 0 && dist(r, G.p) < 30) { moveBox(G.p, d.cx * 64, d.cy * 64); G.p.hit = 1; NM.sfx.ko(); NM.rumble(0.9, 260); }
    if (m.hx || m.hy || d.ct > 4) {
      tone(110, 0.3, 0.15, 'square'); noise(0.15, 300, 0.2); NM.rumble(0.6, 200); d.imp++; r.moving = false; r.run = false;
      for (let i = 0; i < 10; i++) part({ x: r.x + d.cx * 14, y: r.y - 8, vx: (Math.random() - .5) * 120, vy: -50 * Math.random(), g: 120, life: 0.5, r: 2, col: '#f5f7fb' });
      if (d.imp >= 3) { d.st = 'calm'; bubble(r, 'Bon... je me suis un peu emportée.', 3); } else { d.st = 'stun'; d.t = 3.5; bubble(r, 'Aïe... mes bois...', 2.5); }
    }
  } else if (d.st === 'stun') { d.t -= dt; if (d.t <= 0) { d.st = 'pause'; d.t = 1.2; } }
  else if (d.st === 'pause') { d.t -= dt; if (d.t <= 0) { d.st = pd < 9 ? 'ann' : 'idle'; d.t = 0.9; if (d.st === 'ann') { noise(0.4, 250, 0.2); } } }
};
/* ----- Fringant ----- */
UP[4] = (r, dt) => {
  const rg = r.d.ring; r.dir = 0;
  if (rg) { rg.t += dt; if (rg.t > 1.45) rg.t = 0; if (dist(r, G.p) > 3 * TS) r.d.ring = null; }
  if (Math.random() < dt * 1.2) part({ x: r.x + (Math.random() - .5) * 30, y: r.y - 20 - Math.random() * 20, life: 0.6, r: 3, col: '#fff', kind: 'spark' });
};
/* ----- Comète ----- */
UP[5] = (r, dt) => {
  const d = r.d; d.b = d.b || 0; r.dir = r.dir || 0;
  if (d.jump) {
    const j = d.jump; j.t += dt / 0.55; const h = Math.min(1, j.t); r.x = j.sx + (j.tx - j.sx) * h; r.y = j.sy + (j.ty - j.sy) * h; r.z = Math.sin(h * Math.PI) * 22; r.moving = true; r.step = 1;
    for (let i = 0; i < 1; i++) part({ x: r.x, y: r.y - 10, life: 0.6, r: 2.5, col: '#f4c95d', kind: 'spark' });
    if (h >= 1) { d.jump = null; r.z = 0; r.moving = false; } return;
  }
  if (G.p.sprint && dist(r, G.p) < 5 * TS && d.b < 2) {
    const t = d.b === 0 ? [11, 4] : [12, 10], w = nearestWalk(t[0], t[1]); d.b++; d.jump = { sx: r.x, sy: r.y, tx: px(w.x), ty: px(w.y), t: 0 };
    setDir(r, d.jump.tx - r.x, d.jump.ty - r.y); bubble(r, 'Chuuut ! Pas si vite !', 2.2);
  }
  if (Math.random() < dt * 5) part({ x: r.x - 10, y: r.y - 6, vy: 8, vx: -8, life: 0.8, r: 2, col: '#f4c95d', kind: 'spark' });
};
/* ----- Cupidon ----- */
UP[6] = (r, dt) => {
  const d = r.d; r.dir = 0;
  if (d.eat) {
    d.eat -= dt; const e = 2 - d.eat; if (e > 0.3 * (d.crocs + 1) * 1.7 - 0.3 && d.crocs < 3) { d.crocs++; NM.sfx.ok(); }
    if (Math.random() < dt * 14) part({ x: r.x + (Math.random() - .5) * 20, y: r.y - 26, vy: -30, life: 1, kind: 'heart', col: '#ff6f91', r: 6 });
    if (d.eat <= 0) { d.eat = 0; G.items = G.items.filter(i => i !== 'carotte'); capture(6); }
  }
};
/* ----- Jumeaux ----- */
function updateTwins(dt) {
  const t = G.twin; t.cool -= dt; const a = G.rennes[7], b = G.rennes[8];
  if (a.state !== 'WILD' && b.state !== 'WILD') return;
  if (t.calm > 0) {
    t.calm -= dt;
    for (const r of [a, b]) if (!t.touched[r.id] && dist(r, G.p) < TS) { t.touched[r.id] = true; NM.sfx.ok(); }
    if (t.touched[7] && t.touched[8]) { captureTwins(); return; }
    if (t.calm <= 0) { t.touched = {}; t.cool = 3; t.gather = true; bubble(a, 'Ne me laisse pas !', 2); NM.sfx.ko(); }
  }
  if (t.gather) { for (const [r, tx] of [[a, px(65)], [b, px(67)]]) { const dx = tx - r.x, l = Math.abs(dx); if (l > 1) { r.x += Math.sign(dx) * Math.min(l, 48 * dt); r.moving = true; r.dir = dx < 0 ? 2 : 3; r.step = Math.floor(G.time * 8) & 1; } else r.moving = false; } }
  a.calm = b.calm = t.calm > 0;
}
/* ----- Rodolphe ----- */
UP[9] = (r, dt) => {
  const d = r.d; d.pi = d.pi || 0; d.pause = d.pause == null ? 3 : d.pause; d.pt = (d.pt || 0) - dt;
  if (d.pt <= 0) { d.pt = 3; pouet(r); }
  if (d.pause > 0) { d.pause -= dt; r.moving = false; if (d.pause <= 0) { d.pi = (d.pi + 1) % RODO_PTS.length; const t = RODO_PTS[d.pi]; d.path = astar(Math.floor(r.x / TS), Math.floor(r.y / TS), t[0], t[1]); d.k = 0; } return; }
  const t = d.path[Math.min(d.k, d.path.length - 1)], dx = t.x - r.x, dy = t.y - r.y, l = Math.hypot(dx, dy), sp = DF().rod * dt;
  if (l <= sp) { r.x = t.x; r.y = t.y; if (++d.k >= d.path.length) { d.pause = 3; r.moving = false; } } else { r.x += dx / l * sp; r.y += dy / l * sp; setDir(r, dx, dy); r.moving = true; r.step = Math.floor(G.time * 4) & 1; }
};
function pouet(r) {
  const c = NM.sfx.ctx(); if (!c || !NM.sfx._g) return; const dx = (r.x - G.p.x) / TS, d = Math.hypot(dx, (r.y - G.p.y) / TS), vol = Math.max(0, 0.16 * (1 - d / 40)); if (vol < 0.005) return;
  const pan = Math.max(-1, Math.min(1, dx / 12)); [660, 880].forEach((f, i) => {
    const t = c.currentTime + i * 0.12, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    let out = g; if (c.createStereoPanner) { const sp = c.createStereoPanner(); sp.pan.value = pan; g.connect(sp); out = sp; }
    o.connect(g); out.connect(NM.sfx._g); o.start(t); o.stop(t + 0.15);
  });
  part({ x: r.x, y: r.y - 26, vy: -14, life: 0.9, kind: 'note', col: '#d7263d', r: 6 });
}
/* cris des rennes : spatialisés (stéréo) et de plus en plus forts quand on s'approche */
function callAt(r, id) {
  const c = NM.sfx.ctx(); if (!c || !NM.sfx._g) return; const dx = (r.x - G.p.x) / TS, d = Math.hypot(dx, (r.y - G.p.y) / TS), vol = 0.14 * Math.pow(Math.max(0, 1 - d / 28), 1.6); if (vol < 0.004) return;
  const pan = Math.max(-1, Math.min(1, dx / 14)), t = c.currentTime;
  const note = (f, f2, dur, type, when) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + when); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + when + dur);
    g.gain.setValueAtTime(0.0001, t + when); g.gain.exponentialRampToValueAtTime(vol, t + when + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + when + dur);
    o.connect(g); let out = g; if (c.createStereoPanner) { const sp = c.createStereoPanner(); sp.pan.value = pan; g.connect(sp); out = sp; } out.connect(NM.sfx._g); o.start(t + when); o.stop(t + when + dur + 0.05);
  };
  if (id === 1) { note(300, 170, 0.09, 'sawtooth', 0); note(300, 170, 0.09, 'sawtooth', 0.12); note(280, 150, 0.12, 'sawtooth', 0.24); }
  else if (id === 4) { note(880, 1250, 0.3, 'sine', 0); note(1250, 980, 0.25, 'sine', 0.3); }
  else if (id === 5) [2093, 2637, 3136].forEach((f, i) => note(f, 0, 0.18, 'sine', i * 0.08));
  else if (id === 6) note(500, 720, 0.3, 'triangle', 0);
  else { note(1568, 0, 0.45, 'sine', 0); note(1568 * 1.5, 0, 0.3, 'sine', 0.25); }
}
function updateWild(dt) {
  for (let i = 1; i <= 9; i++) { const r = G.rennes[i]; if (r.state === 'WILD' && UP[i]) UP[i](r, dt); }
  updateTwins(dt); ambient(dt);
  for (const k in lit) { lit[k].t -= dt; if (lit[k].t <= 0) delete lit[k]; }
}
/* ----- ambiance sonore / visuelle locale ----- */
function ambient(dt) {
  const A = G.ambient, p = G.p, tx = p.x / TS, ty = p.y / TS, tk = (k, per, fn) => { A.t[k] = (A.t[k] || 0) - dt; if (A.t[k] <= 0) { A.t[k] = per; fn(); } };
  const dan = G.rennes[2];
  if (dan.state === 'WILD') { const d = Math.hypot(tx - 66, ty - 42); if (d < 12) tk('mb', 1.2, () => { const n = [1047, 1319, 1568, 1319]; tone(n[(G.time / 1.2 | 0) % 4], 0.5, 0.05 * (1 - d / 12), 'sine'); }); }
  if (G.rennes[3].state === 'WILD' && Math.hypot(tx - 11.5, ty - 26) < 10) tk('gr', 4, () => noise(0.5, 140, 0.12, 'lowpass'));
  if (G.rennes[7].state === 'WILD' && Math.hypot(tx - 66, ty - 28) < 22) tk('th', 7 + Math.random() * 3, () => { G.bolt = 0.25; noise(0.7, 120, 0.1, 'lowpass'); });
  if (G.bolt > 0) G.bolt -= dt;
  for (const i of [1, 4, 5, 6, 7, 8]) { const r = G.rennes[i]; if (r.state === 'WILD') tk('c' + i, 6 + (i % 3) * 1.7 + Math.random() * 2, () => callAt(r, i)); }
  if (Math.hypot(tx - 72.5, ty - 4) < 20) tk('smk', 0.7, () => part({ x: 72.4 * TS + Math.random() * 6, y: 2.7 * TS, vx: 5 + Math.random() * 4, vy: -15, life: 2.6, r: 3.2, col: 'rgba(214,220,232,.85)', kind: 'puff' }));
  if (G.rennes[6].state === 'WILD' && Math.hypot(tx - 40, ty - 27) < 8) tk('ht', 0.4, () => part({ x: (35 + Math.random() * 8) * TS, y: (22 + Math.random() * 6) * TS, vy: -18, life: 1.6, kind: 'heart', col: '#ff6f91', r: 5 }));
  if (G.rennes[1].state === 'WILD' && G.rennes[1].run && Math.hypot(tx - G.rennes[1].x / TS, ty - G.rennes[1].y / TS) < 12) tk('hf', 0.22, () => noise(0.04, 600, 0.05));
}
