/* Noël Momo - musique de Noël synthétisée (WebAudio), commune au hub et aux chapitres 1 à 5.
   Mélodie : « Jingle Bells » (James Lord Pierpont, 1857), œuvre du domaine public.
   (Les paroles françaises de « Vive le vent » sont protégées : elles ne sont pas utilisées, la musique est instrumentale.)
   Arrangement original : clochettes (glockenspiel) à la mélodie, grelots de traîneau, basse « oum-pa », accords doux.
   Passe par le volume général de NM.sfx : la touche M la coupe avec le reste du son.
   Préférence : NM.load().music === false désactive la musique ; NM_MUSIC.toggle() la bascule. */
(function () {
  'use strict';
  if (!window.NM) return;
  const BPM = 132, BEAT = 60 / BPM;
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

  function playBar(b, t) {
    const [root, notes] = CH[b.ch];
    let x = 0; for (const [m, d] of b.bar) { if (m) bell(m, t + x * BEAT, d, x === 0 ? 1.1 : 1); x += d; }
    for (let k = 0; k < 4; k++) {                                        // basse oum-pa + accords
      const tk = t + k * BEAT;
      if (k % 2 === 0) bass(k === 0 ? root : root + 7, tk, BEAT * 0.9);
      else chord(notes, tk, BEAT * 0.6, 1);
    }
    for (let k = 0; k < 8; k++) if (b.v || k % 2 === 0) sleigh(t + k * BEAT / 2, k % 2 ? 0.5 : 1);   // grelots
  }
  function tick() {
    if (!ctx || ctx.state !== 'running' || !on) return;
    if (nextBar < ctx.currentTime - 0.1) nextBar = ctx.currentTime + 0.05;
    while (nextBar < ctx.currentTime + 0.3) { playBar(SONG[barIdx], nextBar); nextBar += 4 * BEAT; barIdx = (barIdx + 1) % SONG.length; }
  }
  function enabled() { return NM.load().music !== false; }
  function start() {
    if (on || !enabled()) return;
    ctx = NM.sfx.ctx(); if (!ctx) return;
    if (!out) { out = ctx.createGain(); out.gain.value = 0; out.connect(NM.sfx._mus || NM.sfx._g); }
    on = true; nextBar = ctx.currentTime + 0.1; barIdx = 0;
    out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0.45, ctx.currentTime, 0.4);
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
    /* Rendu hors ligne (tests / export) : joue les n premières mesures dans un OfflineAudioContext. */
    _offline(octx, bars) {
      const prev = [ctx, out]; ctx = octx; out = octx.createGain(); out.gain.value = 0.55; out.connect(octx.destination);
      if (!NM.sfx._n) { const b = octx.createBuffer(1, octx.sampleRate, octx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NM.sfx._n = b; }
      let t = 0.05; for (let i = 0; i < bars; i++) { playBar(SONG[i % SONG.length], t); t += 4 * BEAT; }
      [ctx, out] = prev; return t;
    },
    duck(v) { if (out && ctx && on) out.gain.setTargetAtTime(v ? 0.18 : 0.45, ctx.currentTime, 0.2); },   // baisse pendant une pause ou un dialogue
  };
  // Démarre au premier geste (exigence des navigateurs), et s'arrête quand l'onglet est caché.
  const kick = () => start();
  addEventListener('pointerdown', kick, { once: true });
  addEventListener('keydown', kick, { once: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (enabled()) start(); });
})();
