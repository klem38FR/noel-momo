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
    { id: '06-tournee',  n: 6, title: 'La Tournée',                    sub: 'En traîneau au-dessus de la ville' },
  ];
  const defaults = () => ({ done: {}, muted: false, settings: {} });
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
    setMuted(m) { data.muted = !!m; NM.save(); if (NM.sfx._g) NM.sfx._g.gain.value = m ? 0 : 0.6; },
    toggleMute() { NM.setMuted(!data.muted); return data.muted; },

    /* Sons synthétisés (WebAudio). Le contexte démarre au premier geste. */
    sfx: {
      _c: null, _g: null, _n: null,
      ctx() {
        if (this._c) { if (this._c.state === 'suspended') this._c.resume().catch(() => {}); return this._c; }
        try {
          const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
          const c = this._c = new AC(); this._g = c.createGain(); this._g.gain.value = data.muted ? 0 : 0.6; this._g.connect(c.destination);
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
  addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) NM.toggleMute(); });
  addEventListener('pointerdown', () => NM.sfx.ctx(), { once: true });
  addEventListener('keydown', () => NM.sfx.ctx(), { once: true });
  window.NM = NM;
})();
