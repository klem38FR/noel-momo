/* Monde : lecture de la carte, collisions, rendu du sol, brouillard, A*. */
'use strict';
const TS = 32, MW = 80, MH = 56;
const SOLID = new Set('#TROLX=BPENd'.split(''));
const grid = [], MARK = {};
(function () {
  for (let y = 0; y < MH; y++) {
    const row = [];
    for (let x = 0; x < MW; x++) {
      let c = MAP[y][x];
      if (c === 'S' || (c >= '1' && c <= '9') || c === 'l' || c === 'b') { MARK[c] = { x, y }; c = c === 'S' ? '_' : (c === '3' ? 'g' : (c === '9' ? 'f' : '.')); }
      row.push(c);
    }
    grid.push(row);
  }
})();
const ENCLOS = { x0: 35, y0: 48, x1: 44, y1: 52 };
const CAVE = { x0: 3, y0: 14, x1: 19, y1: 27 };
const tile = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? '#' : grid[y][x];
const isSolid = (x, y) => SOLID.has(tile(x, y));
const walk = (x, y) => !isSolid(x, y);
const inEnclos = (x, y) => x >= ENCLOS.x0 && x <= ENCLOS.x1 && y >= ENCLOS.y0 && y <= ENCLOS.y1;
const inCave = (x, y) => x >= CAVE.x0 && x <= CAVE.x1 && y >= CAVE.y0 && y <= CAVE.y1;
const tileAtPx = (px, py) => tile(Math.floor(px / TS), Math.floor(py / TS));
/* boîte 20x20 centrée en (cx,cy) en pixels */
function boxFree(cx, cy, h = 10) {
  const x0 = Math.floor((cx - h) / TS), x1 = Math.floor((cx + h - 0.01) / TS), y0 = Math.floor((cy - h) / TS), y1 = Math.floor((cy + h - 0.01) / TS);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (isSolid(x, y)) return false;
  return true;
}
/* déplacement par axe ; renvoie {hx,hy} si bloqué */
function moveBox(e, dx, dy) {
  let hx = false, hy = false;
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8) || 1, sx = dx / steps, sy = dy / steps;
  for (let i = 0; i < steps; i++) {
    if (sx && boxFree(e.x + sx, e.y)) e.x += sx; else if (sx) hx = true;
    if (sy && boxFree(e.x, e.y + sy)) e.y += sy; else if (sy) hy = true;
  }
  return { hx, hy };
}
/* A* 8 voisins sans coupe de coin (tuiles) -> liste de centres en px */
function astar(sx, sy, tx, ty) {
  const key = (x, y) => y * MW + x, open = [[0, sx, sy]], g = new Map([[key(sx, sy), 0]]), from = new Map();
  const h = (x, y) => Math.hypot(x - tx, y - ty);
  let guard = 0;
  while (open.length && guard++ < 6000) {
    open.sort((a, b) => a[0] - b[0]); const [, x, y] = open.shift();
    if (x === tx && y === ty) { const p = []; let k = key(x, y); while (k !== undefined) { p.unshift({ x: (k % MW + 0.5) * TS, y: (Math.floor(k / MW) + 0.5) * TS }); k = from.get(k); } return p; }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy;
      if (!walk(nx, ny) || (dx && dy && (!walk(x + dx, y) || !walk(x, y + dy)))) continue;
      const ng = g.get(key(x, y)) + (dx && dy ? 1.41 : 1);
      if (ng < (g.get(key(nx, ny)) ?? 1e9)) { g.set(key(nx, ny), ng); from.set(key(nx, ny), key(x, y)); open.push([ng + h(nx, ny), nx, ny]); }
    }
  }
  return [{ x: (tx + 0.5) * TS, y: (ty + 0.5) * TS }];
}

