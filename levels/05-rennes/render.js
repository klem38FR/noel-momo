/* Rendu Canvas : monde, entités, brouillard, HUD, carte. */
'use strict';
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const V = { s: 1, dpr: 1, S: 1, vw: 800, vh: 450, hs: 1 };
function resize() {
  V.dpr = Math.min(2, window.devicePixelRatio || 1); V.s = Math.max(1, Math.min(3, Math.min(innerWidth / (22 * 32), innerHeight / (13 * 32))));
  V.S = V.dpr * V.s; cv.width = Math.round(innerWidth * V.dpr); cv.height = Math.round(innerHeight * V.dpr);
  V.vw = innerWidth / V.s; V.vh = innerHeight / V.s; V.hs = Math.max(0.75, Math.min(1.5, innerHeight / 560)) * Math.min(1.5, NM.settings().texte || 1);
}
addEventListener('resize', resize); addEventListener('nm:settings', resize); resize();
const FLAKES = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2, s: 0.04 + Math.random() * 0.06, p: Math.random() * 6 }));
const MAPCV = mk(MW, MH), MAPCOL = { '.': '#e8eef7', ',': '#b8c8de', '~': '#9fd3e6', O: '#2b6a8c', _: '#c9b896', G: '#c9b896', f: '#9fb0c8', g: '#6a6482', '#': '#1f7a4d', T: '#1f7a4d', d: '#1f7a4d', L: '#8a9bb0', X: '#3a3548', '=': '#8a5a3b', B: '#d7263d', R: '#8896ab', P: '#f4c95d', E: '#1f7a4d', N: '#fff' };
function refreshMap() {
  const g = MAPCV.getContext('2d'), im = g.createImageData(MW, MH);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = (y * MW + x) * 4, c = G.expl[y * MW + x] ? (MAPCOL[tile(x, y)] || '#e8eef7') : '#0d1b2e';
    const v = parseInt(c.slice(1), 16); im.data[i] = v >> 16; im.data[i + 1] = v >> 8 & 255; im.data[i + 2] = v & 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); G.mapDirty = false;
}
const rect = (g, x, y, w, h) => g;
function rrS(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

function render() {
  const g = ctx, S = V.S, cam = G.cam, p = G.p, t = G.time;
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#0d1b2e'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(S, 0, 0, S, -Math.round(cam.x * S), -Math.round(cam.y * S));
  const x0 = Math.max(0, Math.floor(cam.x / TS) - 1), x1 = Math.min(MW - 1, Math.ceil((cam.x + V.vw) / TS)), y0 = Math.max(0, Math.floor(cam.y / TS) - 1), y1 = Math.min(MH - 1, Math.ceil((cam.y + V.vh) / TS) + 2);
  g.drawImage(GROUND, x0 * TS, y0 * TS, (x1 - x0 + 1) * TS, (y1 - y0 + 1) * TS, x0 * TS, y0 * TS, (x1 - x0 + 1) * TS, (y1 - y0 + 1) * TS);
  drawDecals(g, t);
  /* entités triées */
  const ents = [];
  ents.push({ y: p.y + 10, f: () => drawSanta(g, p.x, p.y + 10, p.dir, p.step) });
  for (let i = 1; i <= 9; i++) { const r = G.rennes[i]; ents.push({ y: r.y + 10 + (r.state === 'SUIT' ? -1 : 0), f: () => drawRenne(g, r) }); }
  ents.sort((a, b) => a.y - b.y); let ei = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const c = tile(x, y), v = (x * 7 + y * 13) % 3;
      if (c === '#') drawTree(g, x, y, v, true); else if (c === 'T') drawTree(g, x, y, v, false);
      else if (c === 'd') { drawTree(g, x, y, 1, true); } else if (c === 'R') drawRock(g, x, y, inCave(x, y));
      else if (c === 'N') drawSnowman(g, x, y, G.snowmanNose); else if (c === 'P') drawSign(g, x, y); else if (c === 'E') drawElf(g, x, y, t);
      else if (c === 'g' || c === 'f') { /* rien */ }
    }
    while (ei < ents.length && Math.floor(ents[ei].y / TS) <= y) ents[ei++].f();
  }
  while (ei < ents.length) ents[ei++].f();
  for (const it of G.pickups) if (!hasItem(it.id)) drawPickup(g, it, t);
  if (!G.seen.cabane) { const gx = SECRET_SPOT.x * TS + 16, gy = SECRET_SPOT.y * TS + 20; shadow(g, gx, gy + 8, 9); rr(g, gx - 8, gy - 6, 16, 13, 2, '#8a5a3b'); g.fillStyle = '#f4c95d'; g.fillRect(gx - 1.5, gy - 6, 3, 13); g.fillRect(gx - 8, gy - 1, 16, 2.5); if ((t * 1.5 | 0) % 3 === 0) { g.fillStyle = '#fff'; star4(g, gx + 9, gy - 10, 3.5); } }
  drawParts(g);
  /* brouillard et grotte */
  const inV = (a, b, c, d) => !(a * TS > cam.x + V.vw || c * TS < cam.x || b * TS > cam.y + V.vh || d * TS < cam.y);
  const lan = hasItem('lanterne'), rad = lan ? 6 : 3.5;
  if (inV(17, 1, 63, 14)) drawDarkness(g, FOGMASK, 'rgba(220,230,245,0.93)', cam, V.vw, V.vh, S, p.x, p.y - 6, rad);
  if (inV(2, 13, 21, 29)) {
    drawDarkness(g, CAVEMASK, 'rgba(8,6,16,0.94)', cam, V.vw, V.vh, S, p.x, p.y - 6, rad);
    if (lan && inCave(Math.floor(p.x / TS), Math.floor(p.y / TS))) { const gr = g.createRadialGradient(p.x, p.y - 6, 4, p.x, p.y - 6, 170); gr.addColorStop(0, 'rgba(244,201,93,.22)'); gr.addColorStop(1, 'rgba(244,201,93,0)'); g.fillStyle = gr; g.fillRect(p.x - 170, p.y - 176, 340, 340); }
  }
  g.setTransform(S, 0, 0, S, -Math.round(cam.x * S), -Math.round(cam.y * S));
  if (lan && tileAtPx(p.x, p.y) === 'f') { const gr = g.createRadialGradient(p.x, p.y - 6, 3, p.x, p.y - 6, 120); gr.addColorStop(0, 'rgba(244,201,93,.2)'); gr.addColorStop(1, 'rgba(244,201,93,0)'); g.fillStyle = gr; g.fillRect(p.x - 120, p.y - 126, 240, 240); }
  /* percée du brouillard : nez et boules */
  for (const [dx, dy] of DECOYS) { const cx = dx * TS + 22, cy = dy * TS - 4, gr = g.createRadialGradient(cx, cy, 1, cx, cy, 11); gr.addColorStop(0, 'rgba(215,38,61,.9)'); gr.addColorStop(1, 'rgba(215,38,61,0)'); g.fillStyle = gr; g.fillRect(cx - 11, cy - 11, 22, 22); ell(g, cx, cy, 3.5, 3.5, '#d7263d'); ell(g, cx - 1, cy - 1, 1, 1, '#fff'); }
  const rd = G.rennes[9];
  if (rd.state === 'WILD') { const f = FACE[rd.dir], cx = rd.x + (rd.dir > 1 ? f[0] * 18 : 0), cy = rd.y - 4 + (rd.dir < 2 ? f[1] * 8 : 0), pu = 1 + 0.25 * Math.sin(t * 2 * Math.PI), rr0 = 12 * pu, gr = g.createRadialGradient(cx, cy, 1, cx, cy, rr0); gr.addColorStop(0, 'rgba(255,90,90,.95)'); gr.addColorStop(1, 'rgba(215,38,61,0)'); g.fillStyle = gr; g.fillRect(cx - rr0, cy - rr0, rr0 * 2, rr0 * 2); ell(g, cx, cy, 3.4 * pu, 3.4 * pu, '#d7263d'); }
  g.fillStyle = 'rgba(13,27,46,.18)'; g.fillRect(cam.x, cam.y, V.vw, V.vh);
  if (G.bolt > 0) { g.strokeStyle = 'rgba(255,255,200,' + Math.min(1, G.bolt * 4) + ')'; g.lineWidth = 2; g.beginPath(); g.moveTo(66 * TS, 14 * TS); g.lineTo(66 * TS + 8, 15.5 * TS); g.lineTo(66 * TS - 4, 16 * TS); g.lineTo(66 * TS + 6, 17.4 * TS); g.stroke(); }
  g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  if (!NM.reducedMotion) drawSnowFx(g); drawBubbles(g); drawHud(g);
  if (G.mode === 'map') drawMap(g);
}
function drawDecals(g, t) {
  for (const f of G.foot) { g.fillStyle = 'rgba(110,135,175,' + 0.5 * Math.min(1, f.t / 3) + ')'; g.beginPath(); g.ellipse(f.x, f.y, 3.5, 2.2, 0, 0, 7); g.fill(); }
  for (const k in PLATES) {
    const P = PLATES[k], x = P.x * TS + 2, y = P.y * TS + 2, l = lit[k], a = l ? 1 : 0.55;
    g.globalAlpha = a; rrS(g, x, y, 28, 28, 5); g.fillStyle = l ? l.col : '#7d8fab'; g.fill(); rrS(g, x + 3, y + 3, 22, 22, 3); g.fillStyle = l ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.2)'; g.fill();
    g.fillStyle = l ? '#fff' : P.col; g.beginPath(); const cx = x + 14, cy = y + 14, d = { '^': [0, -1], '>': [1, 0], 'v': [0, 1], '<': [-1, 0] }[k], q = [-d[1], d[0]];
    g.moveTo(cx + d[0] * 8, cy + d[1] * 8); g.lineTo(cx - d[0] * 6 + q[0] * 7, cy - d[1] * 6 + q[1] * 7); g.lineTo(cx - d[0] * 6 - q[0] * 7, cy - d[1] * 6 - q[1] * 7); g.fill(); g.globalAlpha = 1;
    if (l) { const gr = g.createRadialGradient(cx, cy, 2, cx, cy, 34); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(cx - 34, cy - 34, 68, 68); }
  }
  for (const pr of G.prints) {
    if (pr.vis <= 0.02) continue; g.save(); g.translate(pr.x, pr.y); g.rotate(pr.a); g.globalAlpha = pr.vis * 0.9; g.fillStyle = '#5f7799'; const s = pr.fake ? 0 : 1;
    g.beginPath(); g.ellipse(0, -1.8, 2.6 + s * 0.7, 1.5 + s * 0.4, 0, 0, 7); g.ellipse(0, 1.8, 2.6 + s * 0.7, 1.5 + s * 0.4, 0, 0, 7); g.fill(); g.restore();
  }
  // éclat sur l'île de Fringant
  const f = G.rennes[4]; if (f.state === 'WILD') { const a = 0.5 + 0.5 * Math.sin(t * 3); g.fillStyle = 'rgba(255,255,255,' + (0.4 + 0.5 * a) + ')'; star4(g, 19.5 * TS + 18, 34.5 * TS + 2, 5 + a * 3); }
  if (inEnclos(Math.floor(G.p.x / TS), Math.floor(G.p.y / TS)) === false && G.delivered < 9) { /* rien */ }
}
function star4(g, x, y, r) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.25, y - r * 0.25); g.lineTo(x + r, y); g.lineTo(x + r * 0.25, y + r * 0.25); g.lineTo(x, y + r); g.lineTo(x - r * 0.25, y + r * 0.25); g.lineTo(x - r, y); g.lineTo(x - r * 0.25, y - r * 0.25); g.fill(); }
function drawPickup(g, it, t) {
  const x = it.x * TS + 16, y = it.y * TS + 22 + Math.sin(t * 3) * 1.5; shadow(g, x, it.y * TS + 28, 8);
  if (it.id === 'lanterne') { rr(g, x - 5, y - 14, 10, 14, 2, '#5a3a22'); rr(g, x - 3.5, y - 12, 7, 10, 2, '#f4c95d'); g.strokeStyle = '#5a3a22'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y - 15, 4, Math.PI, 0); g.stroke(); const pu = 34 + Math.sin(t * 2.4) * 5, gr = g.createRadialGradient(x, y - 7, 1, x, y - 7, pu); gr.addColorStop(0, 'rgba(244,201,93,.65)'); gr.addColorStop(1, 'rgba(244,201,93,0)'); g.fillStyle = gr; g.fillRect(x - pu, y - 7 - pu, pu * 2, pu * 2); }
  else { g.fillStyle = '#f4c95d'; g.beginPath(); g.moveTo(x - 7, y); g.quadraticCurveTo(x - 7, y - 14, x, y - 14); g.quadraticCurveTo(x + 7, y - 14, x + 7, y); g.fill(); ell(g, x, y + 1, 3, 3, '#a8782a'); g.fillStyle = '#d7263d'; g.fillRect(x - 1.5, y - 17, 3, 4); if ((t * 2 | 0) % 3 === 0) { g.fillStyle = '#fff'; star4(g, x + 8, y - 12, 4); } }
}
function drawRenne(g, r) {
  const x = r.x, y = r.y + 10 - (r.z || 0), t = G.time;
  if (r.state === 'HOME') { const bob = Math.sin(t * 2 + r.id) > 0.8; drawReindeer(g, x, y, r.dir, bob ? 1 : 0, r.id, t, {}); return; }
  if (r.shake) g.save(), g.translate(Math.sin(t * 60) * 1.2, 0);
  drawReindeer(g, x, y, r.dir, r.moving ? r.step : 0, r.id, t, { pant: r.pant, run: r.run, sit: r.sit });
  if (r.shake) g.restore();
  if (r.id === 5) { for (let i = 0; i < 3; i++) { g.fillStyle = '#f4c95d'; g.fillRect(x - FACE[r.dir][0] * (14 + i * 5) - 1, y - 12 + Math.sin(t * 6 + i) * 3, 2, 2); } }
  if (r.state !== 'WILD') return;
  const d = r.d;
  if (r.id === 3 && d.st !== undefined && (d.imp || 0) > 0 || (r.id === 3 && d.st === 'stun')) { for (let i = 0; i < 3; i++) { g.fillStyle = i < (d.imp || 0) ? '#f4c95d' : 'rgba(245,247,251,.3)'; star4(g, x - 12 + i * 12, y - 40 + (d.st === 'stun' ? Math.sin(t * 8 + i) * 2 : 0), 5); } }
  if (r.id === 4 && d.ring) { const rg = d.ring, rad = 10 + Math.max(0, 1 - rg.t / 1.2) * 34, cy = y - 14; g.lineWidth = 7; g.strokeStyle = 'rgba(47,179,111,.5)'; g.beginPath(); g.arc(x, cy, 10, 0, 7); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#f4c95d'; g.beginPath(); g.arc(x, cy, rad, 0, 7); g.stroke(); for (let i = 0; i < 3; i++) { g.fillStyle = i < rg.n ? '#f4c95d' : 'rgba(255,255,255,.4)'; star4(g, x - 10 + i * 10, y - 44, 4); } }
  if (r.id === 7 || r.id === 8) { const tw = G.twin; if (tw.calm > 0) { g.fillStyle = 'rgba(13,27,46,.7)'; g.fillRect(x - 15, y - 44, 30, 5); g.fillStyle = '#f4c95d'; g.fillRect(x - 14, y - 43, 28 * tw.calm / (tw.max || 8), 3); } if (tw.touched[r.id]) { g.strokeStyle = '#f4c95d'; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 10, 18, 0, 7); g.stroke(); } }
  if (r.id === 6 && d.eat) { g.fillStyle = '#f28c28'; g.beginPath(); g.moveTo(x + 6, y - 18); g.lineTo(x + 6 + d.eat * 5, y - 14); g.lineTo(x + 6, y - 11); g.fill(); }
}
function drawParts(g) {
  for (const o of G.parts) {
    const a = Math.max(0, o.life / o.max); g.globalAlpha = a;
    if (o.kind === 'puff') { ell(g, o.x, o.y, o.r * (2 - a), o.r * (2 - a), o.col); }
    else if (o.kind === 'spark') { g.fillStyle = o.col; star4(g, o.x, o.y, o.r + 1); }
    else if (o.kind === 'heart') { g.fillStyle = o.col; g.beginPath(); g.arc(o.x - o.r / 2, o.y, o.r / 2, Math.PI, 0); g.arc(o.x + o.r / 2, o.y, o.r / 2, Math.PI, 0); g.lineTo(o.x, o.y + o.r); g.fill(); }
    else if (o.kind === 'note') { g.fillStyle = o.col; g.beginPath(); g.ellipse(o.x, o.y, 3, 2.2, -0.4, 0, 7); g.fill(); g.fillRect(o.x + 2, o.y - 9, 1.5, 9); }
    else { ell(g, o.x, o.y, o.r, o.r, o.col); }
    g.globalAlpha = 1;
  }
}
function drawSnowFx(g) {
  g.fillStyle = 'rgba(255,255,255,.8)'; const W = innerWidth, H = innerHeight;
  for (const f of FLAKES) { const x = ((f.x * W + Math.sin(G.time + f.p) * 14) % W + W) % W, y = f.y * H; g.beginPath(); g.arc(x, y, f.r, 0, 7); g.fill(); }
}
function wrapText(g, text, maxW) { const w = text.split(' '), lines = []; let l = ''; for (const s of w) { const n = l ? l + ' ' + s : s; if (g.measureText(n).width > maxW && l) { lines.push(l); l = s; } else l = n; } if (l) lines.push(l); return lines; }
function drawBubbles(g) {
  const hs = V.hs, fs = Math.round(14 * hs); g.font = '700 ' + fs + 'px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const b of G.bubbles) {
    const sx = (b.e.x - G.cam.x) * V.s, sy = (b.e.y - 36 - G.cam.y) * V.s; const lines = wrapText(g, b.text, 210 * hs), h = lines.length * (fs + 3) + 12, w = Math.max(...lines.map(l => g.measureText(l).width)) + 18;
    g.globalAlpha = Math.min(1, b.t * 3); rrS(g, sx - w / 2, sy - h, w, h, 10); g.fillStyle = '#f5f7fb'; g.fill(); g.strokeStyle = '#8a5a3b'; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(sx - 5, sy - 1); g.lineTo(sx + 5, sy - 1); g.lineTo(sx, sy + 7); g.fillStyle = '#f5f7fb'; g.fill(); g.fillStyle = '#0d1b2e';
    lines.forEach((l, i) => g.fillText(l, sx, sy - h + 6 + (i + 0.5) * (fs + 3))); g.globalAlpha = 1;
  }
  for (const f of G.floaters) { g.globalAlpha = Math.min(1, f.t * 2); g.fillStyle = f.col; g.font = '800 ' + Math.round(18 * hs) + 'px Nunito, sans-serif'; g.fillText(f.text, (f.x - G.cam.x) * V.s, (f.y - G.cam.y) * V.s - (1.6 - f.t) * 30); g.globalAlpha = 1; }
  const tg = G.target; if (tg && !G.dlg && G.mode === 'play') {
    const sx = (tg.x - G.cam.x) * V.s, sy = (tg.y - 44 - G.cam.y) * V.s, key = G.input === 'pad' ? '[A]' : G.input === 'touch' ? 'Toucher' : '[E]', txt = key + ' ' + tg.label;
    g.font = '800 ' + Math.round(14 * hs) + 'px Nunito, sans-serif'; const w = g.measureText(txt).width + 16; rrS(g, sx - w / 2, sy - 12, w, 24, 12); g.fillStyle = 'rgba(13,27,46,.88)'; g.fill(); g.strokeStyle = '#f4c95d'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#f4c95d'; g.fillText(txt, sx, sy);
  }
}
