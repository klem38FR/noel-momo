/* Noël Momo - musique de Noël synthétisée (WebAudio), commune au hub et aux chapitres 1 à 5.
   Mélodie : « Jingle Bells » (James Lord Pierpont, 1857), œuvre du domaine public.
   (Les paroles françaises de « Vive le vent » sont protégées : elles ne sont pas utilisées, la musique est instrumentale.)
   Arrangements originaux, tous synthétisés, dans plusieurs styles : cloches, 8-bits, rock, jazz, boîte à musique, disco
   (et « prout », réservé au back-office du chapitre 2, voir NM_MUSIC.force).
   Style : paramètre styleMusique ; 'auto' = un style par chapitre (table PAR_CHAPITRE).
   Passe par le volume général de NM.sfx : la touche M la coupe avec le reste du son.
   Préférence : NM.load().music === false désactive la musique ; NM_MUSIC.toggle() la bascule. */
(function () {
  'use strict';
  if (!window.NM) return;
  let BEAT = 60 / 132;   // durée d'un temps, réglée par le style en cours
  // [note MIDI, durée en temps] ; 0 = silence. Tonalité : sol majeur.
  const VERSE = [
    [[62,1],[71,1],[69,1],[67,1]], [[62,3],[62,.5],[62,.5]], [[62,1],[71,1],[69,1],[67,1]], [[64,4]],
    [[64,1],[72,1],[71,1],[69,1]], [[66,4]], [[74,1],[74,1],[72,1],[69,1]], [[71,4]],
    [[62,1],[71,1],[69,1],[67,1]], [[62,4]], [[62,1],[71,1],[69,1],[67,1]], [[64,4]],
    [[64,1],[72,1],[71,1],[69,1]], [[74,1],[74,1],[74,1],[74,1]], [[76,1],[74,1],[72,1],[69,1]], [[67,2],[74,2]],
  ];
  const VERSE_CH = ['G','G','G','C','C','D','D7','G','G','G','G','C','Am','D7','D7','G'];
  const B1 = [[71,1],[71,1],[71,2]], B3 = [[71,1],[74,1],[67,1.5],[69,.5]], B5 = [[72,1],[72,1],[72,1.5],[72,.5]], B6 = [[72,1],[71,1],[71,1],[71,.5],[71,.5]];
  const CHORUS = [B1, B1, B3, [[71,4]], B5, B6, [[71,1],[69,1],[69,1],[71,1]], [[69,2],[74,2]],
                  B1, B1, B3, [[71,4]], B5, B6, [[74,1],[74,1],[72,1],[69,1]], [[67,4]]];
  const CHORUS_CH = ['G','G','G','G','C','G','A7','D7','G','G','G','G','C','G','D7','G'];
  const CH = { G:[43,[55,59,62]], C:[48,[55,60,64]], D:[50,[54,57,62]], D7:[50,[54,57,60]], A7:[45,[55,57,61]], Am:[45,[57,60,64]] };
  // Ordre : couplet, refrain, refrain (variante plus dense), puis on boucle.
  const SONG = [];
  [[VERSE, VERSE_CH, 0], [CHORUS, CHORUS_CH, 0], [CHORUS, CHORUS_CH, 1]].forEach(([mel, chs, v]) =>
    mel.forEach((bar, i) => SONG.push({ bar, ch: chs[i], v })));

  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  let ctx = null, out = null, on = false, timer = null, barIdx = 0, nextBar = 0;

  function env(node, t, peak, dec) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec); node.connect(g); g.connect(out); return g;
  }
  function osc(type, f, t, dur) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + dur + 0.05); return o; }
  // Clochette : fondamentale + partiels inharmoniques qui s'éteignent vite.
  function bell(m, t, d, v = 1) {
    const f = mtof(m + 12);
    env(osc('sine', f, t, 1.4), t, 0.09 * v, Math.min(1.4, 0.5 + d * BEAT));
    env(osc('sine', f * 2.76, t, 0.5), t, 0.03 * v, 0.45);
    env(osc('sine', f * 5.4, t, 0.25), t, 0.012 * v, 0.22);
    env(osc('triangle', mtof(m), t, d * BEAT), t, 0.035 * v, Math.max(0.15, d * BEAT * 0.9));
  }
  // Grelots de traîneau : bruit filtré très aigu, en rafale courte.
  function sleigh(t, v) {
    const n = NM.sfx._n; if (!n) return;
    for (let k = 0; k < 3; k++) {
      const s = ctx.createBufferSource(); s.buffer = n; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 7500 + k * 1300; f.Q.value = 6;
      const g = ctx.createGain(), tt = t + k * 0.012; g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.05 * v, tt + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.09);
      s.connect(f); f.connect(g); g.connect(out); s.start(tt, Math.random() * 0.5); s.stop(tt + 0.12);
    }
  }
  function bass(m, t, d) { const o = osc('triangle', mtof(m), t, d); env(o, t, 0.16, d * 0.9); }
  function chord(ns, t, d, v) { ns.forEach(m => { const o = osc('sine', mtof(m), t, d); env(o, t, 0.022 * v, d); }); }

  /* ---------- briques communes aux styles ---------- */
  // Note filtrée : oscillateur -> filtre passe-bas -> enveloppe.
  function fnote(type, f, t, d, v, cut, dest) {
    const o = osc(type, f, t, d), lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = cut; lp.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.setValueAtTime(v, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(lp); lp.connect(g); g.connect(dest || out); return o;
  }
  function hit(t, dur, v, type, freq, q) {                       // percussion en bruit filtré
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = NM.sfx._n; f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
  }
  function kick(t, v) { const o = osc('sine', 150, t, 0.2); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); env(o, t, v, 0.2); }
  function snare(t, v) { hit(t, 0.16, v, 'highpass', 1500); env(osc('triangle', 190, t, 0.1), t, v * 0.7, 0.1); }
  function melody(b, t, fn) { let x = 0; for (const [m, d] of b.bar) { if (m) fn(m, t + x * BEAT, d * BEAT, x); x += d; } }
  // Saturation du rock, créée une fois par bus de sortie.
  function drive() {
    if (out._drive) return out._drive;
    const pre = ctx.createGain(), ws = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), post = ctx.createGain(), n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * 6);
    pre.gain.value = 1.6; ws.curve = c; ws.oversample = '2x'; lp.type = 'lowpass'; lp.frequency.value = 3400; post.gain.value = 0.1;
    pre.connect(ws); ws.connect(lp); lp.connect(post); post.connect(out); return (out._drive = pre);
  }
  /* Le pet musical : dent de scie grave qui « claque » (gain haché irrégulièrement), souffle filtré, et hauteur qui s'affaisse sur la fin.
     f = hauteur jouée ; mou = affaissement final (1 = aucun). */
  function prout(f, t, d, v, mou, dest) {
    dest = dest || out; d = Math.max(0.12, d);
    const o = osc('sawtooth', f * 1.12, t, d), bp = ctx.createBiquadFilter(), flap = ctx.createGain(), g = ctx.createGain();
    o.frequency.exponentialRampToValueAtTime(f, t + 0.035); o.frequency.setValueAtTime(f, t + d * 0.6); o.frequency.exponentialRampToValueAtTime(f * mou, t + d);
    bp.type = 'lowpass'; bp.Q.value = 5; bp.frequency.setValueAtTime(420, t); bp.frequency.linearRampToValueAtTime(1050, t + d * 0.35); bp.frequency.linearRampToValueAtTime(380, t + d);
    flap.gain.setValueAtTime(1, t);
    for (let x = 0.03, r = 0.026; x < d; x += r) { r = (0.022 + 0.018 * x / d) * (0.75 + Math.random() * 0.5); flap.gain.setValueAtTime(0.18 + Math.random() * 0.2, t + x); flap.gain.linearRampToValueAtTime(1, t + x + r * 0.45); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.setValueAtTime(v, t + d * 0.72); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const s = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain(); s.buffer = NM.sfx._n; s.loop = true; nf.type = 'bandpass'; nf.frequency.value = 650; nf.Q.value = 0.9; ng.gain.value = 0.45;
    o.connect(bp); bp.connect(flap); s.connect(nf); nf.connect(ng); ng.connect(flap); flap.connect(g); g.connect(dest); s.start(t); s.stop(t + d + 0.05);
  }

  /* ---------- styles : { nom, bpm, vol, bar(mesure, début) } ---------- */
  const STYLES = {
    cloches: { nom: 'Cloches', bpm: 132, vol: 1, bar(b, t) {
      const [root, notes] = CH[b.ch];
      melody(b, t, (m, tt, d, x) => bell(m, tt, d / BEAT, x === 0 ? 1.1 : 1));
      for (let k = 0; k < 4; k++) {                                      // basse oum-pa + accords
        const tk = t + k * BEAT;
        if (k % 2 === 0) bass(k === 0 ? root : root + 7, tk, BEAT * 0.9);
        else chord(notes, tk, BEAT * 0.6, 1);
      }
      for (let k = 0; k < 8; k++) if (b.v || k % 2 === 0) sleigh(t + k * BEAT / 2, k % 2 ? 0.5 : 1);   // grelots
    } },
    '8bits': { nom: '8-bits', bpm: 150, vol: 0.6, bar(b, t) {
      const [root, notes] = CH[b.ch], s = BEAT / 4;
      melody(b, t, (m, tt, d) => { fnote('square', mtof(m + 12), tt, d * 0.88, 0.07, 9000); if (b.v) fnote('square', mtof(m + 7), tt, d * 0.5, 0.02, 9000); });
      for (let k = 0; k < 16; k++) fnote('square', mtof(notes[k % 3] + (k % 6 > 2 ? 12 : 0)), t + k * s, s * 0.8, 0.018, 7000);   // arpège de console
      for (let k = 0; k < 8; k++) fnote('triangle', mtof(root + (k % 2 ? 12 : 0)), t + k * BEAT / 2, BEAT * 0.42, 0.17, 5000);
      for (let k = 0; k < 4; k++) { hit(t + k * BEAT, k % 2 ? 0.09 : 0.04, k % 2 ? 0.09 : 0.06, 'highpass', k % 2 ? 2500 : 900); hit(t + (k + 0.5) * BEAT, 0.025, 0.045, 'highpass', 8000); }
    } },
    rock: { nom: 'Rock énergique', bpm: 168, vol: 0.65, bar(b, t) {
      const [root] = CH[b.ch], dv = drive(), h = BEAT / 2;
      melody(b, t, (m, tt, d) => { fnote('sawtooth', mtof(m + 12), tt, d * 0.95, 0.075, 4200); fnote('square', mtof(m + 12) * 1.006, tt, d * 0.95, 0.04, 3600); });
      for (let k = 0; k < 8; k++) {                                      // accords de puissance à la croche
        const tk = t + k * h, len = k % 4 === 3 ? h * 0.9 : h * 0.6;
        [root, root + 7, root + 12].forEach(n => fnote('sawtooth', mtof(n), tk, len, 0.2, 2600, dv));
        fnote('sawtooth', mtof(root - 12), tk, h * 0.85, 0.11, 700);
        hit(tk, 0.05, 0.05, 'highpass', 8500);
      }
      [0, 1.5, 2, b.v ? 3.5 : 2].forEach((k, i) => { if (i < 3 || b.v) kick(t + k * BEAT, 0.34); }); snare(t + BEAT, 0.16); snare(t + 3 * BEAT, 0.16);
      if (b.first) hit(t, 1.1, 0.12, 'highpass', 5000);                   // cymbale au début de chaque partie
    } },
    jazz: { nom: 'Jazz', bpm: 138, vol: 0.5, bar(b, t) {
      const [root, notes] = CH[b.ch], sw = x => (Math.abs(x % 1 - 0.5) < 0.01 ? Math.floor(x) + 0.66 : x) * BEAT;   // croches ternaires
      let x = 0; for (const [m, d] of b.bar) { if (m) { const t0 = sw(x), o = fnote('sawtooth', mtof(m), t + t0, Math.max(0.12, sw(x + d) - t0) * 0.92, 0.1, 1500); const f = mtof(m); o.frequency.setValueAtTime(f * 0.965, t + t0); o.frequency.linearRampToValueAtTime(f, t + t0 + 0.05); } x += d; }
      [root, root + 4 - (b.ch === 'Am' ? 1 : 0), root + 7, root + 9].forEach((n, k) => fnote('triangle', mtof(n - (n > 50 ? 12 : 0)), t + k * BEAT, BEAT * 0.85, 0.24, 900));   // contrebasse en marche
      [0.66, 2.66].forEach(k => notes.concat(notes[0] + 14).forEach(n => env(osc('triangle', mtof(n), t + k * BEAT, 0.3), t + k * BEAT, 0.035, 0.3)));
      [0, 1, 1.66, 2, 3, 3.66].forEach(k => hit(t + k * BEAT, 0.09, 0.05, 'highpass', 7000)); [1, 3].forEach(k => hit(t + k * BEAT, 0.12, 0.04, 'bandpass', 2600));
    } },
    boite: { nom: 'Boîte à musique', bpm: 96, vol: 1.25, bar(b, t) {
      const [root, notes] = CH[b.ch], tine = (m, tt, v) => { const f = mtof(m); env(osc('sine', f, tt, 1.6), tt, 0.1 * v, 1.6); env(osc('sine', f * 4.02, tt, 0.3), tt, 0.022 * v, 0.28); hit(tt, 0.012, 0.012 * v, 'highpass', 5000); };
      melody(b, t, (m, tt) => tine(m + 12, tt + Math.random() * 0.012, 1));
      [root + 24, notes[1] + 12, notes[2] + 12, notes[1] + 12, notes[0] + 12, notes[1] + 12, notes[2] + 12, notes[1] + 12].forEach((m, k) => tine(m, t + k * BEAT / 2 + Math.random() * 0.014, 0.3));
    } },
    disco: { nom: 'Disco', bpm: 124, vol: 0.75, bar(b, t) {
      const [root, notes] = CH[b.ch], h = BEAT / 2;
      melody(b, t, (m, tt, d) => { [-6, 6].forEach(c => { fnote('sawtooth', mtof(m + 12) * Math.pow(2, c / 1200), tt, d * 0.9, 0.05, 3800); }); if (b.v) bell(m + 12, tt, 0.5, 0.4); });
      for (let k = 0; k < 4; k++) { const tk = t + k * BEAT; kick(tk, 0.36); hit(tk + h, 0.1, 0.07, 'highpass', 7500); if (k % 2) { hit(tk, 0.13, 0.13, 'bandpass', 1500); } notes.forEach(n => fnote('sawtooth', mtof(n + 12), tk + h, h * 0.55, 0.016, 2600)); }
      for (let k = 0; k < 8; k++) fnote('sawtooth', mtof(root - 12 + (k % 2 ? 12 : 0)), t + k * h, h * 0.8, 0.14, 750);   // basse à l'octave
    } },
    prout: { nom: 'Back-office', bpm: 112, vol: 0.8, cache: true, bar(b, t) {
      const [root] = CH[b.ch];
      melody(b, t, (m, tt, d) => prout(mtof(m - 12), tt, d * (d > BEAT * 1.6 ? 0.95 : 0.82), 0.2, d > BEAT * 1.6 ? 0.6 : 0.94));
      [0, 2].forEach(k => prout(mtof(root - 12 + (k ? 7 : 0)), t + k * BEAT, BEAT * 0.55, 0.13, 0.85));                  // tuba... si on veut
      [1, 3].forEach(k => hit(t + k * BEAT, 0.03, 0.05, 'bandpass', 1800, 3));                                             // agrafeuse
      if (b.last) prout(62, t + 3 * BEAT, BEAT * 0.95, 0.26, 0.55);                                                      // conclusion
    } },
  };
  const PAR_CHAPITRE = { '01-tennis': 'disco', '02-atelier': '8bits', '03-emballage': 'boite', '04-quiz': 'jazz', '05-rennes': 'cloches', '06-bataille': 'rock' };
  const chapitre = (location.pathname.match(/levels\/([^/]+)/) || [])[1];
  let forced = null, cur = null;
  function wanted() {
    if (forced) return forced; const s = NM.settings().styleMusique;
    return STYLES[s] && !STYLES[s].cache ? s : (PAR_CHAPITRE[chapitre] || 'cloches');
  }
  SONG.forEach((b, i) => { b.first = i % 16 === 0; b.last = i % 16 === 15; });
  function playBar(b, t) { STYLES[cur].bar(b, t); }
  function setCur(id) { cur = id; BEAT = 60 / STYLES[id].bpm; }
  const level = d => 0.45 * STYLES[cur].vol * (d ? 0.4 : 1);
  function newBus() { out = ctx.createGain(); out.gain.value = 0; out.connect(NM.sfx._mus || NM.sfx._g); }
  // Changement de style en direct : l'ancien bus s'éteint, un nouveau démarre au début de la partie en cours.
  function swap() {
    if (wanted() === cur) return;
    if (!on) { cur = null; return; }
    const old = out, t = ctx.currentTime;
    old.gain.cancelScheduledValues(t); old.gain.setTargetAtTime(0, t, 0.04); setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 400);
    setCur(wanted()); newBus(); out.gain.setTargetAtTime(level(ducked), t, 0.05);
    barIdx = 16; nextBar = t + 0.12;   // on repart sur le refrain, le plus reconnaissable
  }
  let ducked = false;
  function tick() {
    if (!ctx || ctx.state !== 'running' || !on) return;
    if (nextBar < ctx.currentTime - 0.1) nextBar = ctx.currentTime + 0.05;
    while (nextBar < ctx.currentTime + 0.3) { playBar(SONG[barIdx], nextBar); nextBar += 4 * BEAT; barIdx = (barIdx + 1) % SONG.length; }
  }
  function enabled() { return NM.load().music !== false; }
  function start() {
    if (on || !enabled()) return;
    ctx = NM.sfx.ctx(); if (!ctx) return;
    if (cur !== wanted()) { setCur(wanted()); if (out) { try { out.disconnect(); } catch (e) {} } out = null; }
    if (!out) newBus();
    on = true; nextBar = ctx.currentTime + 0.1; barIdx = 0;
    out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(level(ducked), ctx.currentTime, 0.4);
    if (!timer) timer = setInterval(tick, 40);
  }
  function stop() {
    if (!on) return; on = false;
    if (out && ctx) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.2); }
  }
  window.NM_MUSIC = {
    start, stop,
    isOn: () => on,
    enabled,
    setEnabled(v) { NM.save({ music: !!v }); v ? start() : stop(); },
    toggle() { this.setEnabled(!enabled()); return enabled(); },
    styles: () => Object.keys(STYLES).filter(k => !STYLES[k].cache).map(k => [k, STYLES[k].nom]),
    style: () => cur || wanted(),
    /* Impose un style (même caché) quel que soit le réglage ; force(null) rend la main au réglage. */
    force(id) { forced = STYLES[id] ? id : null; swap(); },
    /* Un seul prout, en effet sonore. */
    prout(f = 110, d = 0.35, v = 0.3) { const c = NM.sfx.ctx(); if (!c) return; ctx = c; prout(f, c.currentTime + 0.01, d, v, 0.7, NM.sfx._g); },
    /* Rendu hors ligne (tests / export) : joue les n premières mesures dans un OfflineAudioContext. */
    _offline(octx, bars, style, from = 0) {
      const prev = [ctx, out, cur, BEAT]; ctx = octx; setCur(style || 'cloches'); out = octx.createGain(); out.gain.value = 0.55 * STYLES[cur].vol; out.connect(octx.destination);
      if (!NM.sfx._n) { const b = octx.createBuffer(1, octx.sampleRate, octx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NM.sfx._n = b; }
      let t = 0.05; for (let i = 0; i < bars; i++) { playBar(SONG[(from + i) % SONG.length], t); t += 4 * BEAT; }
      [ctx, out, cur, BEAT] = prev; return t;
    },
    duck(v) { ducked = !!v; if (out && ctx && on) out.gain.setTargetAtTime(level(ducked), ctx.currentTime, 0.2); },   // baisse pendant une pause ou un dialogue
  };
  // Démarre au premier geste (exigence des navigateurs), et s'arrête quand l'onglet est caché.
  addEventListener('nm:settings', e => { if (e.detail && e.detail.key === 'styleMusique') swap(); });
  const go = () => start();
  addEventListener('pointerdown', go, { once: true });
  addEventListener('keydown', go, { once: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (enabled()) start(); });
})();