/* ---------- Sol pré-rendu ---------- */
const GROUND = mk(MW * TS, MH * TS);
(function () {
  const g = GROUND.getContext('2d'), R = mulberry(2024);
  const nb = (x, y, c) => tile(x, y) === c;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const c = tile(x, y), px = x * TS, py = y * TS;
    let base = '#f5f7fb', noise = '#e3e9f4', n = 7;
    if (c === ',') { base = '#d9e4f3'; noise = '#c9d8ec'; }
    else if (c === '~' || c === 'O') { base = '#bfe3f0'; noise = '#a6d3e4'; }
    else if (c === '_' || c === 'G') { base = '#d9c8ae'; noise = '#c4b293'; }
    else if (c === 'f') { base = '#e4ecf7'; noise = '#d4deee'; }
    else if (c === 'g') { base = '#4a4458'; noise = '#3d384b'; n = 10; }
    else if (c === 'X') { base = '#2c2838'; noise = '#241f2e'; }
    else if (c === '#') { base = '#dfe7f3'; noise = '#c9d6ea'; }
    g.fillStyle = base; g.fillRect(px, py, TS, TS);
    g.fillStyle = noise; for (let i = 0; i < n; i++) g.fillRect(px + (R() * 30 | 0), py + (R() * 30 | 0), 2, 2);
    if (c === ',') { for (let i = 0; i < 3; i++) { ell(g, px + R() * 28 + 2, py + R() * 28 + 4, 6, 3, '#eef4fc'); ell(g, px + R() * 28 + 2, py + R() * 28 + 7, 5, 1.5, '#c3d3e8'); } }
    if (c === '~' || c === 'O') { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; for (let i = 0; i < 2; i++) { const a = R() * 20; g.beginPath(); g.moveTo(px + a, py + a + 12); g.lineTo(px + a + 9, py + a + 3); g.stroke(); } }
    if (c === 'O') { ell(g, px + 16, py + 16, 15, 12, '#8fc4da'); ell(g, px + 16, py + 17, 12, 9, '#143f5c'); ell(g, px + 13, py + 14, 6, 3, '#1f6a93'); }
    if (c === 'g' && R() < 0.18) ell(g, px + R() * 28 + 2, py + R() * 28 + 2, 3, 2, '#5d566e');
    if (c === 'X') { g.fillStyle = '#3a3548'; g.fillRect(px, py, TS, 3); g.fillStyle = '#1f1b29'; g.fillRect(px, py + 15, TS, 1); g.fillRect(px + ((y & 1) ? 8 : 20), py, 1, 15); g.fillRect(px + ((y & 1) ? 22 : 10), py + 16, 1, 16); }
    if (c === '_' || c === 'G') { g.fillStyle = 'rgba(138,90,59,.12)'; g.fillRect(px, py + 10, TS, 2); g.fillRect(px, py + 22, TS, 2); }
    if (c === 'L') {
      g.fillStyle = '#8a9bb0'; g.fillRect(px, py, TS, TS); g.fillStyle = '#6f8197'; for (let i = 0; i < 3; i++) g.fillRect(px + 4 + i * 10 + (R() * 3 | 0), py, 2, TS);
      g.fillStyle = '#a9b8cf'; g.fillRect(px, py, 5, TS); g.fillStyle = '#5d6e83'; g.fillRect(px, py + TS - 4, TS, 4);
      if (!nb(x, y - 1, 'L')) { g.fillStyle = '#f5f7fb'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + TS, py); g.lineTo(px + TS, py + 13); for (let i = 4; i >= 0; i--) g.lineTo(px + i * 8, py + 13 + ((i & 1) ? 5 : 1)); g.fill(); }
    }
    if (c === 'B') {
      let up = 0; while (nb(x, y - up - 1, 'B')) up++; let left = 0; while (nb(x - left - 1, y, 'B')) left++;
      if (up < 2) {
        g.fillStyle = '#d7263d'; g.fillRect(px, py, TS, TS); g.fillStyle = '#a81c30'; for (let i = 0; i < 4; i++) g.fillRect(px, py + 7 + i * 8, TS, 1);
        g.fillStyle = '#f5f7fb'; if (up === 0) { g.beginPath(); g.roundRect(px - (left === 0 ? 2 : 0), py, TS + 2, 11, 5); g.fill(); } else g.fillRect(px, py, TS, 3);
        g.fillStyle = '#8a1424'; g.fillRect(px, py + TS - 3, TS, 3);
      } else {
        g.fillStyle = '#8a5a3b'; g.fillRect(px, py, TS, TS); g.fillStyle = '#6e4529'; for (let i = 0; i < 4; i++) g.fillRect(px, py + i * 8, TS, 1);
        g.fillStyle = '#5a3a22'; g.fillRect(px, py, TS, 2);
        if (left % 4 === 1 || left === 1) { rr(g, px + 6, py + 4, 20, 28, 3, '#4a2e1a'); ell(g, px + 22, py + 18, 1.5, 1.5, '#f4c95d'); }
        else { g.fillStyle = '#f4c95d'; g.fillRect(px + 8, py + 8, 16, 12); g.fillStyle = '#5a3a22'; g.fillRect(px + 15, py + 8, 2, 12); g.fillRect(px + 8, py + 13, 16, 2); }
      }
    }
  }
  /* chemins damés qui partent du village vers chaque zone : on les suit à l'instinct (aucune pancarte) */
  const ROADS = [[[39, 45], [44, 14]], [[38, 45], [11, 28]], [[44, 44], [62, 42]], [[45, 43], [66, 18]], [[36, 44], [29, 36]], [[36, 46], [15, 47]]];
  ROADS.forEach(([a, b], ri) => {
    const pts = astar(a[0], a[1], b[0], b[1]); if (pts.length < 3) return;
    const RR = mulberry(77 + ri), trace = () => { g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2); g.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y); };
    g.save(); g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = 'rgba(176,146,104,.26)'; g.lineWidth = 28; trace(); g.stroke();
    g.strokeStyle = 'rgba(150,118,80,.2)'; g.lineWidth = 17; trace(); g.stroke();
    g.restore();
    for (let i = Math.floor(pts.length * 0.45); i < pts.length - 1; i += 2) {      /* sabots : de plus en plus nets vers la bête */
      const p = pts[i], q = pts[i + 1], an = Math.atan2(q.y - p.y, q.x - p.x), s2 = (i & 2) ? 1 : -1, k = (i - pts.length * 0.45) / (pts.length * 0.55);
      g.save(); g.translate(p.x - Math.sin(an) * 4 * s2, p.y + Math.cos(an) * 4 * s2); g.rotate(an); g.fillStyle = 'rgba(86,110,148,' + (0.25 + 0.4 * k) + ')';
      g.beginPath(); g.ellipse(0, -1.8, 2.8, 1.5, 0, 0, 7); g.ellipse(0, 1.8, 2.8, 1.5, 0, 0, 7); g.fill(); g.restore();
    }
  });
  /* traces de grosses bottes noires dans un couloir étroit de la forêt du nord-est */
  { const bp = [[63, 8], [64, 8], [65, 8], [66, 8], [67, 8], [67, 7], [67, 6], [68, 6], [69, 6]];
    bp.forEach(([x, y], i) => { const hz = i < 5, o = (i & 1) ? 5 : -5; g.fillStyle = 'rgba(40,34,50,.5)'; g.beginPath(); g.ellipse(x * TS + 16 + (hz ? 0 : o), y * TS + 16 + (hz ? o : 0), hz ? 6 : 3.5, hz ? 3.5 : 6, 0, 0, 7); g.fill(); }); }
  /* lueur des fenêtres et ombres des cabanes */
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (tile(x, y) === 'B' && tile(x, y + 1) !== 'B') {
    const gr = g.createRadialGradient(x * TS + 16, y * TS + 44, 2, x * TS + 16, y * TS + 44, 28); gr.addColorStop(0, 'rgba(244,201,93,.28)'); gr.addColorStop(1, 'rgba(244,201,93,0)'); g.fillStyle = gr; g.fillRect(x * TS - 12, y * TS + 16, 56, 56);
  }
  /* clôtures */
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (tile(x, y) === '=') {
    const px = x * TS, py = y * TS, hz = nb(x - 1, y, '=') || nb(x + 1, y, '=') || nb(x - 1, y, 'G') || nb(x + 1, y, 'G'), vt = nb(x, y - 1, '=') || nb(x, y + 1, '=');
    g.fillStyle = 'rgba(13,27,46,.18)'; g.fillRect(px, py + 22, TS, 6);
    if (hz || !vt) { g.fillStyle = '#8a5a3b'; g.fillRect(px, py + 10, TS, 4); g.fillRect(px, py + 18, TS, 4); g.fillStyle = '#f5f7fb'; g.fillRect(px, py + 9, TS, 2); }
    if (vt) { g.fillStyle = '#8a5a3b'; g.fillRect(px + 12, py, 4, TS); g.fillRect(px + 20, py, 4, TS); g.fillStyle = '#f5f7fb'; g.fillRect(px + 11, py, 6, 3); }
    g.fillStyle = '#6e4529'; g.fillRect(px + 14, py + 6, 5, 20); g.fillStyle = '#f5f7fb'; g.fillRect(px + 13, py + 5, 7, 3);
    if (nb(x - 1, y, 'G') || nb(x + 1, y, 'G')) { g.fillStyle = '#d7263d'; g.fillRect(px + 12, py - 8, 8, 34); g.fillStyle = '#f4c95d'; ell(g, px + 16, py - 10, 5, 5, '#f4c95d'); }
  }
  /* poteaux de boucle de l'enclos : dalle de portail */
})();

