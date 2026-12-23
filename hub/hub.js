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
  const settings = () => NM.settings();
  const MAXSTARS = CH.length * 3;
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
  addEventListener('nm:settings', applySettings);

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
  $('#tip').innerHTML = esc(T.MOMO.dedicace) + ' · Astuce' + NB + ': appuie sur M pour couper le son. · v2';

  /* ---------- utilitaires UI ---------- */
  let toastT = 0, current = 'title';
  function toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 3000); }
  const say = msg => { const l = $('#live'); l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); };
  function show(name, focusSel) {
    current = name; ['title', 'map', 'scene'].forEach(s => { $('#' + s).hidden = s !== name; });
    const el = focusSel && $(focusSel); if (el) setTimeout(() => el.focus(), 0);
  }
  const focusables = r => [...r.querySelectorAll('button:not([disabled]),input,select,[tabindex="0"],a[href]')].filter(e => e.offsetParent !== null || e === document.activeElement);

  /* Évite qu'un bouton de manette encore enfoncé ne valide aussitôt la fenêtre qu'il vient d'ouvrir. */
  function afterRelease(fn) {
    const held = () => { try { for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) if (g && g.connected && [...g.buttons].some(b => b.pressed)) return true; } catch (e) {} return false; };
    if (!held()) { fn(); return; }
    (function w() { if (held()) requestAnimationFrame(w); else fn(); })();
  }
  /* Complétion globale (chapitres + secrets), chargée de façon asynchrone. */
  let comp = null;
  function loadComp() { return NM.completion().then(c => { comp = c; return c; }, () => comp); }
  const secOf = id => comp && comp.per[id] ? comp.per[id] : null;
  const secTxt = id => { const x = secOf(id); return x && x.total ? 'Secrets' + NB + x.found + ' / ' + x.total : ''; };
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
    const x = secOf(c.id);
    return 'Chapitre ' + c.n + ', ' + c.title + ', terminé, ' + n + ' étoile' + (n > 1 ? 's' : '') + ' sur 3' + (d.score != null ? ', score ' + fmt(d.score) + ' points' : '') + (x && x.total ? ', ' + x.found + ' secret' + (x.found > 1 ? 's' : '') + ' sur ' + x.total : '') + '.';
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
        '<span class="stars">' + stars + '</span><span class="pts">' + pts + '</span><span class="sec">' + (st === 'lock' ? '' : secTxt(c.id)) + '</span>' + pill;
    });
    $('#total').innerHTML = A.star(true, 22) + '<span>' + totalStars() + ' / ' + MAXSTARS + '</span><span class="vh"> étoiles</span>' +
      (comp ? '<span class="pct' + (comp.pct >= 100 ? ' full' : '') + '" title="Complétion : chapitres et secrets">' + (comp.pct >= 100 ? '★ ' : '') + 'Complétion' + NB + comp.pct + NB + '%</span>' : '');
    renderDetail(); layoutSanta(false);
  }
  function renderDetail() {
    const c = CH[sel], st = stateOf(c), d = $('#detail');
    if (st === 'lock') { d.innerHTML = '<h3>Chapitre ' + c.n + ' - ???</h3><p>Pas encore !</p><p>Termine d\'abord : ' + esc(CH[sel - 1].title) + '.</p>'; return; }
    d.innerHTML = '<h3>Chapitre ' + c.n + ' - ' + esc(c.title) + '</h3><p>' + esc(c.sub) + ' (' + T.DUREES[sel] + ')</p>' + (secTxt(c.id) ? '<p class="sec">' + secTxt(c.id) + '</p>' : '') + '<div class="nm-row"></div>';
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
    const f = firstPlayable(); sel = f ? CH.indexOf(f) : 0; show('map'); refresh(); loadComp().then(() => { if (current === 'map') { refresh(); checkCent(); } });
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

  /* ---------- paramètres (fenêtre commune NM.openSettings) ---------- */
  function openSettings() {
    afterRelease(() => {
      const opener = document.activeElement; let p;
      const o = NM.openSettings(() => { const i = panels.indexOf(p); if (i >= 0) panels.splice(i, 1); if (opener && document.body.contains(opener)) opener.focus({ preventScroll: true }); });
      p = { el: o, opener }; p.close = () => { const b = $('.nm-row button', o); if (b) b.click(); }; panels.push(p);
      o.addEventListener('mousedown', e => { if (e.target === o) p.close(); });
      const box = $('.nm-settings', o);
      if (box) {
        const h = document.createElement('h3'); h.textContent = 'Progression'; box.appendChild(h);
        const r = document.createElement('button'); r.type = 'button'; r.className = 'nm-btn alt danger-txt'; r.id = 'o-rst'; r.textContent = 'Réinitialiser la progression';
        r.onclick = () => { NM.sfx.click(); confirmReset(); }; box.appendChild(r);
      }
    });
  }
  function confirmReset() {
    const p = openPanel('<h2>Tout effacer' + NB + '?</h2><p>Tes étoiles, tes scores, tes secrets et ton avancée seront effacés. Tes paramètres sont conservés. Cette action est définitive.</p>' +
      '<div class="nm-row"><button class="nm-btn danger" id="r-yes" type="button">Oui, tout effacer</button><button class="nm-btn alt" id="r-no" type="button">Non, je garde tout</button></div>', '', '#r-no');
    $('#r-no', p.el).onclick = closePanel;
    $('#r-yes', p.el).onclick = () => {
      const d = NM.load(), s = d.settings, m = d.muted, mu = d.music, mt = d.manettes; NM.reset(); NM.save({ settings: s, muted: m, music: mu, manettes: mt });   // reset() efface done, hub et secrets
      closePanel(); panels.length = 0; document.querySelectorAll('.nm-overlay').forEach(e => e.remove());
      sel = 0; comp = null; refreshTitle(); show('title', '#b-main'); toast('C\'est tout neuf !');
    };
  }

  /* ---------- objectifs secrets ---------- */
  function openSecrets() {
    afterRelease(() => loadComp().then(c => {
      let tg = 0, tt = 0;
      const blocks = CH.map((ch, i) => {
        const x = c.per[ch.id] || { found: 0, total: 0, list: [] }, lock = !NM.isUnlocked(ch.id), f = NM.secretsFound(ch.id);
        tg += x.found; tt += x.total;
        const items = lock ? '<li class="no"><span>Chapitre verrouillé : ses secrets t\'attendent plus loin.</span></li>'
          : !x.total ? '<li class="no"><span>Rien à signaler ici pour l\'instant.</span></li>'
          : x.list.map(d => f[d.id]
            ? '<li class="ok"><span class="sk" aria-hidden="true">★</span><span><b>' + esc(typo(d.titre)) + '</b>' + (d.indice ? '<small>' + esc(typo(d.indice)) + '</small>' : '') + '</span></li>'
            : '<li class="no"><span class="sk" aria-hidden="true">?</span><span><b>???</b><small>' + esc(typo(d.indice || 'Un secret se cache ici.')) + '</small></span></li>').join('');
        return '<div class="sx"><button class="tog sxh" type="button" id="sx-' + i + '" aria-expanded="false" aria-controls="sxl-' + i + '"><span>' + ch.n + '. ' + (lock ? '???' : esc(ch.title)) + '</span><b>' + (lock || !x.total ? '–' : x.found + ' / ' + x.total) + '</b></button><ul class="sxl" id="sxl-' + i + '" hidden>' + items + '</ul></div>';
      });
      const p = openPanel('<h2>Objectifs secrets</h2><p class="sxsum">' + (tt ? tg + ' / ' + tt + ' trouvés' + NB + '· Complétion' + NB + c.pct + NB + '%' : 'Complétion' + NB + c.pct + NB + '%') + '</p>' +
        '<p class="sxinfo">Finir l\'histoire suffit. Pour le 100' + NB + '%, il faut aussi dénicher tous les secrets cachés dans les chapitres.</p>' +
        '<div class="secs">' + blocks.join('') + '</div><div class="nm-row"><button class="nm-btn" id="sx-close" type="button">Fermer</button></div>', 'secpanel', '#sx-' + (NM.isUnlocked(CH[sel].id) ? sel : 0));
      const toggle = i => { const b = $('#sx-' + i, p.el), open = b.getAttribute('aria-expanded') !== 'true';
        CH.forEach((_, k) => { $('#sx-' + k, p.el).setAttribute('aria-expanded', 'false'); $('#sxl-' + k, p.el).hidden = true; });
        if (open) { b.setAttribute('aria-expanded', 'true'); $('#sxl-' + i, p.el).hidden = false; b.scrollIntoView({ block: 'nearest' }); } };
      CH.forEach((_, i) => { $('#sx-' + i, p.el).onclick = () => { NM.sfx.click(); toggle(i); }; });
      $('#sx-close', p.el).onclick = closePanel;
      const k = NM.isUnlocked(CH[sel].id) ? sel : 0; toggle(k);
    }));
  }
  /* Message spécial du 100 % : une seule fois, sur l'écran titre ou la carte. */
  function checkCent() {
    if (!comp || comp.pct < 100 || seen('cent') || panels.length || (current !== 'title' && current !== 'map')) return;
    markSeen('cent'); NM.sfx.fanfare(); setTimeout(() => NM.sfx.bell(1568), 600);
    if (!reduced()) { const ex = NM.snow({ count: 220, z: 1 }); setTimeout(() => ex.stop(), 6000); }
    const p = openPanel('<h2>' + esc(T.MOMO.centTitre) + '</h2><p class="msg cent">' + typo(esc(T.MOMO.cent)) + '</p><div class="gl cent-stars" aria-hidden="true">' + [0, 1, 2, 3, 4].map(() => A.star(true, 30)).join('') + '</div>' +
      '<div class="nm-row"><button class="nm-btn" id="ct-ok" type="button">Merci !</button></div>', 'recap cent-panel', '#ct-ok');
    $('#ct-ok', p.el).onclick = closePanel;
  }

  /* ---------- crédits ---------- */
  function openCredits() { afterRelease(buildCredits); }
  function buildCredits() {
    const opener = document.activeElement, o = document.createElement('div'); o.className = 'credits nm-overlay'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Crédits');
    const blocks = T.CREDITS.map((b, i) => (i === 0 ? '<h2>' + esc(b[0]) + '</h2>' : '<h3>' + esc(b[0]) + '</h3>') + (b[1] ? b[1].split('|').map(l => '<p>' + esc(l) + '</p>').join('') : ''));
    const red = reduced();
    let html = '';
    if (!red) html += '<div class="roll" tabindex="0" aria-label="Crédits"><div class="inner">' + blocks.join('') + '</div></div>';
    else html += '<div class="roll" tabindex="0" aria-label="Crédits">' + blocks.map((b, i) => (i % 4 === 0 ? (i ? '</div>' : '') + '<div class="page"' + (i ? ' hidden' : '') + '>' : '') + b).join('') + '</div></div>';
    html += '<div class="nm-row credbar"><button class="nm-btn alt" type="button" id="c-close">Fermer</button>' + (red ? '<button class="nm-btn" type="button" id="c-next">Suite</button>' : '') + '</div>';
    o.innerHTML = html; document.body.appendChild(o);
    const p = { el: o, opener }; panels.push(p);
    const finish = () => { const i = panels.indexOf(p); if (i >= 0) { panels.splice(i, 1); o.remove(); if (opener && document.body.contains(opener)) opener.focus({ preventScroll: true }); } };
    p.close = finish;
    $('#c-close', o).onclick = finish;
    if (!red) { const inn = $('.inner', o); inn.style.animationDuration = Math.round((inn.offsetHeight + innerHeight) / 62) + 's'; }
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
    loadComp().then(c => {
      let tt = 0, partial = false, scTot = 0;
      CH.forEach(ch => { const d = doneOf(ch.id); if (!d) { partial = true; return; } if (d.temps != null && isFinite(d.temps)) tt += +d.temps; else partial = true; scTot += +d.score || 0; });
      const ts = totalStars(), cent = !!(c && c.pct >= 100), msg = cent ? T.MOMO.cent : (T.MSG.find(m => ts >= m[0] && ts <= m[1]) || T.MSG[0])[2];
      if (cent) markSeen('cent');
      const rows = CH.map(ch => { const d = doneOf(ch.id) || {}, st = secTxt(ch.id);
        return '<tr><td>' + ch.n + '. ' + esc(ch.title) + (st ? '<small class="rsec">' + st + '</small>' : '') + '</td><td>' + [0, 1, 2].map(k => A.star(k < starsOf(ch.id), 14)).join('') + '</td><td>' + (d.score != null ? fmt(d.score) + NB + 'pts' : '-') + '</td><td>' + (d.temps != null ? dur(d.temps) : '-') + '</td></tr>'; }).join('');
      const groups = CH.map(ch => '<span aria-hidden="true">' + [0, 1, 2].map(k => A.star(k < starsOf(ch.id), 20)).join('') + '</span>').join('');
      const p = openPanel('<h2>' + esc(cent ? T.MOMO.centTitre : T.MOMO.mission).replace(' !', NB + '!') + '</h2><div class="recap"><p class="msg' + (cent ? ' cent' : '') + '">' + typo(esc(msg)) + '</p>' +
        '<div class="gl">' + groups + '</div><div class="big3"><div><small>Étoiles</small>' + ts + ' / ' + MAXSTARS + '</div><div class="pctbox' + (cent ? ' full' : '') + '"><small>Complétion</small>' + (c ? c.pct : 0) + NB + '%</div><div><small>Temps total</small>' + dur(tt) + (partial ? '<small>(temps partiel)</small>' : '') + '</div><div><small>Score total</small>' + fmt(scTot) + NB + 'pts</div></div>' +
        '<table><thead><tr><th>Chapitre</th><th>Étoiles</th><th>Score</th><th>Temps</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div class="nm-row"><button class="nm-btn" id="rc-cred" type="button">Voir les crédits</button><button class="nm-btn alt" id="rc-map" type="button">Retour à la carte</button><button class="nm-btn alt" id="rc-sec" type="button">Objectifs secrets</button><button class="nm-btn alt" id="rc-menu" type="button">Menu principal</button></div>', 'recap', '#rc-cred');
      p.opener = null;
      $('#rc-cred', p.el).onclick = openCredits;
      $('#rc-sec', p.el).onclick = openSecrets;
      $('#rc-map', p.el).onclick = () => { closePanel(); openMap(); };
      $('#rc-menu', p.el).onclick = () => { closePanel(); refreshTitle(); show('title', '#b-main'); };
    });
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
  $('#b-sec').onclick = () => { NM.sfx.click(); openSecrets(); };
  $('#b-opt').onclick = () => { NM.sfx.click(); openSettings(); };
  $('#b-cred').onclick = () => { NM.sfx.click(); openCredits(); };
  $('#b-back').onclick = () => { NM.sfx.click(); show('title', '#b-main'); };
  $('#b-sec2').onclick = () => { NM.sfx.click(); openSecrets(); };
  $('#b-set2').onclick = () => { NM.sfx.click(); openSettings(); };

  /* ---------- aide contextuelle selon le périphérique ---------- */
  let device = 'kb';
  const HINTS = {
    kb: { map: '← → ↑ ↓ choisir · Entrée jouer · S secrets · P paramètres · Échap menu', scene: 'Entrée ou → suite · ← retour · Échap passer', title: '↑ ↓ choisir · Entrée valider' },
    pad: { map: 'A jouer · B retour · Y secrets · X paramètres · LB RB chapitres', scene: 'A suite · B retour · Y passer', title: 'A valider · Start continuer · X paramètres' }
  };
  function setHint() { document.querySelectorAll('.hint').forEach(h => { h.textContent = (HINTS[device][h.dataset.for] || '').replace(/ · /g, ' ' + '\u00b7' + ' '); }); }
  function setDevice(d) { if (device !== d) { device = d; setHint(); } }
  addEventListener('pointerdown', () => setDevice('kb'));

  /* ---------- clavier / manette ---------- */
  function moveIn(list, dir) { if (!list.length) return; let i = list.indexOf(document.activeElement); i = i < 0 ? 0 : (i + dir + list.length) % list.length; list[i].focus(); }
  const cols = () => getComputedStyle(track).gridTemplateColumns.split(' ').length;
  function mapNav(d) {
    const f = document.activeElement, nodes = [...track.children].filter(n => n.classList.contains('node')), idx = nodes.indexOf(f);
    const dBtns = [...$('#detail').querySelectorAll('button')], fBtns = [...$('.mapfoot').querySelectorAll('button')];
    if (idx >= 0) {
      let n = idx; const c = cols();
      if (d === 'home') n = 0; else if (d === 'end') n = CH.length - 1;
      else if (d === 'left') n = Math.max(0, idx - 1); else if (d === 'right') n = Math.min(CH.length - 1, idx + 1);
      else if (d === 'up') n = idx - c >= 0 ? idx - c : idx;
      else if (d === 'down') { if (idx + c < CH.length) n = idx + c; else { (dBtns[0] || fBtns[0]).focus(); return; } }
      nodes[n].focus(); return;
    }
    const inD = dBtns.includes(f), inF = fBtns.includes(f);
    if (inD || inF) {
      const row = inD ? dBtns : fBtns, i = row.indexOf(f);
      if (d === 'left') row[Math.max(0, i - 1)].focus();
      else if (d === 'right') row[Math.min(row.length - 1, i + 1)].focus();
      else if (d === 'up') (inF && dBtns[0] ? dBtns[0] : nodes[sel]).focus();
      else if (d === 'down' && inD) fBtns[0].focus();
      return;
    }
    nodes[sel].focus();
  }
  const ARROW = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Home: 'home', End: 'end' };
  function menuNav(d) { const l = [...$('#menu').children]; if (!l.includes(document.activeElement)) { l[0].focus(); return; } moveIn(l, d === 'up' || d === 'left' ? -1 : 1); }
  function handleKey(code) {
    const top = panels[panels.length - 1];
    if (top) {
      if (code === 'Escape') { if (top.close) top.close(); else closePanel(); return true; }
      if (/^Arrow/.test(code) && document.activeElement.tagName === 'BUTTON') { moveIn(focusables(top.el), /Up|Left/.test(code) ? -1 : 1); return true; }
      return false;
    }
    if (current === 'scene' && sc) {
      if (code === 'Escape') { skipScene(); return true; }
      if (code === 'ArrowRight') { nextLine(); return true; }
      if (code === 'ArrowLeft') { prevLine(); return true; }
      if ((code === 'Enter' || code === 'Space') && document.activeElement.tagName !== 'BUTTON') { nextLine(); return true; }
      return false;
    }
    if (current === 'map') {
      if (code === 'Escape') { show('title', '#b-main'); return true; }
      if (code === 'KeyS') { openSecrets(); return true; }
      if (code === 'KeyP') { openSettings(); return true; }
      if (ARROW[code]) { mapNav(ARROW[code]); return true; }
      return false;
    }
    if (current === 'title') {
      if (code === 'KeyS') { openSecrets(); return true; }
      if (code === 'KeyP') { openSettings(); return true; }
      if (ARROW[code] && /^Arrow/.test(code)) { menuNav(ARROW[code]); return true; }
    }
    return false;
  }
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    setDevice('kb');
    if (e.code === 'KeyM') return;
    if (e.code === 'Tab') {
      const top = panels[panels.length - 1]; if (!top) return;
      const l = focusables(top.el); if (!l.length) return; const i = l.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); l[l.length - 1].focus(); } else if (!e.shiftKey && i === l.length - 1) { e.preventDefault(); l[0].focus(); }
      return;
    }
    if (handleKey(e.code)) e.preventDefault();
  });
  /* Manette : A valider, B retour, X paramètres, Y secrets, Start principal, LB/RB chapitres, croix / stick pour naviguer.
     Quand une fenêtre NM (.nm-overlay : paramètres, secrets, récapitulatif, crédits) est ouverte, c'est le socle (core.js) qui la pilote. */
  const padState = {}; let padToast = false, padBusyPrev = false;
  const PADBTN = { 0: 'a', 1: 'b', 2: 'x', 3: 'y', 4: 'lb', 5: 'rb', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
  function padAction(k) {
    const dir = /^(up|down|left|right)$/.test(k);
    if (current === 'scene' && sc) {
      if (k === 'a' || k === 'right') nextLine(); else if (k === 'b' || k === 'left') prevLine(); else if (k === 'y' || k === 'start') skipScene();
      return;
    }
    if (current === 'map') {
      if (dir) { mapNav(k); return; }
      const f = document.activeElement;
      if (k === 'a') { if (f && f.tagName === 'BUTTON' && !f.disabled && $('#map').contains(f)) f.click(); else mapNav('left'); }
      else if (k === 'b') { NM.sfx.click(); show('title', '#b-main'); }
      else if (k === 'y') openSecrets();
      else if (k === 'x') openSettings();
      else if (k === 'start') { const pb = $('#b-play'); if (pb) pb.click(); }
      else if (k === 'lb' || k === 'rb') { const n = Math.max(0, Math.min(CH.length - 1, sel + (k === 'rb' ? 1 : -1))); track.children[n].focus(); }
      return;
    }
    if (current === 'title') {
      if (dir) menuNav(k);
      else if (k === 'a') { const f = document.activeElement; if (f && f.tagName === 'BUTTON' && $('#menu').contains(f)) f.click(); else $('#b-main').focus(); }
      else if (k === 'start') $('#b-main').click();
      else if (k === 'x') openSettings();
      else if (k === 'y') openSecrets();
    }
  }
  function padLoop(t) {
    let g = null; try { for (const x of (navigator.getGamepads ? navigator.getGamepads() : [])) if (x && x.connected) { g = x; break; } } catch (e) {}
    if (g) {
      if (!padToast) { padToast = true; toast('Manette détectée', 2000); }
      const on = {}; Object.keys(PADBTN).forEach(i => { on[PADBTN[i]] = !!(g.buttons[i] && g.buttons[i].pressed); });
      const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      if (ax < -.5) on.left = true; if (ax > .5) on.right = true; if (ay < -.5) on.up = true; if (ay > .5) on.down = true;
      const now = !!document.querySelector('.nm-overlay'), busy = now || padBusyPrev; padBusyPrev = now;   // le socle traite d'abord B : on ignore l'image où la fenêtre vient de se fermer
      Object.keys(on).forEach(k => {
        const st = padState[k] || (padState[k] = { on: false, next: 0 });
        if (on[k]) {
          if (!st.on) { st.on = true; st.next = t + 400; if (!busy) { setDevice('pad'); padAction(k); } else setDevice('pad'); }
          else if (/^(up|down|left|right)$/.test(k) && t >= st.next) { st.next = t + 120; if (!busy) padAction(k); }
        } else st.on = false;
      });
    }
    requestAnimationFrame(padLoop);
  }
  requestAnimationFrame(padLoop);

  /* ---------- démarrage ---------- */
  function boot() {
    // L'ancien interrupteur « Musique de Noël » est remplacé par le volume Musique des paramètres.
    if (NM.load().music === false) { if (window.NM_MUSIC) NM_MUSIC.setEnabled(true); else NM.save({ music: true }); NM.setSetting('volMusique', 0); }
    applySettings(); refreshTitle(); setHint();
    const play = new URLSearchParams(location.search).get('play');
    if (isDone('07-tournee') && !seen('epilogue')) {
      show('title');
      const extra = NM.snow({ count: 200, z: 1 }); setTimeout(() => extra.stop(), 5000);
      playScene('epilogue', false, () => showRecap());
    } else {
      show('title', '#b-main');
      if (play && NM.CHAPTERS.some(c => c.id === play) && NM.isUnlocked(play)) {
        history.replaceState(null, '', location.pathname + (NM.debug ? '?debug=1' : ''));
        lancer(play);
      }
    }
    loadComp().then(() => { refresh(); if (current === 'title') checkCent(); });
  }
  addEventListener('pageshow', e => { if (e.persisted) { refreshTitle(); loadComp().then(() => { refresh(); checkCent(); }); } });
  addEventListener('nm:complete', () => { refreshTitle(); loadComp().then(refresh); });
  boot();
})();
