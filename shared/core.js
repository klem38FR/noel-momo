/* Noël Momo - socle partagé par tous les chapitres.
   Expose l'objet global NM : sauvegarde, progression, navigation, sons, neige. */
(function () {
  'use strict';
  const KEY = 'noel-momo-v1';
  const CHAPTERS = [
    { id: '01-tennis',   n: 1, title: 'Le Défi du Père Fouettard',     sub: 'Un set de tennis pour sauver Noël' },
    { id: '02-atelier',  n: 2, title: "L'Atelier sens dessus dessous", sub: 'Récupère les cadeaux éparpillés' },
    { id: '03-emballage',n: 3, title: 'Le Grand Emballage',            sub: 'Picross : emballe chaque cadeau' },
    { id: '04-quiz',     n: 4, title: 'Le Coffre du Lutin Archiviste', sub: 'Quiz jeux vidéo : la liste des enfants sages' },
    { id: '05-rennes',   n: 5, title: 'La Traque des Rennes',          sub: 'Retrouve les neuf rennes dans la forêt' },
    { id: '06-bataille', n: 6, title: 'La Bataille de Boules de Neige', sub: 'Repousse les lutins du Père Fouettard' },
    { id: '07-tournee',  n: 7, title: 'La Tournée',                    sub: 'En traîneau au-dessus de la ville' },
  ];
  const defaults = () => ({ done: {}, muted: false, settings: {}, secrets: {} });
  /* Paramètres personnalisables (communs à tous les chapitres). */
  const SETTINGS_DEFAULTS = {
    volGeneral: 0.8, volMusique: 0.7, volEffets: 1,      // 0..1
    styleMusique: 'auto',                                 // 'auto' (un style par chapitre) ou un style de NM_MUSIC.styles()
    sensibilite: 1, inverserY: false,                     // souris / stick de visée (0.3..2.5)
    vibration: true, difficulte: 'normal',                // 'facile' | 'normal' | 'difficile'
    aideVisee: true,                                      // aides de visée (tennis, tournée, bataille)
    texte: 1, mouvement: 'auto', contraste: false,        // confort (utilisés par le hub et les chapitres)
  };
  let data = defaults();
  try { const r = localStorage.getItem(KEY); if (r) data = Object.assign(defaults(), JSON.parse(r)); } catch (e) {}

  const root = (() => {
    const s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/shared\/core\.js(\?.*)?$/, '') : '../../';
  })();

  const NM = {
    CHAPTERS, root,
    debug: /[?&]debug=1/.test(location.search),
    load() { return data; },
    save(patch) { if (patch) Object.assign(data, patch); try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} return data; },
    reset() { data = defaults(); NM.save(); },
    isDone(id) { return !!data.done[id]; },
    isUnlocked(id) { const i = CHAPTERS.findIndex(c => c.id === id); return i <= 0 || NM.isDone(CHAPTERS[i - 1].id) || NM.isDone(id); },
    complete(id, stats) {
      const prev = data.done[id];
      const s = Object.assign({ at: Date.now() }, stats || {});
      if (prev) {
        if (prev.score != null && s.score != null && prev.score > s.score) s.score = prev.score;
        if (prev.stars != null && s.stars != null && prev.stars > s.stars) s.stars = prev.stars;
        if (prev.temps != null && s.temps != null && prev.temps < s.temps) s.temps = prev.temps;
      }
      data.done[id] = s; NM.save();
      try { window.dispatchEvent(new CustomEvent('nm:complete', { detail: { id, stats: s } })); } catch (e) {}
      return s;
    },
    next(id) { const i = CHAPTERS.findIndex(c => c.id === id); return CHAPTERS[i + 1] || null; },
    goHub() { location.href = root + 'index.html'; },
    /* Chapitre suivant : passe par le hub pour jouer l'interlude avant de lancer le chapitre. */
    goNext(id) { location.href = root + 'index.html?play=' + encodeURIComponent(id) + (NM.debug ? '&debug=1' : ''); },
    goLevel(id) { location.href = root + 'levels/' + id + '/index.html' + (NM.debug ? '?debug=1' : ''); },
    setMuted(m) { data.muted = !!m; NM.save(); NM.applyAudio(); },
    applyAudio() {
      const s = NM.settings(), x = NM.sfx;
      if (x._m) x._m.gain.value = data.muted ? 0 : s.volGeneral;
      if (x._g) x._g.gain.value = 0.6 * s.volEffets;
      if (x._mus) x._mus.gain.value = s.volMusique;
    },
    /* ---------- paramètres ---------- */
    SETTINGS_DEFAULTS,
    settings() { return Object.assign({}, SETTINGS_DEFAULTS, data.settings || {}); },
    setSetting(k, v) {
      data.settings = Object.assign({}, data.settings || {}, { [k]: v }); NM.save(); NM.applyAudio();
      try { window.dispatchEvent(new CustomEvent('nm:settings', { detail: { key: k, value: v, settings: NM.settings() } })); } catch (e) {}
    },
    /* ---------- objectifs secrets ---------- */
    _secretDefs: {},
    loadSecrets(id) {
      if (!NM._secretDefs[id]) NM._secretDefs[id] = fetch(root + 'levels/' + id + '/secrets.json').then(r => r.ok ? r.json() : []).catch(() => []);
      return NM._secretDefs[id];
    },
    secretsFound(id) { return Object.assign({}, (data.secrets || {})[id] || {}); },
    hasSecret(id, sid) { return !!((data.secrets || {})[id] || {})[sid]; },
    /* Valide un objectif secret : sauvegarde immédiate et petite notification (une seule fois). */
    findSecret(id, sid, titre) {
      data.secrets = data.secrets || {}; const ch = data.secrets[id] = data.secrets[id] || {};
      if (ch[sid]) return false;
      ch[sid] = Date.now(); NM.save();
      const show = t => { NM.toast('★ Objectif secret : ' + t); NM.sfx.bell(1568); };
      if (titre) show(titre); else NM.loadSecrets(id).then(l => { const d = l.find(x => x.id === sid); show(d ? d.titre : 'trouvé !'); });
      try { window.dispatchEvent(new CustomEvent('nm:secret', { detail: { id, sid } })); } catch (e) {}
      return true;
    },
    /* Progression globale pour le 100 % : chapitres terminés + secrets trouvés. */
    completion() {
      return Promise.all(CHAPTERS.map(c => NM.loadSecrets(c.id))).then(lists => {
        let tot = CHAPTERS.length, got = CHAPTERS.filter(c => NM.isDone(c.id)).length, per = {};
        CHAPTERS.forEach((c, i) => { const f = NM.secretsFound(c.id); const n = lists[i].filter(d => f[d.id]).length; per[c.id] = { found: n, total: lists[i].length, list: lists[i] }; tot += lists[i].length; got += n; });
        return { pct: Math.floor(100 * got / Math.max(1, tot)), got, tot, per };
      });
    },
    toast(msg, ms = 2600) {
      let box = document.getElementById('nm-toasts');
      if (!box) { box = document.createElement('div'); box.id = 'nm-toasts'; document.body.appendChild(box); }
      const t = document.createElement('div'); t.className = 'nm-toast'; t.textContent = msg; t.setAttribute('role', 'status'); box.appendChild(t);
      setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, ms);
    },
    /* Vibration de la manette (si autorisée dans les paramètres). */
    rumble(strength = 0.5, ms = 150) {
      if (!NM.settings().vibration) return;
      try { for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) { const a = g && g.vibrationActuator; if (a && a.playEffect) a.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.7 }).catch(() => {}); } } catch (e) {}
    },
    toggleMute() { NM.setMuted(!data.muted); return data.muted; },

    /* Sons synthétisés (WebAudio). Le contexte démarre au premier geste. */
    sfx: {
      _c: null, _g: null, _n: null,
      ctx() {
        if (this._c) { if (this._c.state === 'suspended') this._c.resume().catch(() => {}); return this._c; }
        try {
          const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
          const c = this._c = new AC();
          this._m = c.createGain(); this._m.connect(c.destination);          // volume général (+ touche M)
          this._g = c.createGain(); this._g.connect(this._m);                // effets sonores
          this._mus = c.createGain(); this._mus.connect(this._m);            // musique
          NM.applyAudio();
          const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this._n = b;
          return c;
        } catch (e) { return null; }
      },
      tone(f, dur = 0.15, vol = 0.15, type = 'sine', when = 0, slide = 0) {
        const c = this.ctx(); if (!c) return; const t = c.currentTime + when;
        const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
        if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(this._g); o.start(t); o.stop(t + dur + 0.05);
      },
      noise(dur = 0.1, freq = 1500, vol = 0.2, type = 'bandpass') {
        const c = this.ctx(); if (!c) return; const t = c.currentTime;
        const s = c.createBufferSource(); s.buffer = this._n; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq;
        const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.connect(f); f.connect(g); g.connect(this._g); s.start(t); s.stop(t + dur + 0.05);
      },
      bell(f = 1320) { this.tone(f, 0.6, 0.12, 'sine'); this.tone(f * 2.76, 0.35, 0.04, 'sine'); },
      jingle() { [0, 0.12, 0.24].forEach((w, i) => { this.tone(2400 + i * 300, 0.08, 0.05, 'triangle', w); this.noise(0.05, 7000, 0.05, 'highpass'); }); },
      ok() { this.tone(660, 0.08, 0.12, 'triangle'); this.tone(990, 0.12, 0.12, 'triangle', 0.07); },
      ko() { this.tone(220, 0.25, 0.12, 'square', 0, 0.6); },
      click() { this.tone(880, 0.05, 0.08, 'triangle'); },
      fanfare() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i === 3 ? 0.6 : 0.18, 0.12, 'triangle', i * 0.13)); },
    },

    /* Neige décorative sur un canvas plein écran derrière l'interface. */
    snow(opts = {}) {
      const cv = document.createElement('canvas'); cv.className = 'nm-snow';
      cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:' + (opts.z || 0);
      document.body.prepend(cv); const g = cv.getContext('2d'); let W, H; const N = opts.count || 140, fl = [];
      const rs = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; }; rs(); addEventListener('resize', rs);
      for (let i = 0; i < N; i++) fl.push({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.4, s: 20 + Math.random() * 50, p: Math.random() * 6 });
      let last = performance.now(), on = true;
      (function loop(t) { if (!on) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,0.85)';
        for (const f of fl) { f.y += f.s * dt; f.x += Math.sin(t / 1000 + f.p) * 12 * dt; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); }
        requestAnimationFrame(loop); })(last);
      return { stop() { on = false; cv.remove(); } };
    },

    /* Petite boîte de dialogue / écran de fin réutilisable. */
    modal(html, buttons = []) {
      const o = document.createElement('div'); o.className = 'nm-overlay';
      o.innerHTML = '<div class="nm-panel">' + html + '<div class="nm-row"></div></div>';
      const row = o.querySelector('.nm-row');
      buttons.forEach((b, i) => { const el = document.createElement('button'); el.className = 'nm-btn' + (b.alt ? ' alt' : ''); el.textContent = b.label;
        el.onclick = () => { NM.sfx.click(); if (!b.keep) o.remove(); b.onClick && b.onClick(); }; row.appendChild(el); if (i === 0) setTimeout(() => el.focus(), 30); });
      document.body.appendChild(o); return o;
    },
    /* Écran de victoire standard : enregistre puis propose de continuer. */
    victory(id, stats, text) {
      NM.complete(id, stats); NM.sfx.fanfare();
      const nx = NM.next(id);
      const btns = nx
        ? [{ label: 'Continuer : ' + nx.title, onClick: () => NM.goNext(nx.id) }, { label: 'Retour au hub', alt: true, onClick: () => NM.goHub() }]
        : [{ label: 'Retour au hub', onClick: () => NM.goHub() }];
      return NM.modal('<h2>' + (text && text.title || 'Bravo !') + '</h2><p>' + (text && text.body || '') + '</p>', btns);
    },
    /* Bouton de test (?debug=1) pour terminer instantanément le niveau. */
    debugButton(onFinish) {
      if (!NM.debug) return;
      const b = document.createElement('button'); b.id = 'nm-debug-finish'; b.textContent = 'Terminer le niveau (debug)'; b.className = 'nm-btn';
      b.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:9999;font-size:12px;padding:6px 10px';
      b.onclick = onFinish; document.body.appendChild(b);
    },
  };
  /* ---------- fenêtre « Paramètres » commune (souris, clavier, manette) ---------- */
  NM.openSettings = function (onClose) {
    const prevFocus = document.activeElement;
    const S = NM.settings(), pct = v => Math.round(v * 100) + ' %';
    const range = (k, label, min, max, step, fmt) => '<label class="nm-set"><span>' + label + '</span><input type="range" data-k="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + S[k] + '"><output>' + fmt(S[k]) + '</output></label>';
    const check = (k, label) => '<label class="nm-set nm-chk"><span>' + label + '</span><input type="checkbox" data-k="' + k + '"' + (S[k] ? ' checked' : '') + '></label>';
    const choice = (k, label, opts) => '<label class="nm-set"><span>' + label + '</span><select data-k="' + k + '">' + opts.map(o => '<option value="' + o[0] + '"' + (String(S[k]) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>';
    const FMT = { volGeneral: pct, volMusique: pct, volEffets: pct, sensibilite: v => (+v).toFixed(1) + '×' };
    const o = NM.modal('<h2>Paramètres</h2><div class="nm-settings">' +
      '<h3>Son</h3>' + range('volGeneral', 'Volume général', 0, 1, 0.05, pct) + range('volMusique', 'Musique', 0, 1, 0.05, pct) + range('volEffets', 'Effets sonores', 0, 1, 0.05, pct) +
      (window.NM_MUSIC ? choice('styleMusique', 'Style de Jingle Bells', [['auto', 'Auto (selon le chapitre)']].concat(NM_MUSIC.styles())) : '') +
      check('_muted', 'Couper tout le son (touche M)') +
      '<h3>Contrôles</h3>' + range('sensibilite', 'Sensibilité de la visée', 0.3, 2.5, 0.1, FMT.sensibilite) + check('inverserY', 'Inverser l\'axe vertical') +
      check('vibration', 'Vibrations de la manette') + check('aideVisee', 'Aide à la visée') +
      '<div class="nm-set"><span>Manette</span><button type="button" class="nm-btn alt nm-openpad">Tester et configurer</button></div>' +
      '<h3>Jeu</h3>' + choice('difficulte', 'Difficulté', [['facile', 'Facile'], ['normal', 'Normale'], ['difficile', 'Difficile']]) +
      choice('texte', 'Taille du texte', [[1, 'Normale'], [1.25, 'Grande'], [1.5, 'Très grande']]) +
      choice('mouvement', 'Animations réduites', [['auto', 'Auto'], ['oui', 'Oui'], ['non', 'Non']]) + check('contraste', 'Contraste renforcé') +
      '<p class="nm-small">Manette : croix pour choisir, gauche/droite pour régler, A pour cocher, B pour fermer.</p></div>',
      [{ label: 'Fermer', onClick: () => { try { if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus(); } catch (e) {} if (onClose) onClose(); } }]);
    o.classList.add('nm-settings-overlay');
    o.querySelector('.nm-openpad').onclick = () => { NM.sfx.click(); NM.manette(); };
    o.querySelectorAll('[data-k]').forEach(el => {
      const k = el.dataset.k;
      if (k === '_muted') { el.checked = !!data.muted; el.onchange = () => NM.setMuted(el.checked); return; }
      const upd = () => {
        let v = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value;
        if (k === 'texte') v = +v;
        NM.setSetting(k, v); const out = el.parentNode.querySelector('output'); if (out && FMT[k]) out.textContent = FMT[k](v);
      };
      el.addEventListener(el.type === 'range' ? 'input' : 'change', upd);
    });
    const f = o.querySelector('[data-k]'); if (f) setTimeout(() => f.focus(), 40);
    return o;
  };
  /* Applique taille de texte / contraste / animations réduites à la page (classes sur <html>). */
  function applyComfort() {
    const s = NM.settings(), h = document.documentElement;
    h.style.setProperty('--nm-texte', s.texte);
    h.classList.toggle('nm-contraste', !!s.contraste);
    const red = s.mouvement === 'oui' || (s.mouvement === 'auto' && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    h.classList.toggle('nm-reduit', !!red); NM.reducedMotion = !!red;
  }
  applyComfort(); addEventListener('nm:settings', applyComfort);

  /* ---------- manettes : une seule source pour tout le jeu ----------
     navigator.getGamepads() est enveloppé : les chapitres reçoivent au plus UNE manette, celle qui est réellement utilisée,
     toujours présentée dans la disposition « standard » (A B X Y = 0 1 2 3, LB RB LT RT = 4..7, Select 8, Start 9, L3 R3, croix 12..15).
     - plusieurs périphériques : la dernière manette sur laquelle on a agi l'emporte (un périphérique fantôme ne bloque plus rien) ;
     - manette non standard : disposition apprise (NM.manette()), sinon la disposition DirectInput la plus courante. */
  const rawPads = (() => { const f = navigator.getGamepads || navigator.webkitGetGamepads; return () => { try { return f ? [...f.call(navigator)].filter(g => g && g.connected !== false) : []; } catch (e) { return []; } }; })();
  const PAD = { mem: {}, cur: null, off: false, said: {} };
  const padVal = b => (b ? (typeof b === 'object' ? Math.max(b.value || 0, b.pressed ? 1 : 0) : +b) : 0);
  function padWatch() {                                        // repère la manette sur laquelle on vient d'agir
    const pads = rawPads();
    for (const g of pads) {
      const k = g.index + '|' + g.id, bt = g.buttons.map(b => padVal(b) > 0.5), m = PAD.mem[k];
      if (!m) { PAD.mem[k] = { rest: [...g.axes], ax: [...g.axes], mv: g.axes.map(() => 0), bt, t: 0 }; if (bt.some(Boolean)) PAD.mem[k].t = 1; continue; }
      if (bt.some((v, i) => v && !m.bt[i]) || g.axes.some((v, i) => Math.abs(v - m.ax[i]) > 0.4)) { m.t = performance.now(); m.ax = [...g.axes]; }
      m.bt = bt; g.axes.forEach((v, i) => { m.mv[i] = Math.max(m.mv[i] || 0, Math.abs(v - m.rest[i])); });
    }
    let best = null, bt = -1;
    for (const g of pads) { const m = PAD.mem[g.index + '|' + g.id], s = m.t || (g.mapping === 'standard' ? 0.5 : 0); if (s > bt) { bt = s; best = g; } }
    PAD.cur = best; return best;
  }
  /* sources : ['b', bouton] · ['a', axe, sens] · ['h', axe, valeur] (croix codée sur un seul axe) */
  const DIRECT = { 0: ['b', 1], 1: ['b', 2], 2: ['b', 0], 3: ['b', 3], 4: ['b', 4], 5: ['b', 5], 6: ['b', 6], 7: ['b', 7], 8: ['b', 8], 9: ['b', 9], 10: ['b', 10], 11: ['b', 11] };
  const HATS = [[-1, 12], [-0.714, 12, 15], [-0.428, 15], [-0.143, 13, 15], [0.143, 13], [0.428, 13, 14], [0.714, 14], [1, 12, 14]];
  function padMap(id) { return (data.manettes || {})[id] || null; }
  function padNormal(g) {
    const map = padMap(g.id); if (g.mapping === 'standard' && !map) return g;
    const m = PAD.mem[g.index + '|' + g.id], rest = i => { const r = m ? m.rest[i] : 0; return Math.abs(r) > 0.6 ? r : 0; };
    const read = s => { if (!s) return 0; if (s[0] === 'b') return padVal(g.buttons[s[1]]); const v = g.axes[s[1]] || 0; if (s[0] === 'h') return Math.abs(v - s[2]) < 0.08 ? 1 : 0; const r = rest(s[1]); return Math.max(0, Math.min(1, (v - r) * s[2] / (r ? 2 : 1))); };
    const src = map ? map.b : DIRECT, val = []; for (let i = 0; i < 17; i++) val[i] = read(src[i]);
    let axes;
    if (map) axes = map.a.map(s => (s ? (g.axes[s[1]] || 0) * s[2] : 0));
    else {
      const n = g.axes.length; const ax = i => (rest(i) ? 0 : g.axes[i] || 0); axes = [ax(0), ax(1), n >= 3 ? ax(2) : 0, n >= 6 && (rest(3) || (m && m.mv[5] > m.mv[3])) ? ax(5) : (n >= 4 ? ax(3) : 0)];   // stick droit vertical : axe 3 ou 5 selon les modèles, on garde celui qui bouge
        // un axe au repos en butée est une gâchette, pas un stick
      if (n >= 10) { const h = HATS.find(x => Math.abs(g.axes[9] - x[0]) < 0.08); if (h) h.slice(1).forEach(i => { val[i] = 1; }); }
      for (let i = 12; i < 16 && g.buttons.length >= 16; i++) val[i] = Math.max(val[i], padVal(g.buttons[i]));
    }
    if (map) HATS.forEach(h => { if (h.length > 2 && src[h[1]] && src[h[1]][0] === 'h' && Math.abs((g.axes[src[h[1]][1]] || 0) - h[0]) < 0.08) h.slice(1).forEach(i => { val[i] = 1; }); });
    return { id: g.id, index: g.index, connected: true, mapping: 'standard', timestamp: g.timestamp, vibrationActuator: g.vibrationActuator, axes: axes.map(v => (Math.abs(v) > 1.05 ? 0 : v)), buttons: val.map(v => ({ pressed: v > 0.5, touched: v > 0.1, value: v })) };
  }
  function activePads() { if (PAD.off) return []; const g = padWatch(); return g ? [padNormal(g)] : []; }
  try { Object.defineProperty(navigator, 'getGamepads', { value: activePads, configurable: true, writable: true }); } catch (e) {}
  const padName = g => (g.id || 'Manette').replace(/\s*\((STANDARD GAMEPAD|Vendor|Product)[^)]*\)?.*/i, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim() || 'Manette';

  /* Fenêtre « Manette » : état en direct et apprentissage des boutons. */
  const PAD_BTN = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3', '↑', '↓', '←', '→'];
  NM.manette = function (onClose) {
    const prev = document.activeElement; let live = true;
    const o = NM.modal('<h2>Manette</h2><div class="nm-pad"><p class="nm-padid" role="status"></p><div class="nm-padb">' + PAD_BTN.map((b, i) => '<span data-i="' + i + '">' + b + '</span>').join('') + '</div><div class="nm-pads"><i><b></b></i><i><b></b></i></div>' +
      '<p class="nm-small">Appuie sur les boutons : chacun doit s\'allumer sous le bon nom. Sinon, choisis « Configurer ».</p></div>',
      [{ label: 'Fermer', alt: true, onClick: () => { live = false; try { if (prev && document.contains(prev)) prev.focus(); } catch (e) {} if (onClose) onClose(); } },
       { label: 'Configurer', keep: true, onClick: () => learn() }, { label: 'Disposition d\'origine', alt: true, keep: true, onClick: () => { const g = PAD.cur; if (g && data.manettes) { delete data.manettes[g.id]; NM.save(); } } }]);
    o.classList.add('nm-pad-overlay');
    const box = o.querySelector('.nm-pad'), home = box.innerHTML, row = o.querySelector('.nm-row');
    (function show() {
      if (!live || !document.contains(o)) return; requestAnimationFrame(show); if (PAD.off) return;
      const g = activePads()[0], id = o.querySelector('.nm-padid'), n = rawPads().length; if (!id) return;
      id.textContent = g ? padName(g) + (padMap(g.id) ? ' · configurée' : PAD.cur.mapping === 'standard' ? ' · reconnue' : ' · disposition devinée, à vérifier') + (n > 1 ? ' (' + n + ' périphériques vus)' : '') : 'Aucune manette vue. Branche-la, puis appuie sur un de ses boutons.';
      o.querySelectorAll('.nm-padb span').forEach((s, i) => s.classList.toggle('on', !!(g && g.buttons[i] && g.buttons[i].pressed)));
      o.querySelectorAll('.nm-pads b').forEach((b, i) => { b.style.transform = 'translate(' + (g ? g.axes[i * 2] || 0 : 0) * 20 + 'px,' + (g ? g.axes[i * 2 + 1] || 0 : 0) * 20 + 'px)'; });
    })();
    function learn() {
      const g0 = PAD.cur; if (!g0) return;
      const key = g0.index + '|' + g0.id, get = () => rawPads().find(g => g.index + '|' + g.id === key);
      const steps = [[0, 'le bouton du BAS (A ou ✕)'], [1, 'le bouton de DROITE (B ou ○)'], [2, 'le bouton de GAUCHE (X ou □)'], [3, 'le bouton du HAUT (Y ou △)'], [4, 'la tranche gauche du haut (LB / L1)'], [5, 'la tranche droite du haut (RB / R1)'], [6, 'la gâchette gauche (LT / L2)'], [7, 'la gâchette droite (RT / R2)'],
        [8, 'Select / Share'], [9, 'Start / Options'], [12, 'la croix vers le HAUT'], [13, 'la croix vers le BAS'], [14, 'la croix vers la GAUCHE'], [15, 'la croix vers la DROITE'],
        ['a0', 'le stick GAUCHE vers la DROITE'], ['a1', 'le stick GAUCHE vers le BAS'], ['a2', 'le stick DROIT vers la DROITE'], ['a3', 'le stick DROIT vers le BAS']];
      const map = { b: {}, a: [null, null, null, null] }; let n = 0, wait = true, rest = null, base = null, calm = performance.now();
      PAD.off = true; row.style.display = 'none';
      box.innerHTML = '<p class="nm-small" id="nmPadN"></p><p style="font-size:22px;font-weight:800;min-height:62px" id="nmPadQ" role="status"></p><div class="nm-row"><button type="button" class="nm-btn" id="nmPadSkip">Je n\'ai pas ce bouton</button><button type="button" class="nm-btn alt" id="nmPadStop">Annuler</button></div>';
      const end = save => { PAD.off = false; if (save) { data.manettes = Object.assign({}, data.manettes, { [g0.id]: map }); NM.save(); NM.sfx.fanfare(); } if (document.contains(o)) { box.innerHTML = home; row.style.display = ''; const f = row.querySelector('button'); if (f) f.focus(); } };
      const ask = () => { if (n >= steps.length) { n = -1; end(true); return; } box.querySelector('#nmPadN').textContent = 'Étape ' + (n + 1) + ' sur ' + steps.length + ' · relâche tout, puis :'; box.querySelector('#nmPadQ').textContent = 'Appuie sur ' + steps[n][1].replace(/^le stick/, 'pousse le stick'); if (/stick/.test(steps[n][1])) box.querySelector('#nmPadQ').textContent = 'Pousse ' + steps[n][1]; };
      box.querySelector('#nmPadSkip').onclick = () => { n++; wait = true; calm = performance.now(); ask(); };
      box.querySelector('#nmPadStop').onclick = () => { n = -1; end(false); };
      ask();
      (function loop() {
        if (n < 0) return; if (!document.contains(o)) { PAD.off = false; return; } requestAnimationFrame(loop);
        const g = get(); if (!g) return; const down = g.buttons.findIndex(b => padVal(b) > 0.6);
        if (wait) {                                             // attend que tout soit relâché, puis mémorise la position de repos
          const still = rest && g.axes.every((v, i) => Math.abs(v - rest[i]) < 0.12); rest = [...g.axes];
          const now = performance.now(); if (down >= 0 || !still || (base && g.axes.some((v, i) => Math.abs(v - base[i]) > 0.3))) calm = now; if (now - calm > 180) { wait = false; base = base || rest; } return;
        }
        const st = steps[n][0], axis = typeof st === 'string'; let src = null;
        if (!axis && down >= 0) src = ['b', down];
        else { let bi = -1, bd = 0.55; g.axes.forEach((v, i) => { const d = Math.abs(v - rest[i]); if (d > bd) { bd = d; bi = i; } }); if (bi >= 0) src = st >= 12 && Math.abs(rest[bi]) > 1.05 ? ['h', bi, +g.axes[bi].toFixed(3)] : ['a', bi, g.axes[bi] > rest[bi] ? 1 : -1]; }
        if (!src) return;
        if (axis) map.a[+st[1]] = src; else map.b[st] = src;
        NM.sfx.ok(); n++; wait = true; calm = performance.now(); ask();
      })();
    }
    return o;
  };
  /* Première action sur une manette : on dit laquelle est utilisée, et quoi faire si elle n'est pas standard. */
  addEventListener('gamepadconnected', () => setTimeout(padWatch, 0));
  setInterval(() => { const g = PAD.cur, m = g && PAD.mem[g.index + '|' + g.id]; if (!m || m.t < 1 || PAD.said[g.id] || PAD.off) return; PAD.said[g.id] = 1;
    if (g.mapping !== 'standard' && !padMap(g.id)) NM.toast('Manette « ' + padName(g) + ' » : si les boutons sont mélangés, va dans Paramètres › Manette.', 6000); }, 500);

  /* ---------- navigation à la manette dans les fenêtres NM (.nm-overlay) ---------- */
  const padPrev = {}; let padRep = 0;
  function focusables(root) { return [...root.querySelectorAll('button:not([disabled]),input,select,a[href]')].filter(e => e.offsetParent !== null); }
  function padLoop(t) {
    requestAnimationFrame(padLoop);
    let gp = null; try { for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && g.connected) { gp = g; break; } } catch (e) {}
    if (!gp) return;
    const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = gp.axes || [];
    const st = { up: b(12) || ax[1] < -0.6, down: b(13) || ax[1] > 0.6, left: b(14) || ax[0] < -0.6, right: b(15) || ax[0] > 0.6, a: b(0), b: b(1) };
    const ov = [...document.querySelectorAll('.nm-overlay')].pop();
    if (!ov) { Object.assign(padPrev, st); return; }   // garde l'état à jour : un bouton déjà tenu à l'ouverture ne déclenche rien
    const edge = k => st[k] && !padPrev[k];
    const rep = k => st[k] && (!padPrev[k] || t > padRep);
    const list = focusables(ov), cur = document.activeElement, i = list.indexOf(cur);
    const move = d => { const n = list[(Math.max(0, i) + d + list.length) % list.length]; if (n) n.focus(); padRep = t + (padPrev.up || padPrev.down ? 140 : 380); };
    if (rep('down')) move(1); else if (rep('up')) move(-1);
    else if ((rep('left') || rep('right')) && cur && list.includes(cur)) {
      const d = st.right ? 1 : -1;
      if (cur.type === 'range') { cur.value = +cur.value + d * +cur.step; cur.dispatchEvent(new Event('input', { bubbles: true })); padRep = t + 120; }
      else if (cur.tagName === 'SELECT') { cur.selectedIndex = Math.max(0, Math.min(cur.options.length - 1, cur.selectedIndex + d)); cur.dispatchEvent(new Event('change', { bubbles: true })); padRep = t + 300; }
      else move(d);
    }
    if (edge('a') && cur && list.includes(cur)) { if (cur.type === 'checkbox') { cur.checked = !cur.checked; cur.dispatchEvent(new Event('change', { bubbles: true })); } else if (cur.tagName !== 'SELECT' && cur.type !== 'range') cur.click(); }
    if (edge('b')) { const btns = [...ov.querySelectorAll('.nm-row > button')]; const back = btns.find(x => x.classList.contains('alt')) || btns[btns.length - 1]; if (back) back.click(); }
    if (!list.includes(cur) && list[0] && (st.up || st.down || st.a)) list[0].focus();
    Object.assign(padPrev, st);
  }
  requestAnimationFrame(padLoop);

  addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) NM.toggleMute(); });
  addEventListener('pointerdown', () => NM.sfx.ctx(), { once: true });
  addEventListener('keydown', () => NM.sfx.ctx(), { once: true });
  window.NM = NM;
})();