/* ---------- Masques de brouillard (80x56 flous) ---------- */
function makeMask(test) {
  const c = mk(MW, MH), g = c.getContext('2d'); g.fillStyle = '#fff';
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (test(x, y)) g.fillRect(x, y, 1, 1);
  const o = mk(MW, MH), og = o.getContext('2d'); og.filter = 'blur(1.3px)'; og.drawImage(c, 0, 0); og.filter = 'none';
  return o;
}
const FOGMASK = makeMask((x, y) => tile(x, y) === 'f' || (x >= 18 && x <= 62 && y >= 2 && y <= 11 && (tile(x, y) === '.' || tile(x, y) === ',')));
const CAVEMASK = makeMask((x, y) => tile(x, y) === 'g' || tile(x, y) === 'X' || (x >= 2 && x <= 20 && y >= 13 && y <= 28 && tile(x, y) !== '.' && tile(x, y) !== ','));
const fogTmp = mk(16, 16);
function drawDarkness(ctx, mask, color, cam, vw, vh, S, px, py, radius, warm) {
  if (fogTmp.width !== Math.ceil(vw * S) || fogTmp.height !== Math.ceil(vh * S)) { fogTmp.width = Math.ceil(vw * S); fogTmp.height = Math.ceil(vh * S); }
  const g = fogTmp.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, fogTmp.width, fogTmp.height);
  g.imageSmoothingEnabled = true; g.drawImage(mask, -cam.x * S, -cam.y * S, MW * TS * S, MH * TS * S);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, fogTmp.width, fogTmp.height);
  g.globalCompositeOperation = 'destination-out';
  const cx = (px - cam.x) * S, cy = (py - cam.y) * S, r = radius * TS * S, gr = g.createRadialGradient(cx, cy, r * 0.35, cx, cy, r);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, fogTmp.width, fogTmp.height);
  g.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fogTmp, 0, 0); ctx.restore();
}
