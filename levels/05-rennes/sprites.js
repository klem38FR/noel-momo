/* Sprites dessinés en Canvas (aucune image externe). */
'use strict';
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function ell(g, x, y, rx, ry, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
function rr(g, x, y, w, h, r, col) { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function shadow(g, x, y, rx) { ell(g, x, y, rx, rx * 0.4, 'rgba(13,27,46,.25)'); }

/* Sapins : 3 variantes, pied au centre-bas. */
const TREES = [];
(function () {
  for (let v = 0; v < 3; v++) {
    const c = mk(48, 66), g = c.getContext('2d'), r = mulberry(7 + v * 13);
    shadow(g, 24, 62, 15);
    g.fillStyle = '#5a3a22'; g.fillRect(21, 54, 6, 8);
    const tiers = [[54, 22, 16], [40, 19, 15], [27, 15, 14], [15, 10, 12]];
    tiers.forEach((t, i) => {
      const [yb, hw, h] = t, w = hw + (v === 1 ? 2 : 0);
      g.fillStyle = '#155a38'; g.beginPath(); g.moveTo(24, yb - h); g.lineTo(24 + w, yb); g.lineTo(24 - w, yb); g.fill();
      g.fillStyle = '#1f7a4d'; g.beginPath(); g.moveTo(24, yb - h); g.lineTo(24 - w, yb); g.lineTo(24 - w * 0.1, yb); g.fill();
      g.fillStyle = '#f5f7fb'; g.beginPath(); g.moveTo(24, yb - h); g.lineTo(24 + w * 0.55, yb - h * 0.45); g.lineTo(24 + w * 0.2, yb - h * 0.55); g.lineTo(24 - w * 0.2, yb - h * 0.4); g.lineTo(24 - w * 0.55, yb - h * 0.45); g.fill();
    });
    c.snow = r; TREES.push(c);
  }
})();
function drawTree(g, tx, ty, v, big) { // tx,ty en tuiles ; pied au bas de la tuile
  const s = big ? 1.05 : 0.9, w = 48 * s, h = 66 * s;
  g.drawImage(TREES[v % 3], tx * 32 + 16 - w / 2, ty * 32 + 30 - h + 4, w, h);
}
function drawTreeBall(g, tx, ty, v, t) {
  drawTree(g, tx, ty, v, true);
}
function drawRock(g, tx, ty, pillar) {
  const x = tx * 32 + 16, y = ty * 32 + 30;
  shadow(g, x, y, 15);
  if (pillar) {
    rr(g, x - 11, y - 38, 22, 40, 6, '#4a4458'); rr(g, x - 11, y - 38, 8, 40, 6, '#5d566e'); rr(g, x - 13, y - 42, 26, 8, 4, '#6b6480');
    return;
  }
  ell(g, x, y - 8, 14, 10, '#8a9bb0'); ell(g, x - 3, y - 11, 9, 6, '#a9b8cf'); ell(g, x + 2, y - 15, 9, 4, '#f5f7fb');
}
function drawSnowman(g, tx, ty, nose) {
  const x = tx * 32 + 16, y = ty * 32 + 30; shadow(g, x, y, 14);
  ell(g, x, y - 7, 12, 9, '#e3e9f4'); ell(g, x, y - 6, 11, 8, '#f5f7fb');
  ell(g, x, y - 19, 9, 8, '#f5f7fb'); ell(g, x, y - 29, 7, 6.5, '#f5f7fb');
  g.fillStyle = '#111'; g.fillRect(x - 6, y - 37, 12, 3); g.fillRect(x - 4, y - 43, 8, 7);
  g.fillStyle = '#d7263d'; g.fillRect(x - 4, y - 38, 8, 2);
  g.fillStyle = '#111'; g.fillRect(x - 3, y - 31, 2, 2); g.fillRect(x + 1, y - 31, 2, 2);
  if (nose) { g.fillStyle = '#f28c28'; g.beginPath(); g.moveTo(x, y - 29); g.lineTo(x + 8, y - 27); g.lineTo(x, y - 26); g.fill(); }
  else { g.fillStyle = '#5a3a22'; g.fillRect(x - 5, y - 27, 10, 2); }
  g.fillStyle = '#111'; g.fillRect(x - 3, y - 15, 2, 2); g.fillRect(x - 3, y - 10, 2, 2);
  g.strokeStyle = '#5a3a22'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 9, y - 20); g.lineTo(x - 20, y - 26); g.moveTo(x + 9, y - 20); g.lineTo(x + 20, y - 26); g.stroke();
}
function drawSign(g, tx, ty) {
  const x = tx * 32 + 16, y = ty * 32 + 30; shadow(g, x, y, 9);
  g.fillStyle = '#5a3a22'; g.fillRect(x - 2, y - 22, 4, 24);
  rr(g, x - 13, y - 30, 26, 14, 2, '#8a5a3b'); g.fillStyle = '#f5f7fb'; g.fillRect(x - 13, y - 31, 26, 3);
  g.fillStyle = '#f4c95d'; g.beginPath(); g.moveTo(x - 8, y - 23); g.lineTo(x + 6, y - 23); g.lineTo(x + 6, y - 26); g.lineTo(x + 11, y - 22); g.lineTo(x + 6, y - 18); g.lineTo(x + 6, y - 21); g.lineTo(x - 8, y - 21); g.fill();
}
function drawElf(g, tx, ty, t, hue) {
  const x = tx * 32 + 16, y = ty * 32 + 30, b = Math.sin(t * 3 + tx) * 1; shadow(g, x, y, 9);
  g.fillStyle = '#111'; g.fillRect(x - 5, y - 4, 4, 4); g.fillRect(x + 1, y - 4, 4, 4);
  rr(g, x - 7, y - 17 + b, 14, 14, 4, hue || '#1f7a4d'); g.fillStyle = '#f4c95d'; g.fillRect(x - 7, y - 9 + b, 14, 2);
  ell(g, x - 8, y - 20 + b, 3, 2, '#f1c9a5'); ell(g, x + 8, y - 20 + b, 3, 2, '#f1c9a5');
  ell(g, x, y - 20 + b, 6, 6, '#f1c9a5');
  g.fillStyle = '#d7263d'; g.beginPath(); g.moveTo(x - 7, y - 23 + b); g.lineTo(x + 7, y - 23 + b); g.lineTo(x + 9, y - 34 + b); g.lineTo(x + 2, y - 32 + b); g.fill();
  ell(g, x + 9, y - 34 + b, 2.5, 2.5, '#f5f7fb'); g.fillStyle = '#111'; g.fillRect(x - 3, y - 21 + b, 2, 2); g.fillRect(x + 2, y - 21 + b, 2, 2);
}
/* Père Noël vu de dessus (3/4). x,y = pieds. dir: 0 bas, 1 haut, 2 gauche, 3 droite */
function drawSanta(g, x, y, dir, step) {
  const o = step ? 1 : -1; shadow(g, x, y, 11);
  g.fillStyle = '#111'; g.fillRect(x - 6, y - 4 + (step ? 1 : 0), 5, 4); g.fillRect(x + 1, y - 4 + (step ? 0 : 1), 5, 4);
  rr(g, x - 9, y - 19, 18, 16, 6, '#d7263d');
  g.fillStyle = '#f5f7fb'; g.fillRect(x - 9, y - 6, 18, 2);
  g.fillStyle = '#111'; g.fillRect(x - 9, y - 12, 18, 3); g.fillStyle = '#f4c95d'; if (dir !== 1) g.fillRect(x - 2.5, y - 12.5, 5, 4);
  ell(g, x, y - 22, 7.5, 7, dir === 1 ? '#f5f7fb' : '#f1c9a5');
  if (dir === 0) { ell(g, x, y - 18, 7, 6, '#f5f7fb'); g.fillStyle = '#111'; g.fillRect(x - 3.5, y - 24, 2, 2); g.fillRect(x + 1.5, y - 24, 2, 2); ell(g, x, y - 21, 1.6, 1.4, '#e58a8a'); }
  else if (dir === 2 || dir === 3) { const s = dir === 2 ? -1 : 1; ell(g, x + s * 2, y - 18, 6, 5.5, '#f5f7fb'); g.fillStyle = '#111'; g.fillRect(x + s * 4 - 1, y - 24, 2, 2); }
  g.fillStyle = '#d7263d'; g.beginPath(); g.moveTo(x - 8, y - 25); g.quadraticCurveTo(x, y - 36, x + 8, y - 25); g.lineTo(x + (dir === 2 ? -12 : dir === 3 ? 12 : 10), y - 30 + o * 0); g.fill();
  g.fillStyle = '#f5f7fb'; g.fillRect(x - 8, y - 27, 16, 3);
  ell(g, x + (dir === 2 ? -11 : 10), y - 31, 3.5, 3.5, '#f5f7fb');
  if (dir !== 1) { rr(g, x - 12, y - 17 + (step ? 1 : 0), 4, 8, 2, '#d7263d'); rr(g, x + 8, y - 17 + (step ? 0 : 1), 4, 8, 2, '#d7263d'); }
}
const FACE = [[0, 1], [0, -1], [-1, 0], [1, 0]];
/* Renne : id 1..9, x,y = pieds, mode: marche (step), t: temps, extra {pant, run} */
function drawReindeer(g, x, y, dir, step, id, t, ex) {
  ex = ex || {}; const f = FACE[dir], sideways = dir > 1; shadow(g, x, y, 13);
  const bob = ex.sit ? 4 : (step ? 1 : 0), by = y - 12 + (ex.sit ? 3 : 0);
  if (id === 1 && ex.run) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x - f[0] * 14 - f[1] * (i - 1) * 6, by - f[1] * 10 + f[0] * (i - 1) * 6); g.lineTo(x - f[0] * 26 - f[1] * (i - 1) * 6, by - f[1] * 20 + f[0] * (i - 1) * 6); g.stroke(); } }
  const legs = (px, py) => { g.fillStyle = '#5a3a22'; [[-8, -3], [6, -3], [-8, 3], [6, 3]].forEach((l, i) => { const w = sideways ? 3 : 3, lx = sideways ? l[0] : l[0] * 0.7; g.fillRect(x + lx, y - 8 + (sideways ? 0 : l[1] * 0.3) + (((i + (step ? 1 : 0)) & 1) ? 0 : -1), w, ex.sit ? 3 : 8); }); };
  if (dir === 1) headDraw(); legs();
  ell(g, x, by, sideways ? 13 : 9, sideways ? 7.5 : 10, '#8a5a3b'); ell(g, x, by - 2, sideways ? 11 : 7, sideways ? 4 : 6, '#a06c48');
  if (!ex.sit || true) { ell(g, x - f[0] * 12, by - f[1] * 8 + (sideways ? -2 : 0), 3, 3, '#f5f7fb'); }
  marks();
  if (dir !== 1) headDraw();
  function headDraw() {
    const hx = x + f[0] * (sideways ? 13 : 0), hy = (sideways ? by - 6 : by + f[1] * 10 - 6) - bob * 0.5;
    if (dir !== 0) antlers(hx, hy);
    ell(g, hx, hy, 6, 5.5, '#8a5a3b'); ell(g, hx + f[0] * 3, hy + (sideways ? 2 : f[1] * 3), 3.8, 3, '#c9a07a');
    if (id === 9) { ell(g, hx + f[0] * 5, hy + (sideways ? 2.5 : f[1] * 4.5), 3.2, 3.2, '#d7263d'); }
    else ell(g, hx + f[0] * 5, hy + (sideways ? 2.5 : f[1] * 4.5), 1.6, 1.4, '#222');
    g.fillStyle = '#111'; if (dir === 0) { g.fillRect(hx - 3.5, hy - 2, 2, 2); g.fillRect(hx + 1.5, hy - 2, 2, 2); } else if (sideways) g.fillRect(hx + f[0] * 1.5 - 1, hy - 1.5, 2, 2);
    if (id === 3) { g.strokeStyle = '#d7263d'; g.lineWidth = 2; g.beginPath(); if (dir === 0) { g.moveTo(hx - 5, hy - 5); g.lineTo(hx - 1, hy - 3); g.moveTo(hx + 5, hy - 5); g.lineTo(hx + 1, hy - 3); } else if (sideways) { g.moveTo(hx + f[0] * 5, hy - 4); g.lineTo(hx - f[0] * 1, hy - 2); } g.stroke(); }
    if (dir === 0) antlers(hx, hy);
  }
  function antlers(hx, hy) {
    g.strokeStyle = '#5a3a22'; g.lineWidth = 2; g.beginPath();
    for (const s of [-1, 1]) { const ox = sideways ? (s === 1 ? -f[0] * 2 : f[0] * 0) : s * 4; g.moveTo(hx + ox, hy - 4); g.lineTo(hx + ox + s * 3, hy - 12); g.moveTo(hx + ox + s * 1.5, hy - 8); g.lineTo(hx + ox + s * 6, hy - 10); }
    g.stroke();
  }
  function marks() {
    const sx = sideways ? 0 : 0;
    if (id === 2) { g.fillStyle = '#f4c95d'; const nx = x + f[0] * (sideways ? 9 : 0), ny = by + f[1] * (sideways ? 0 : 7); g.fillRect(nx - 4, ny - 2, 3, 4); g.fillRect(nx + 1, ny - 2, 3, 4); g.fillRect(nx - 1, ny - 1, 2, 2); }
    if (id === 4) { g.strokeStyle = '#f4c95d'; g.lineWidth = 2; g.beginPath(); g.arc(x + f[0] * (sideways ? 9 : 0), by + f[1] * (sideways ? 0 : 6) - 1, 4.5, 0, 7); g.stroke(); }
    if (id === 6) { g.fillStyle = '#f5f7fb'; ell(g, x - 9, by - 5, 4, 2.5, '#f5f7fb'); ell(g, x + 9, by - 5, 4, 2.5, '#f5f7fb'); g.fillStyle = '#ff6f91'; g.beginPath(); g.arc(x - 1.5, by - 1, 2, Math.PI, 0); g.arc(x + 1.5, by - 1, 2, Math.PI, 0); g.lineTo(x, by + 3); g.fill(); }
    if (id === 7) { g.fillStyle = '#ffe14a'; g.beginPath(); g.moveTo(x + 1, by - 6); g.lineTo(x - 3, by); g.lineTo(x, by); g.lineTo(x - 2, by + 5); g.lineTo(x + 4, by - 2); g.lineTo(x + 1, by - 2); g.fill(); }
    if (id === 8) { ell(g, x, by - 1, 6, 3.5, '#8896ab'); ell(g, x - 3, by - 3, 3.5, 3, '#a9b8cf'); ell(g, x + 3, by - 3, 3.5, 3, '#a9b8cf'); }
    if (id === 2 || id === 5) { /* rien de plus */ }
  }
  if (ex.pant) { g.fillStyle = 'rgba(245,247,251,.7)'; const k = (t * 3) % 1; ell(g, x + f[0] * 12 + f[0] * k * 6, y - 20 - k * 10, 3 + k * 3, 3 + k * 3, 'rgba(245,247,251,' + (0.7 - k * 0.6) + ')'); }
}
