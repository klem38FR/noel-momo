/* Noël Momo - logique du hub : titre, carte, narration, options, crédits, récapitulatif. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const CH = NM.CHAPTERS, A = window.HubArt, T = window.HubText;
  const NB = '\u00a0', THIN = '\u202f';
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, THIN);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const typo = s => s.replace(/ ([:;!?»])/g, NB + '$1').replace(/« /g, '«' + NB);

  /* ---------- données ---------- */
  const hub = () => { const h = NM.load().hub; return (h && typeof h === 'object') ? Object.assign({}, h, { seen: Object.assign({}, h.seen) }) : { seen: {} }; };
  const markSeen = id => { const h = hub(); h.seen[id] = true; if (!h.startedAt) h.startedAt = Date.now(); NM.save({ hub: h }); };
  const seen = id => !!hub().seen[id];
  const settings = () => Object.assign({ texte: 1, mouvement: 'auto', contraste: false }, NM.load().settings || {});
  const doneOf = id => { const d = (NM.load().done || {})[id]; return d && typeof d === 'object' ? d : (d ? {} : null); };
  const isDone = id => !!doneOf(id);
  const starsOf = id => { const d = doneOf(id); return d ? Math.max(0, Math.min(3, d.stars | 0)) : 0; };
  const totalStars = () => CH.reduce((a, c) => a + starsOf(c.id), 0);
  const allDone = () => CH.every(c => isDone(c.id));
  const anyDone = () => CH.some(c => isDone(c.id));
  const firstPlayable = () => CH.find(c => NM.isUnlocked(c.id) && !isDone(c.id));
  const sceneBefore = id => Object.keys(T.SCENES).find(k => T.SCENES[k].before === id);

  /* ---------- réglages ---------- */
  const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const reduced = () => { const m = settings().mouvement; return m === 'oui' || (m !== 'non' && mq.matches); };
  let snow = null, snowMode = null;
  function applySettings() {
    const s = settings();
    document.documentElement.style.fontSize = (s.texte * 16) + 'px';
    document.body.classList.toggle('reduce', reduced());
    document.body.classList.toggle('contrast', !!s.contraste);
    const r = reduced();
    if (snowMode !== r) { if (snow) snow.stop(); snow = NM.snow({ count: r ? 40 : 140, z: 1 }); snowMode = r; }
    drawSkyStatic();
  }
  function saveSetting(k, v) { NM.save({ settings: Object.assign({}, NM.load().settings, { [k]: v }) }); applySettings(); }

  /* ---------- décor (ciel) ---------- */
  const sky = $('#sky'), sg = sky.getContext('2d');
  let W = 0, H = 0, stars = [], shoot = null, nextShoot = 8000, skyRun = false, lastT = 0;
  function sizeSky() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; sky.width = W * d; sky.height = H * d; sg.setTransform(d, 0, 0, d, 0, 0);
  }
  function makeStars() {
    stars = []; for (let i = 0; i < 90; i++) stars.push({ x: Math.random(), y: Math.random() * .7, r: 1 + Math.random(), p: Math.random() * 6.28, per: 3 + Math.random() * 3, gold: Math.random() < .25 });
  }
  function drawSky(t, still) {
    const g = sg.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d1b2e'); g.addColorStop(1, '#16294a');
    sg.fillStyle = g; sg.fillRect(0, 0, W, H);
    if (!document.body.classList.contains('contrast')) [['#2fd08a', .15, 70, 1], ['#4a8bff', .26, 60, 1.7]].forEach(b => {
      const ag = sg.createLinearGradient(0, H * b[1], 0, H * b[1] + H * .25);
      ag.addColorStop(0, b[0] + '00'); ag.addColorStop(.4, b[0] + '40'); ag.addColorStop(1, b[0] + '00');
      sg.fillStyle = ag; sg.beginPath(); sg.moveTo(0, H * b[1] + H * .25);
      for (let x = 0; x <= W + 20; x += 20) sg.lineTo(x, H * b[1] + Math.sin(x * .006 + (still ? 0 : t * .0003 * b[3]) + b[3]) * b[2] + Math.sin(x * .013 + (still ? 0 : t * .0002)) * 18);
      sg.lineTo(W, H * b[1] + H * .25); sg.closePath(); sg.fill();
    });
    for (const s of stars) {
      sg.globalAlpha = still ? .85 : .5 + .5 * (.5 + .5 * Math.sin(t / 1000 * 6.28 / s.per + s.p));
      sg.fillStyle = s.gold ? '#f4c95d' : '#fff'; sg.fillRect(s.x * W, s.y * H, s.r, s.r);
    }
    sg.globalAlpha = 1;
    const mx = W * .78, my = H * .16, mr = Math.max(18, Math.min(W, H) * .045);
    const mg = sg.createRadialGradient(mx, my, mr * .8, mx, my, mr * 3.2); mg.addColorStop(0, 'rgba(245,247,251,.35)'); mg.addColorStop(1, 'rgba(245,247,251,0)');
    sg.fillStyle = mg; sg.beginPath(); sg.arc(mx, my, mr * 3.2, 0, 7); sg.fill();
    sg.fillStyle = '#f5f7fb'; sg.beginPath(); sg.arc(mx, my, mr, 0, 7); sg.fill();
    sg.fillStyle = '#dfe7f3'; [[-.3, -.2, .22], [.25, .15, .17], [-.1, .4, .12]].forEach(c => { sg.beginPath(); sg.arc(mx + c[0] * mr, my + c[1] * mr, c[2] * mr, 0, 7); sg.fill(); });
    if (shoot && !still) { sg.strokeStyle = 'rgba(255,255,255,' + Math.max(0, shoot.life) + ')'; sg.lineWidth = 2; sg.beginPath(); sg.moveTo(shoot.x, shoot.y); sg.lineTo(shoot.x - shoot.vx * .12, shoot.y - shoot.vy * .12); sg.stroke(); }
  }
  function skyLoop(t) {
    if (!skyRun) return;
    if (reduced()) { skyRun = false; drawSky(0, true); return; }
    const dt = Math.min(100, t - lastT); lastT = t; nextShoot -= dt;
    if (nextShoot <= 0 && !shoot) { shoot = { x: W * (.2 + Math.random() * .5), y: H * (.04 + Math.random() * .2), vx: 500, vy: 220, life: 1 }; nextShoot = 12000; }
    if (shoot) { shoot.x += shoot.vx * dt / 1000; shoot.y += shoot.vy * dt / 1000; shoot.life -= dt / 900; if (shoot.life <= 0) shoot = null; }
    drawSky(t, false); requestAnimationFrame(skyLoop);
  }
  function drawSkyStatic() { if (reduced()) { skyRun = false; drawSky(0, true); } else if (!skyRun) { skyRun = true; lastT = performance.now(); requestAnimationFrame(skyLoop); } }
  addEventListener('resize', () => { sizeSky(); if (reduced()) drawSky(0, true); layoutSanta(false); });
  sizeSky(); makeStars();
  $('#deco').innerHTML = A.villageSVG() + A.garlandSVG();
  $('#sub').textContent = T.MOMO.titreSous;
  $('#maptitle').textContent = T.MOMO.carteTitre;
  $('#tip').innerHTML = esc(T.MOMO.dedicace) + ' · Astuce' + NB + ': appuie sur M pour couper le son. · v1';

  /* ---------- utilitaires UI ---------- */
  let toastT = 0, current = 'title';
  function toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 3000); }
  const say = msg => { const l = $('#live'); l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); };
  function show(name, focusSel) {
    current = name; ['title', 'map', 'scene'].forEach(s => { $('#' + s).hidden = s !== name; });
    const el = focusSel && $(focusSel); if (el) setTimeout(() => el.focus(), 0);
  }
  const focusables = r => [...r.querySelectorAll('button:not([disabled]),[tabindex="0"],a[href]')].filter(e => e.offsetParent !== null || e === document.activeElement);

  const panels = [];
  function openPanel(html, cls, focusSel) {
    const o = document.createElement('div'); o.className = 'nm-overlay';
    o.innerHTML = '<div class="nm-panel ' + (cls || '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    const p = { el: o, opener: document.activeElement }; panels.push(p); document.body.appendChild(o);
    o.addEventListener('mousedown', e => { if (e.target === o) closePanel(); });
    const f = (focusSel && $(focusSel, o)) || focusables(o)[0]; if (f) f.focus({ preventScroll: true });
    return p;
  }
  function closePanel() {
    const p = panels.pop(); if (!p) return; p.el.remove();
    if (p.opener && document.body.contains(p.opener)) p.opener.focus();
  }

  /* ---------- carte ---------- */
  let sel = 0;
  const track = $('#track');
  CH.forEach((c, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'node'; track.appendChild(b);
    b.addEventListener('pointerdown', () => { b._was = sel === i; });
    b.addEventListener('focus', () => select(i));
    b.addEventListener('click', e => {
      const was = b._was || e.detail === 0; b._was = false; select(i);
      if (!NM.isUnlocked(c.id)) { NM.sfx.ko(); toast('Termine d\'abord le chapitre ' + (i) + '.'); return; }
      if (was) { NM.sfx.click(); lancer(c.id); }
    });
  });
  const santa = document.createElement('div'); santa.className = 'santa'; santa.setAttribute('aria-hidden', 'true'); santa.innerHTML = A.PORTRAITS.noel;
  santa.querySelector('svg').style.cssText = 'width:44px;height:44px;border-radius:50%;border:2px solid #f4c95d;background:#16294a';
  track.appendChild(santa);

  const stateOf = c => !NM.isUnlocked(c.id) ? 'lock' : isDone(c.id) ? 'done' : 'avail';
  function nodeLabel(c) {
    const st = stateOf(c);
    if (st === 'lock') return 'Chapitre ' + c.n + ', verrouillé. Termine d\'abord le chapitre ' + (c.n - 1) + '.';
    if (st === 'avail') return 'Chapitre ' + c.n + ', ' + c.title + ', disponible.';
    const d = doneOf(c.id), n = starsOf(c.id);
    return 'Chapitre ' + c.n + ', ' + c.title + ', terminé, ' + n + ' étoile' + (n > 1 ? 's' : '') + ' sur 3' + (d.score != null ? ', score ' + fmt(d.score) + ' points' : '') + '.';
  }
  function refresh() {
    CH.forEach((c, i) => {
      const b = track.children[i], st = stateOf(c), d = doneOf(c.id);
      b.className = 'node ' + (st === 'lock' ? 'locked' : st === 'done' ? 'done' : 'avail') + (isDone(c.id) ? ' link' : '') + (i === sel ? ' sel' : '');
      b.setAttribute('aria-label', nodeLabel(c)); if (st === 'lock') b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
      const stars = st === 'done' ? [0, 1, 2].map(k => A.star(k < starsOf(c.id))).join('') : '';
      const pts = st === 'done' && d.score != null ? fmt(d.score) + NB + 'pts' : '';
      const pill = st === 'lock' ? '<span class="pill lock">Verrouillé</span>' : st === 'done' ? '<span class="pill fin">Terminé</span>' : '<span class="pill play">À jouer</span>';
      b.innerHTML = '<span class="ico"><svg class="art" viewBox="0 0 96 96" aria-hidden="true">' + A.ICONS[c.n].replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</svg>' +
        (st === 'lock' ? '<span class="badge">' + A.lock + '</span>' : st === 'done' ? '<span class="badge ok">' + A.check + '</span>' : '') + '</span>' +
        '<span class="num">Chapitre ' + c.n + '</span><span class="ttl">' + (st === 'lock' ? '???' : esc(c.title)) + '</span>' +
        '<span class="stars">' + stars + '</span><span class="pts">' + pts + '</span>' + pill;
    });
    $('#total').innerHTML = A.star(true, 22) + '<span>' + totalStars() + ' / 18</span><span class="vh"> étoiles</span>';
    renderDetail(); layoutSanta(false);
  }
  function renderDetail() {
    const c = CH[sel], st = stateOf(c), d = $('#detail');
    if (st === 'lock') { d.innerHTML = '<h3>Chapitre ' + c.n + ' - ???</h3><p>Pas encore !</p><p>Termine d\'abord : ' + esc(CH[sel - 1].title) + '.</p>'; return; }
    d.innerHTML = '<h3>Chapitre ' + c.n + ' - ' + esc(c.title) + '</h3><p>' + esc(c.sub) + ' (' + T.DUREES[sel] + ')</p><div class="nm-row"></div>';
    const row = $('.nm-row', d);
    const add = (label, fn, alt, id) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'nm-btn btn-sm' + (alt ? ' alt' : ''); b.textContent = label; b.id = id; b.onclick = () => { NM.sfx.click(); fn(); }; row.appendChild(b); };
    add(st === 'done' ? 'Rejouer' : 'Jouer', () => lancer(c.id), false, 'b-play');
    const sc0 = sceneBefore(c.id);
    if (sc0 && seen(sc0)) add('Revoir l\'histoire', () => playScene(sc0, true), true, 'b-replay');
    if (c.id === '07-tournee' && st === 'done') add('Épilogue', () => playScene('epilogue', true, () => showRecap()), true, 'b-epi');
  }
  function select(i) {
    if (i === sel && $('#detail').children.length) return;
    sel = i; CH.forEach((c, k) => track.children[k].classList.toggle('sel', k === i));
    renderDetail(); layoutSanta(true);
    const c = CH[i], st = stateOf(c);
    say('Chapitre ' + c.n + ' sélectionné, ' + (st === 'lock' ? 'verrouillé' : st === 'done' ? 'terminé' : 'disponible'));
  }
  function layoutSanta(anim) {
    const n = track.children[sel]; if (!n || $('#map').hidden) return;
    const tr = track.getBoundingClientRect(), r = $('.ico', n).getBoundingClientRect();
    santa.style.transition = anim && !reduced() ? '' : 'none';
    santa.style.transform = 'translate(' + (r.left - tr.left + r.width / 2 - 22) + 'px,' + (r.top - tr.top - 46) + 'px)';
  }
  function openMap() {
    const f = firstPlayable(); sel = f ? CH.indexOf(f) : 0; show('map'); refresh();
    setTimeout(() => { track.children[sel].focus({ preventScroll: true }); layoutSanta(false); }, 0);
  }
  function lancer(id) {
    const s = sceneBefore(id);
    if (s && !seen(s)) playScene(s, false, () => { markSeen(s); NM.goLevel(id); });
    else NM.goLevel(id);
  }

  /* ---------- narration ---------- */
  let sc = null, typing = null;
  function renderLine(html) {
    const el = $('#line'); el.innerHTML = html;
    if (reduced()) return;
    const nodes = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) nodes.push([n, n.nodeValue]);
    nodes.forEach(x => { x[0].nodeValue = ''; });
    const total = nodes.reduce((a, x) => a + x[1].length, 0), start = performance.now(), me = {};
    typing = me;
    me.finish = () => { nodes.forEach(x => { x[0].nodeValue = x[1]; }); cancelAnimationFrame(me.raf); if (typing === me) typing = null; };
    (function step(t) {
      const shown = Math.min(total, Math.floor((t - start) / 1000 * 30)); let left = shown;
      nodes.forEach(x => { const k = Math.max(0, Math.min(x[1].length, left)); x[0].nodeValue = x[1].slice(0, k); left -= k; });
      if (shown >= total) { if (typing === me) typing = null; return; } me.raf = requestAnimationFrame(step);
    })(start);
  }
  function lineHTML(who, text) {
    let h = esc(typo(text)).replace(/\*([^*]+)\*/g, '<em>$1</em>');
    if (who === 'rodolphe') h = h.replace(/\(([^)]*)\)/g, '<span class="gr"><em>($1)</em></span>');
    return h;
  }
  function showLine() {
    if (typing) typing.finish();
    const s = T.SCENES[sc.id], L = s.lines[sc.i], w = T.WHO[L[0]];
    $('#who').textContent = w.name; $('#who').style.color = w.color;
    $('#por').innerHTML = A.PORTRAITS[w.portrait || L[0]];
    $('#cnt').textContent = (sc.i + 1) + ' / ' + s.lines.length;
    $('#b-next').textContent = sc.i === s.lines.length - 1 ? 'Terminer' : 'Suite';
    $('#b-prev').disabled = sc.i === 0;
    renderLine(lineHTML(L[0], L[1]));
    say(w.name + NB + ': ' + typo(L[1]).replace(/\*/g, ''));
    NM.sfx.click();
  }
  function playScene(id, replay, done) {
    sc = { id, i: 0, replay, done, prev: current, opener: document.activeElement };
    $('#decor').innerHTML = A.ICONS[T.SCENES[id].icon];
    show('scene', '#b-next'); NM.sfx.bell(); showLine();
  }
  function endScene(skipped) {
    const s = sc; if (!s) return; if (typing) typing.finish(); sc = null;
    if (!skipped && !s.replay) {
      if (s.id === 'prologue') NM.sfx.fanfare();
      if (s.id === 'epilogue') { NM.sfx.fanfare(); setTimeout(() => NM.sfx.bell(), 700); }
    }
    if (!s.replay && s.id === 'epilogue') markSeen('epilogue');
    if (s.done) { s.done(); return; }
    // revoir sans suite : retour d'où l'on vient
    if (s.prev === 'map') { show('map'); refresh(); const n = track.children[sel]; n && n.focus(); } else show('title', '#b-main');
  }
  function nextLine() {
    if (!sc) return;
    if (typing) { typing.finish(); return; }
    if (sc.i >= T.SCENES[sc.id].lines.length - 1) endScene(false); else { sc.i++; showLine(); }
  }
  function prevLine() { if (sc && sc.i > 0) { sc.i--; showLine(); } }
  function skipScene() { if (!sc) return; if (!sc.replay) markSeen(sc.id); endScene(true); }
  $('#b-next').onclick = nextLine; $('#b-prev').onclick = prevLine; $('#b-skip').onclick = skipScene;
  $('#band').addEventListener('click', e => { if (!e.target.closest('button')) nextLine(); });

  /* ---------- options ---------- */
  const TXT = [[1, 'Normal'], [1.25, 'Grand'], [1.5, 'Très grand']], MOUV = [['auto', 'Auto'], ['oui', 'Oui'], ['non', 'Non']];
  function openOptions() {
    const p = openPanel('<h2>Options</h2><div class="opts">' +
      '<button class="tog" id="o-son" type="button"></button><button class="tog" id="o-mus" type="button"></button><button class="tog" id="o-txt" type="button"></button>' +
      '<button class="tog" id="o-mov" type="button"></button><button class="tog" id="o-con" type="button"></button>' +
      '<button class="tog danger" id="o-rst" type="button">Réinitialiser la progression</button></div>' +
      '<div class="nm-row"><button class="nm-btn" id="o-close" type="button">Fermer</button></div>', 'opts-panel', '#o-son');
    const upd = () => {
      const s = settings();
      $('#o-son', p.el).innerHTML = 'Son' + NB + ': <b>' + (NM.load().muted ? 'coupé' : 'activé') + '</b>';
      $('#o-mus', p.el).innerHTML = 'Musique de Noël' + NB + ': <b>' + (NM.load().music === false ? 'non' : 'oui') + '</b>';
      $('#o-txt', p.el).innerHTML = 'Taille du texte' + NB + ': <b>' + (TXT.find(t => t[0] === s.texte) || TXT[0])[1] + '</b>';
      $('#o-mov', p.el).innerHTML = 'Animations réduites' + NB + ': <b>' + (MOUV.find(t => t[0] === s.mouvement) || MOUV[0])[1] + '</b>';
      $('#o-con', p.el).innerHTML = 'Contraste renforcé' + NB + ': <b>' + (s.contraste ? 'Oui' : 'Non') + '</b>';
    };
    upd(); p.upd = upd;
    $('#o-son', p.el).onclick = () => { NM.toggleMute(); NM.sfx.click(); upd(); };
    $('#o-mus', p.el).onclick = () => { if (window.NM_MUSIC) NM_MUSIC.toggle(); else NM.save({ music: NM.load().music === false }); NM.sfx.click(); upd(); };
    $('#o-txt', p.el).onclick = () => { const i = TXT.findIndex(t => t[0] === settings().texte); saveSetting('texte', TXT[(i + 1) % 3][0]); NM.sfx.click(); upd(); };
    $('#o-mov', p.el).onclick = () => { const i = MOUV.findIndex(t => t[0] === settings().mouvement); saveSetting('mouvement', MOUV[(i + 1) % 3][0]); NM.sfx.click(); upd(); };
    $('#o-con', p.el).onclick = () => { saveSetting('contraste', !settings().contraste); NM.sfx.click(); upd(); };
    $('#o-close', p.el).onclick = closePanel;
    $('#o-rst', p.el).onclick = confirmReset;
  }
  function confirmReset() {
    const p = openPanel('<h2>Tout effacer' + NB + '?</h2><p>Tes étoiles, tes scores et ton avancée seront effacés. Cette action est définitive.</p>' +
      '<div class="nm-row"><button class="nm-btn" id="r-no" type="button">Non, je garde tout</button><button class="nm-btn alt" id="r-yes" type="button">Oui, tout effacer</button></div>', '', '#r-no');
    $('#r-no', p.el).onclick = closePanel;
    $('#r-yes', p.el).onclick = () => {
      const s = NM.load().settings, m = NM.load().muted, mu = NM.load().music; NM.reset(); NM.save({ settings: s, muted: m, music: mu });
      closePanel(); panels.length = 0; document.querySelectorAll('.nm-overlay').forEach(e => e.remove());
      sel = 0; refreshTitle(); show('title', '#b-main'); toast('C\'est tout neuf !');
    };
  }

  /* ---------- crédits ---------- */
  function openCredits() {
    const opener = document.activeElement, o = document.createElement('div'); o.className = 'credits'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Crédits');
    const blocks = T.CREDITS.map((b, i) => (i === 0 ? '<h2>' + esc(b[0]) + '</h2>' : '<h3>' + esc(b[0]) + '</h3>') + (b[1] ? b[1].split('|').map(l => '<p>' + esc(l) + '</p>').join('') : ''));
    const red = reduced();
    let html = '<button class="nm-btn close" type="button" id="c-close">Fermer</button>';
    if (!red) html += '<div class="roll" tabindex="0" aria-label="Crédits"><div class="inner">' + blocks.join('') + '</div></div>';
    else html += '<div class="roll" tabindex="0" aria-label="Crédits">' + blocks.map((b, i) => (i % 4 === 0 ? (i ? '</div>' : '') + '<div class="page"' + (i ? ' hidden' : '') + '>' : '') + b).join('') + '</div></div><div class="pgbtn"><button class="nm-btn" type="button" id="c-next">Suite</button></div>';
    o.innerHTML = html; document.body.appendChild(o);
    const p = { el: o, opener }; panels.push(p);
    const finish = () => { const i = panels.indexOf(p); if (i >= 0) { panels.splice(i, 1); o.remove(); if (opener && document.body.contains(opener)) opener.focus(); } };
    p.close = finish;
    $('#c-close', o).onclick = finish;
    if (!red) { $('.inner', o).addEventListener('animationend', finish); $('.roll', o).addEventListener('click', finish); }
    else {
      let pg = 0; const pages = [...o.querySelectorAll('.page')], nb = $('#c-next', o);
      nb.onclick = () => { if (pg < pages.length - 1) { pages[pg].hidden = true; pages[++pg].hidden = false; if (pg === pages.length - 1) nb.textContent = 'Terminer'; } else finish(); };
    }
    $('#c-close', o).focus();
  }

  /* ---------- récapitulatif ---------- */
  const dur = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60; return h ? h + NB + 'h' + NB + String(m).padStart(2, '0') + NB + 'min' : m + NB + 'min' + NB + r + NB + 's'; };
  function showRecap() {
    let tt = 0, partial = false, scTot = 0;
    CH.forEach(c => { const d = doneOf(c.id); if (!d) { partial = true; return; } if (d.temps != null && isFinite(d.temps)) tt += +d.temps; else partial = true; scTot += +d.score || 0; });
    const ts = totalStars(), msg = (T.MSG.find(m => ts >= m[0] && ts <= m[1]) || T.MSG[0])[2];
    const rows = CH.map(c => { const d = doneOf(c.id) || {}; return '<tr><td>' + c.n + '. ' + esc(c.title) + '</td><td>' + [0, 1, 2].map(k => A.star(k < starsOf(c.id), 14)).join('') + '</td><td>' + (d.score != null ? fmt(d.score) + NB + 'pts' : '-') + '</td><td>' + (d.temps != null ? dur(d.temps) : '-') + '</td></tr>'; }).join('');
    const groups = CH.map(c => '<span aria-hidden="true">' + [0, 1, 2].map(k => A.star(k < starsOf(c.id), 20)).join('') + '</span>').join('');
    const p = openPanel('<h2>' + esc(T.MOMO.mission).replace(' !', NB + '!') + '</h2><div class="recap"><p class="msg">' + typo(esc(msg)) + '</p>' +
      '<div class="gl">' + groups + '</div><div class="big3"><div><small>Étoiles</small>' + ts + ' / 18</div><div><small>Temps total</small>' + dur(tt) + (partial ? '<small>(temps partiel)</small>' : '') + '</div><div><small>Score total</small>' + fmt(scTot) + NB + 'pts</div></div>' +
      '<table><thead><tr><th>Chapitre</th><th>Étoiles</th><th>Score</th><th>Temps</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="nm-row"><button class="nm-btn" id="rc-cred" type="button">Voir les crédits</button><button class="nm-btn alt" id="rc-map" type="button">Retour à la carte</button><button class="nm-btn alt" id="rc-menu" type="button">Menu principal</button></div>', 'recap', '#rc-cred');
    p.opener = null;
    $('#rc-cred', p.el).onclick = openCredits;
    $('#rc-map', p.el).onclick = () => { closePanel(); openMap(); };
    $('#rc-menu', p.el).onclick = () => { closePanel(); refreshTitle(); show('title', '#b-main'); };
  }

  /* ---------- écran titre ---------- */
  function refreshTitle() {
    $('#b-main').textContent = allDone() ? 'Revoir la fin' : (!seen('prologue') && !anyDone()) ? 'Commencer' : 'Continuer';
    refresh();
  }
  $('#b-main').onclick = () => {
    NM.sfx.click();
    if (allDone()) { playScene('epilogue', true, () => { showRecap(); }); return; }
    if (!seen('prologue') && !anyDone()) { lancer('01-tennis'); return; }
    openMap();
  };
  $('#b-map').onclick = () => { NM.sfx.click(); openMap(); };
  $('#b-opt').onclick = () => { NM.sfx.click(); openOptions(); };
  $('#b-cred').onclick = () => { NM.sfx.click(); openCredits(); };
  $('#b-back').onclick = () => { NM.sfx.click(); show('title', '#b-main'); };

  /* ---------- clavier / manette ---------- */
  function moveIn(list, dir) { if (!list.length) return; let i = list.indexOf(document.activeElement); i = i < 0 ? 0 : (i + dir + list.length) % list.length; list[i].focus(); }
  function handleKey(code, pad) {
    const top = panels[panels.length - 1];
    if (top) {
      if (code === 'Escape') { if (top.close) top.close(); else closePanel(); return true; }
      if (pad && code === 'Enter') { document.activeElement.click(); return true; }
      if (/^Arrow/.test(code) && (pad || document.activeElement.tagName === 'BUTTON')) { moveIn(focusables(top.el), /Up|Left/.test(code) ? -1 : 1); return true; }
      return false;
    }
    if (current === 'scene' && sc) {
      if (code === 'Escape') { skipScene(); return true; }
      if (code === 'ArrowRight') { nextLine(); return true; }
      if (code === 'ArrowLeft') { prevLine(); return true; }
      if (pad && code === 'Enter') { nextLine(); return true; }
      if ((code === 'Enter' || code === 'Space') && document.activeElement.tagName !== 'BUTTON') { nextLine(); return true; }
      return false;
    }
    if (current === 'map') {
      const f = document.activeElement, idx = [...track.children].indexOf(f);
      if (code === 'Escape') { show('title', '#b-main'); return true; }
      if (pad && code === 'Enter') { f.click(); return true; }
      if (/^Arrow|Home|End/.test(code)) {
        if (idx < 0) {
          const l = focusables($('#detail'));
          if ((code === 'ArrowUp' || code === 'ArrowLeft') && f && l.indexOf(f) > 0) moveIn(l, -1);
          else if ((code === 'ArrowDown' || code === 'ArrowRight') && l.includes(f)) moveIn(l, 1);
          else track.children[sel].focus();
          return true;
        }
        let n = idx;
        if (code === 'Home') n = 0; else if (code === 'End') n = CH.length - 1;
        else if (code === 'ArrowLeft' || code === 'ArrowUp') n = Math.max(0, idx - 1);
        else n = Math.min(CH.length - 1, idx + 1);
        track.children[n].focus(); return true;
      }
      return false;
    }
    if (current === 'title') {
      if (pad && code === 'Enter') { document.activeElement.click(); return true; }
      if (code === 'ArrowUp' || code === 'ArrowDown') { const l = [...$('#menu').children]; if (l.includes(document.activeElement)) moveIn(l, code === 'ArrowUp' ? -1 : 1); else l[0].focus(); return true; }
    }
    return false;
  }
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === 'KeyM') { setTimeout(() => { const p = panels[panels.length - 1]; if (p && p.upd) p.upd(); }, 0); return; }
    if (e.code === 'Tab') {
      const top = panels[panels.length - 1]; if (!top) return;
      const l = focusables(top.el); if (!l.length) return; const i = l.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); l[l.length - 1].focus(); } else if (!e.shiftKey && i === l.length - 1) { e.preventDefault(); l[0].focus(); }
      return;
    }
    if (handleKey(e.code, false)) e.preventDefault();
  });
  const padState = {}; let padToast = false;
  const PADMAP = [[12, 'ArrowUp'], [13, 'ArrowDown'], [14, 'ArrowLeft'], [15, 'ArrowRight'], [0, 'Enter'], [1, 'Escape'], [9, 'Start']];
  function padPress(code) {
    if (code === 'Start') { if (!panels.length && current === 'title') $('#b-main').click(); else if (current === 'scene' && !panels.length) nextLine(); return; }
    handleKey(code, true);
  }
  function padLoop(t) {
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const g of gps) {
      if (!g) continue;
      if (!padToast) { padToast = true; toast('Manette détectée', 2000); }
      const on = {}; PADMAP.forEach(m => { on[m[1]] = !!(g.buttons[m[0]] && g.buttons[m[0]].pressed); });
      const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      if (ax < -.5) on.ArrowLeft = true; if (ax > .5) on.ArrowRight = true; if (ay < -.5) on.ArrowUp = true; if (ay > .5) on.ArrowDown = true;
      PADMAP.forEach(m => {
        const k = m[1], st = padState[k] || (padState[k] = { on: false, next: 0 });
        if (on[k]) { if (!st.on) { st.on = true; st.next = t + 400; padPress(k); } else if (/Arrow/.test(k) && t >= st.next) { st.next = t + 120; padPress(k); } } else st.on = false;
      });
      break;
    }
    requestAnimationFrame(padLoop);
  }
  requestAnimationFrame(padLoop);

  /* ---------- démarrage ---------- */
  function boot() {
    applySettings(); refreshTitle();
    if (isDone('07-tournee') && !seen('epilogue')) {
      show('title');
      const extra = NM.snow({ count: 200, z: 1 }); setTimeout(() => extra.stop(), 5000);
      playScene('epilogue', false, () => showRecap());
    } else {
      show('title', '#b-main');
      const play = new URLSearchParams(location.search).get('play');
      if (play && NM.CHAPTERS.some(c => c.id === play) && NM.isUnlocked(play)) {
        history.replaceState(null, '', location.pathname + (NM.debug ? '?debug=1' : ''));
        lancer(play);
      }
    }
  }
  addEventListener('pageshow', e => { if (e.persisted) refreshTitle(); });
  addEventListener('nm:complete', () => refreshTitle());
  boot();
})();
