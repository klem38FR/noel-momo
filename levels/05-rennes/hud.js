/* HUD, dialogues, carte plein écran. */
'use strict';
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function pill(g, x, y, w, h) { rrS(g, x, y, w, h, 10 * V.hs); g.fillStyle = 'rgba(13,27,46,.82)'; g.fill(); g.strokeStyle = 'rgba(244,201,93,.7)'; g.lineWidth = 1.5; g.stroke(); }
function drawHud(g) {
  const hs = V.hs, W = innerWidth, H = innerHeight, F = n => Math.round(n * hs);
  g.textBaseline = 'middle'; g.textAlign = 'right';
  const rx = W - 56, h1 = F(30);
  g.font = '800 ' + F(16) + 'px Nunito, sans-serif';
  const t1 = 'Rennes : ' + G.delivered + '/9', w1 = g.measureText(t1).width + F(20);
  pill(g, rx - w1, 8, w1, h1); g.fillStyle = '#f5f7fb'; g.fillText(t1, rx - F(10), 8 + h1 / 2);
  let y = 8 + h1 + 5; const tf = totalFollow();
  if (tf) { const t2 = '+' + tf + ' en file'; const w2 = g.measureText(t2).width + F(20); pill(g, rx - w2, y, w2, F(26)); g.fillStyle = '#f4c95d'; g.fillText(t2, rx - F(10), y + F(13)); y += F(31); }
  const t3 = fmt(G.clock), w3 = g.measureText(t3).width + F(20); pill(g, rx - w3, y, w3, F(26)); g.fillStyle = '#a9b8cf'; g.fillText(t3, rx - F(10), y + F(13));
  // boussole
  const cr = 28 * hs * 0.9, cx = 12 + cr, cy = 12 + cr;
  if (G.compass.on) {
    g.beginPath(); g.arc(cx, cy, cr, 0, 7); g.fillStyle = 'rgba(13,27,46,.82)'; g.fill(); g.strokeStyle = '#f4c95d'; g.lineWidth = 2; g.stroke();
    g.save(); g.translate(cx, cy); g.rotate(G.compass.a); g.fillStyle = '#d7263d'; g.beginPath(); g.moveTo(cr * 0.75, 0); g.lineTo(-cr * 0.35, -cr * 0.25); g.lineTo(-cr * 0.35, cr * 0.25); g.fill(); g.restore();
    g.beginPath(); g.arc(cx, cy, 3, 0, 7); g.fillStyle = '#f5f7fb'; g.fill();
  }
  let iy = cy + cr + 8;
  if (G.p.stam < 0.999) { g.fillStyle = 'rgba(13,27,46,.8)'; g.fillRect(12, iy, cr * 2, 7); g.fillStyle = G.p.locked ? '#d7263d' : '#2fb36f'; g.fillRect(13, iy + 1, (cr * 2 - 2) * G.p.stam, 5); }
  // inventaire
  const touch = document.body.classList.contains('touch'), ix = 12, isz = F(34), by = touch ? iy + 14 : H - isz - 12;
  G.items.forEach((it, i) => {
    const x = ix + i * (isz + 6); rrS(g, x, by, isz, isz, 8); g.fillStyle = 'rgba(13,27,46,.85)'; g.fill(); g.strokeStyle = '#f4c95d'; g.lineWidth = 1.5; g.stroke();
    const cx2 = x + isz / 2, cy2 = by + isz / 2; g.save(); g.translate(cx2, cy2); g.scale(hs, hs);
    if (it === 'lanterne') { g.fillStyle = '#5a3a22'; g.fillRect(-5, -9, 10, 4); g.fillRect(-5, 5, 10, 3); g.fillStyle = '#f4c95d'; g.fillRect(-4, -5, 8, 10); }
    else if (it === 'cloche') { g.fillStyle = '#f4c95d'; g.beginPath(); g.moveTo(-8, 7); g.quadraticCurveTo(-8, -9, 0, -9); g.quadraticCurveTo(8, -9, 8, 7); g.fill(); g.fillStyle = '#a8782a'; g.beginPath(); g.arc(0, 8, 2.5, 0, 7); g.fill(); }
    else { g.fillStyle = '#f28c28'; g.beginPath(); g.moveTo(-9, -4); g.lineTo(9, 0); g.lineTo(-9, 5); g.fill(); g.fillStyle = '#1f7a4d'; g.fillRect(-12, -3, 4, 6); }
    g.restore();
  });
  // bandeau
  if (G.banner) { g.textAlign = 'center'; g.font = '800 ' + F(20) + 'px Nunito, sans-serif'; const w = Math.min(W - 40, g.measureText(G.banner.text).width + 40); g.globalAlpha = Math.min(1, G.banner.t); pill(g, W / 2 - w / 2, H * 0.14, w, F(40)); g.fillStyle = '#f4c95d'; g.fillText(G.banner.text, W / 2, H * 0.14 + F(20), w - 20); g.globalAlpha = 1; }
  if (G.dlg) drawDialog(g);
}
function drawDialog(g) {
  const hs = V.hs, W = innerWidth, H = innerHeight, d = G.dlg, line = d.lines[d.i], fs = Math.round(Math.max(16, 18 * hs));
  g.font = '600 ' + fs + 'px Nunito, sans-serif'; const bw = Math.min(680, W - 24), bx = (W - bw) / 2; const text = line.slice(0, d.n | 0), lines = wrapText(g, line, bw - 36), bh = lines.length * (fs + 5) + 44, by = H - bh - (document.body.classList.contains('touch') ? 150 : 16);
  rrS(g, bx, by, bw, bh, 12); g.fillStyle = '#8a5a3b'; g.fill(); rrS(g, bx + 4, by + 4, bw - 8, bh - 8, 9); g.fillStyle = '#f5f7fb'; g.fill();
  g.fillStyle = '#8a5a3b'; rrS(g, bx + 14, by - 12, g.measureText(d.sp).width + 24, 24, 8); g.fill(); g.fillStyle = '#f5f7fb'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '800 ' + (fs - 3) + 'px Nunito, sans-serif'; g.fillText(d.sp, bx + 26, by);
  g.font = '600 ' + fs + 'px Nunito, sans-serif'; g.fillStyle = '#0d1b2e'; const tl = wrapText(g, text, bw - 36); tl.forEach((l, i) => g.fillText(l, bx + 18, by + 28 + i * (fs + 5)));
  if ((d.n | 0) >= line.length) { g.textAlign = 'right'; g.fillStyle = '#d7263d'; g.font = '800 ' + (fs - 3) + 'px Nunito, sans-serif'; g.fillText(G.input === 'pad' ? '[A] \u25BC' : G.input === 'touch' ? 'Toucher \u25BC' : '[E] \u25BC', bx + bw - 14, by + bh - 14); }
}
function drawMap(g) {
  if (G.mapDirty) refreshMap();
  const W = innerWidth, H = innerHeight, z = Math.max(1, Math.min(4, Math.min(W * 0.86 / 240, (H - 90) / 168))) * 3, tw = MW * z, th = MH * z, ox = (W - tw) / 2, oy = (H - th) / 2 + 8;
  g.fillStyle = 'rgba(5,12,24,.88)'; g.fillRect(0, 0, W, H);
  rrS(g, ox - 8, oy - 8, tw + 16, th + 16, 10); g.fillStyle = '#8a5a3b'; g.fill(); g.imageSmoothingEnabled = false; g.drawImage(MAPCV, ox, oy, tw, th);
  g.strokeStyle = 'rgba(245,247,251,.25)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 8; i++) { g.moveTo(ox + i * 10 * z, oy); g.lineTo(ox + i * 10 * z, oy + th); } for (let j = 1; j < 7; j++) { g.moveTo(ox, oy + j * 8 * z); g.lineTo(ox + tw, oy + j * 8 * z); } g.stroke();
  const ex = ox + 40 * z, ey = oy + 50 * z; g.fillStyle = '#f4c95d'; g.beginPath(); g.moveTo(ex - 8, ey + 4); g.lineTo(ex, ey - 6); g.lineTo(ex + 8, ey + 4); g.fill(); g.fillRect(ex - 6, ey + 4, 12, 7);
  for (let i = 1; i <= 9; i++) if (G.rennes[i].state === 'HOME') { const s = slotOf(i); g.fillStyle = '#8a5a3b'; g.beginPath(); g.arc(ox + (s.x + 0.5) * z, oy + (s.y + 0.5) * z, 3.5, 0, 7); g.fill(); g.strokeStyle = '#f5f7fb'; g.lineWidth = 1; g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + Math.round(8 * z) + 'px Nunito, sans-serif'; g.fillStyle = '#f4c95d';
  for (const h of G.hints) { const [i, j] = h.split(',').map(Number); g.fillText('?', ox + (i * 10 + 5) * z, oy + (j * 8 + 4) * z); }
  if ((G.time * 2 | 0) % 2 === 0) { g.fillStyle = '#d7263d'; g.beginPath(); g.arc(ox + G.p.x / TS * z, oy + G.p.y / TS * z, 4, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
  g.fillStyle = '#f5f7fb'; g.font = '800 18px Nunito, sans-serif'; g.fillText('Carte de la forêt  (' + (G.input === 'pad' ? 'Y ou B' : G.input === 'touch' ? 'bouton Carte' : 'Tab ou C') + ' pour fermer)  -  ' + Math.round(pctExplored()) + ' % exploré', W / 2, oy - 22);
  g.font = '600 14px Nunito, sans-serif'; g.fillStyle = '#a9b8cf'; g.fillText('Objets : ' + (G.items.length ? G.items.map(i => ({ lanterne: 'lanterne', cloche: 'cloche à grelots', carotte: 'carotte' }[i])).join(', ') : 'aucun') + '   |   ? = indice lu   |   point rouge = toi', W / 2, oy + th + 26);
}
