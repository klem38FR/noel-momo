/* Entrées, boucle principale, pause, victoire, debug. */
'use strict';
const keys = new Set(), edge = { act: false, whistle: false, map: false, pause: false };
const tin = { x: 0, y: 0, sprint: false }, pad = { x: 0, y: 0, sprint: false, prev: [] };
const KDIR = { up: ['KeyW', 'KeyZ', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'KeyQ', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'] };
const anyKey = a => a.some(k => keys.has(k));
addEventListener('keydown', e => {
  if (e.repeat) { if (G.mode === 'play' || G.mode === 'map') if (/^(Tab|Space|Arrow)/.test(e.code)) e.preventDefault(); return; }
  G.input = 'kb'; keys.add(e.code);
  if (e.code === 'Escape' || e.code === 'KeyP') { if (G.mode === 'play' || G.mode === 'map' || G.mode === 'pause') { e.preventDefault(); edge.pause = true; } return; }
  if (G.mode === 'map') { if (e.code === 'Tab' || e.code === 'KeyC') { e.preventDefault(); edge.map = true; } return; }
  if (G.mode !== 'play') return;
  if (e.code === 'Tab' || /^(Space|Arrow)/.test(e.code)) e.preventDefault();
  if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') edge.act = true;
  else if (e.code === 'KeyF') edge.whistle = true; else if (e.code === 'Tab' || e.code === 'KeyC') edge.map = true;
});
addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') G.input = 'kb'; });
cv.addEventListener('click', e => { if (G.mode === 'play' && e.button === 0) edge.act = true; });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
/* tactile */
if (matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window) document.body.classList.add('touch');
addEventListener('touchstart', () => { document.body.classList.add('touch'); G.input = 'touch'; }, { passive: true });
if (NM.debug) document.body.classList.add('debug');
(function () {
  const joy = document.getElementById('joy'), knob = document.getElementById('knob'); let id = null;
  const mv = e => { const r = joy.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), l = Math.hypot(dx, dy), m = Math.min(1, l / 45); tin.x = l ? dx / l * m : 0; tin.y = l ? dy / l * m : 0; knob.style.transform = 'translate(' + tin.x * 40 + 'px,' + tin.y * 40 + 'px)'; };
  joy.addEventListener('pointerdown', e => { id = e.pointerId; joy.setPointerCapture(id); G.input = 'touch'; mv(e); e.preventDefault(); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
  const up = e => { if (e.pointerId === id) { id = null; tin.x = tin.y = 0; knob.style.transform = ''; } };
  joy.addEventListener('pointerup', up); joy.addEventListener('pointercancel', up);
  const btn = (el, down, upf) => { el.addEventListener('pointerdown', e => { G.input = 'touch'; el.setPointerCapture(e.pointerId); down(); e.preventDefault(); }); const u = () => upf && upf(); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); };
  btn(document.getElementById('tbA'), () => { if (G.mode === 'play') edge.act = true; });
  btn(document.getElementById('tbB'), () => tin.sprint = true, () => tin.sprint = false);
  btn(document.getElementById('tbF'), () => { if (G.mode === 'play') edge.whistle = true; });
  btn(document.getElementById('tbC'), () => { if (G.mode === 'play' || G.mode === 'map') edge.map = true; });
  document.getElementById('pauseBtn').addEventListener('click', () => { if (G.mode === 'play' || G.mode === 'map') edge.pause = true; });
})();
let ovPrev = false;
function pollPad() {
  const ovNow = !!document.querySelector('.nm-overlay'), blocked = ovPrev || ovNow; ovPrev = ovNow;   /* fenêtres NM : gérées par le socle (croix, A, B) */
  const gps = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null; for (const x of gps) if (x && x.connected !== false) { gp = x; break; }
  pad.x = pad.y = 0; pad.sprint = false; if (!gp) return;
  const b = i => gp.buttons[i] && gp.buttons[i].pressed, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  let x = Math.abs(ax) > 0.25 ? ax : 0, y = Math.abs(ay) > 0.25 ? ay : 0; if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) y = -1; if (b(13)) y = 1;
  pad.x = x; pad.y = y; pad.sprint = !blocked && (b(1) || b(6) || b(7));
  const press = i => b(i) && !pad.prev[i];
  if (x || y || gp.buttons.some(q => q.pressed)) { G.input = 'pad'; if (!pad.kick) { pad.kick = 1; NM.sfx.ctx(); window.NM_MUSIC && NM_MUSIC.start(); } }
  if (press(9)) edge.pause = true;
  if (!blocked) {
    if (G.mode === 'play') { if (press(0)) edge.act = true; if (press(2)) edge.whistle = true; if (press(3)) edge.map = true; }
    else if (G.mode === 'map') { if (press(3) || press(1) || press(0)) edge.map = true; }
  }
  pad.prev = gp.buttons.map(x => x.pressed);
}

/* ---------- mise à jour ---------- */
function stepPlayer(dt) {
  const p = G.p; let mx = (anyKey(KDIR.right) ? 1 : 0) - (anyKey(KDIR.left) ? 1 : 0) + pad.x + tin.x, my = (anyKey(KDIR.down) ? 1 : 0) - (anyKey(KDIR.up) ? 1 : 0) + pad.y + tin.y;
  if (G.dlg || G.mode !== 'play') mx = my = 0;
  const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
  const want = l > 0.05, tile0 = tileAtPx(p.x, p.y), ice = tile0 === '~', deep = tile0 === ',';
  const sprintKey = anyKey(['ShiftLeft', 'ShiftRight']) || pad.sprint || tin.sprint;
  if (p.locked && p.stam >= 0.3) p.locked = false;
  p.sprint = sprintKey && want && !p.locked && p.stam > 0; if (p.sprint) G.sprinted = true;
  if (p.sprint) { p.stam -= dt / 2.5; if (p.stam <= 0) { p.stam = 0; p.locked = true; p.sprint = false; } }
  else p.stam = Math.min(1, p.stam + dt / (want ? 3 : 1.5));
  const sp = (p.sprint ? 240 : 160) * (deep ? 0.55 : 1), tx = mx * sp, ty = my * sp;
  if (ice) { const k = 1 - Math.exp(-1.2 * dt); p.vx += (tx - p.vx) * k; p.vy += (ty - p.vy) * k; } else { p.vx = tx; p.vy = ty; }
  const m = moveBox(p, p.vx * dt, p.vy * dt); if (m.hx) p.vx = 0; if (m.hy) p.vy = 0;
  p.hit = Math.max(0, p.hit - dt);
  const spd = Math.hypot(p.vx, p.vy); p.moving = spd > 8;
  if (want) { if (Math.abs(mx) > Math.abs(my)) p.dir = mx < 0 ? 2 : 3; else p.dir = my < 0 ? 1 : 0; }
  if (p.moving) { p.step = Math.floor(G.time * (p.sprint ? 12 : 8)) & 1; if (!G.started) G.started = true; }
  if (G.lastIce !== ice) { if (ice) tone(1800, 0.2, 0.03, 'sine', 0, 0.5); G.lastIce = ice; }
  p.ft -= dt;
  if (p.moving && p.ft <= 0) {
    if (ice) { p.ft = 0.3; noise(0.12, 3000, 0.02, 'highpass'); }
    else if (deep) { p.ft = 0.4; noise(0.05, 500, 0.03); G.foot.push({ x: p.x, y: p.y + 8, t: 3 }); if (G.foot.length > 60) G.foot.shift(); }
    else { p.ft = 0.28; noise(0.05, 900, 0.04); }
  }
  if (p.moving && deep && Math.random() < dt * 12) part({ x: p.x, y: p.y + 8, vy: -14, life: 0.5, r: 2.5, col: '#f5f7fb', kind: 'puff' });
}
function update(dt) {
  G.time += dt; pollPad();
  if (edge.pause) { edge.pause = false; const st = document.querySelector('.nm-settings-overlay'); if (st) st.querySelector('.nm-row .nm-btn').click(); else if (G.mode === 'pause') resumeGame(); else if (G.mode === 'play' || G.mode === 'map') showPause(); }
  if (edge.map) { edge.map = false; if (G.mode === 'map') G.mode = 'play'; else if (G.mode === 'play' && !G.dlg) { G.mode = 'map'; G.mapDirty = true; } }
  if (G.mode === 'play') {
    if (edge.act) { edge.act = false; action(); } edge.act = false;
    if (edge.whistle) { edge.whistle = false; whistle(); } edge.whistle = false;
    if (G.dlg) { const l = G.dlg.lines[G.dlg.i]; G.dlg.n = Math.min(l.length, G.dlg.n + 40 * dt); }
    stepPlayer(dt);
    if (G.started && !G.dlg) G.clock += dt;
    updateQueue(dt); updateWild(dt);
    G.target = G.dlg ? null : (interTargets()[0] || null);
    for (const pr of G.prints) { const dpr = Math.hypot(pr.x - G.p.x, pr.y - G.p.y), near = dpr < 5.5 * TS; if (!pr.fake && dpr < 10 * TS && Math.random() < dt * 0.05) part({ x: pr.x, y: pr.y - 2, vy: -8, life: 1.1, r: 1.5, col: '#f4c95d', kind: 'spark' }); pr.vis = pr.vis || 0; if (near) { pr.vis = Math.min(1, pr.vis + dt / 0.4); if (!pr.fake && !pr.mem) { pr.mem = true; G.mapDirty = true; } if (!pr.fake && Math.random() < dt * 0.6) part({ x: pr.x, y: pr.y - 2, vy: -10, life: 1, r: 1.5, col: '#f4c95d', kind: 'spark' }); } else pr.vis = Math.max(pr.mem ? 0.5 : 0, pr.vis - dt / 0.4); }
    G.explT -= dt; if (G.explT <= 0) { G.explT = 0.3; updateExplore(); }
    G.saveT += dt; if (G.saveT >= 10) { G.saveT = 0; save(); }
    for (const b of G.bubbles) b.t -= dt; G.bubbles = G.bubbles.filter(b => b.t > 0);
    for (const f of G.floaters) f.t -= dt; G.floaters = G.floaters.filter(f => f.t > 0);
    for (const f of G.foot) f.t -= dt; G.foot = G.foot.filter(f => f.t > 0);
    for (const o of G.parts) { o.life -= dt; o.x += o.vx * dt; o.y += o.vy * dt; o.vy += o.g * dt; } G.parts = G.parts.filter(o => o.life > 0);
    if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
    if (G.winAt && G.time >= G.winAt && !G.finished) win();
  }
  const tx = Math.max(0, Math.min(MW * TS - V.vw, G.p.x - V.vw / 2)), ty = Math.max(0, Math.min(MH * TS - V.vh, G.p.y - V.vh / 2));
  if (G.snap) { G.cam.x = tx; G.cam.y = ty; G.snap = false; } else { const k = 1 - Math.exp(-8 * dt); G.cam.x += (tx - G.cam.x) * k; G.cam.y += (ty - G.cam.y) * k; }
}

/* ---------- pause, briefing, victoire ---------- */
function showPause() {
  G.mode = 'pause'; keys.clear(); tin.x = tin.y = 0; window.NM_MUSIC && NM_MUSIC.duck(true);
  const o = NM.modal('<h2>Pause</h2><p>La forêt t\'attend, Momo. Rennes livrés : ' + G.delivered + '/9.</p>', [
    /* tous « alt » : B (manette) = Reprendre, le premier bouton « alt » */
    { label: 'Reprendre', alt: true, onClick: resumeGame },
    { label: 'Paramètres', alt: true, keep: true, onClick: () => NM.openSettings(() => setTimeout(() => { const f = o.querySelector('.nm-row .nm-btn'); f && f.focus(); }, 30)) },
    { label: 'Aide (contrôles)', alt: true, onClick: showHelp }, { label: 'Retour au hub', alt: true, onClick: () => { save(); NM.goHub(); } }]);
}
function resumeGame() { document.querySelectorAll('.nm-overlay').forEach(o => o.remove()); G.mode = 'play'; window.NM_MUSIC && NM_MUSIC.duck(false); }
const HELPS = {
  kb: ['Se déplacer : ZQSD, WASD ou flèches', 'Action (parler, lire, prendre) : E, Espace, Entrée ou clic', 'Sprint : Maj (jauge d\'endurance limitée)', 'Siffler (les rennes en file rentrent seuls) : F', 'Carte et boussole : Tab ou C', 'Pause : Échap ou P. Son : M'],
  pad: ['Se déplacer : stick gauche ou croix', 'Action (parler, lire, prendre) : A', 'Sprint : B ou gâchettes (jauge d\'endurance limitée)', 'Siffler (les rennes en file rentrent seuls) : X', 'Carte et boussole : Y (B pour fermer)', 'Pause : Start. Dans les menus : croix, A valider, B retour'],
  touch: ['Se déplacer : joystick à gauche', 'Action : bouton A', 'Sprint : bouton B', 'Siffler : bouton Siffler', 'Carte : bouton Carte', 'Pause : bouton menu en haut à droite'] };
function showHelp() {
  const l = HELPS[G.input === 'pad' ? 'pad' : G.input === 'touch' ? 'touch' : 'kb'];
  NM.modal('<h2>Contrôles</h2><ul>' + l.map(t => '<li>' + t + '</li>').join('') + '</ul><p>Ramène les neuf rennes à l\'enclos, au sud. Aucun danger : on peut toujours réessayer !</p>', [{ label: 'Retour', onClick: showPause }]);
}
function startGame() { G.mode = 'play'; G.snap = true; updateExplore(); }
function briefing() {
  const mini = { kb: 'Déplacement : ZQSD ou flèches. Action : E. Sprint : Maj. Siffler : F. Carte : Tab.', pad: 'Stick : se déplacer. A : action. B : sprint. X : siffler. Y : carte. Start : pause.', touch: 'Joystick : se déplacer. Boutons A, B, Siffler et Carte.' }[G.input === 'pad' ? 'pad' : G.input === 'touch' ? 'touch' : 'kb'];
  NM.modal('<h2>La Traque des Rennes</h2><p>Le Père Fouettard a ouvert l\'enclos pendant ton sommeil ! Les neuf rennes se sont dispersés dans la forêt. Retrouve-les, un par un, et ramène-les avant le départ.</p><p style="font-size:14px">' + mini + '</p>', [{ label: 'C\'est parti !', onClick: startGame }]);
}
function win() {
  if (G.finished) return; G.finished = true; G.mode = 'won';
  const temps = Math.round(G.clock), stars = temps <= 420 ? 3 : temps <= 600 ? 2 : 1, pct = pctExplored(), score = 3600 + Math.max(0, 600 - temps) * 5 + Math.round(pct) * 10;
  NM.save({ c5: null }); NM.rumble(0.9, 600);
  if (!G.debugFin && !G.sprinted) NM.findSecret('05-rennes', 'pas-de-course', 'Marcheuse');
  NM.victory('05-rennes', { score, stars, temps }, { title: 'Les neuf rennes sont là !', body: '<span style="font-size:28px;color:#f4c95d">' + '\u2605'.repeat(stars) + '<span style="color:#2c4570">' + '\u2605'.repeat(3 - stars) + '</span></span><br>Tornade, Danseur, Furie, Fringant, Comète, Cupidon, Éclair, Tonnerre et Rodolphe attendent devant le traîneau. En route pour la tournée !<br><b>Temps : ' + fmt(temps) + ' &nbsp;|&nbsp; Forêt explorée : ' + Math.round(pct) + ' %</b>' });
}

/* ---------- boucle ---------- */
let last = performance.now();
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; try { update(dt); render(); } catch (e) { console.error(e); } requestAnimationFrame(frame); }
(function boot() {
  G.snap = true; update(0.016);
  const c = NM.load().c5;
  if (c && !NM.isDone('05-rennes') && (c.delivered && c.delivered.length || c.t || (c.explored))) {
    NM.modal('<h2>La Traque des Rennes</h2><p>Une partie est en cours : ' + (c.delivered || []).length + '/9 rennes livrés.</p>', [
      { label: 'Reprendre', alt: true, onClick: () => { restore(c); startGame(); } }, { label: 'Recommencer', alt: true, onClick: () => { NM.save({ c5: null }); briefing(); } }]);
  } else briefing();
  NM.debugButton(() => finishDebug());
  requestAnimationFrame(frame);
})();
function finishDebug() { if (G.finished) return; G.debugFin = true; for (let i = 1; i <= 9; i++) { const r = G.rennes[i]; r.state = 'HOME'; if (!r.counted) { r.counted = true; G.delivered++; } } G.queue = []; document.querySelectorAll('.nm-overlay').forEach(o => o.remove()); win(); }
if (NM.debug) window.NM5 = {
  state: () => ({ delivered: G.delivered, following: totalFollow(), items: G.items.slice(), pos: { x: G.p.x / TS, y: G.p.y / TS }, t: G.clock, mode: G.mode }),
  teleport: (x, y) => { G.p.x = (x + 0.5) * TS; G.p.y = (y + 0.5) * TS; G.p.vx = G.p.vy = 0; G.snap = true; },
  give: i => giveItem(i), catch: id => capture(id), whistle: () => { G.mode = G.mode === 'briefing' ? 'play' : G.mode; whistle(); }, finish: finishDebug,
  start: () => { document.querySelectorAll('.nm-overlay').forEach(o => o.remove()); startGame(); },
  renne: id => { const r = G.rennes[id]; return { state: r.state, x: r.x / TS, y: r.y / TS, d: JSON.parse(JSON.stringify(r.d)), counted: r.counted }; },
  plates: () => PLATES, seqs: () => SEQS, g: G
};
