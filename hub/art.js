/* Illustrations SVG du hub : portraits, icônes de chapitres, village. */
(function () {
  'use strict';
  const SKIN = '#f3c9a5';
  const svg = (inner, vb) => '<svg viewBox="' + (vb || '0 0 96 96') + '" aria-hidden="true" focusable="false">' + inner + '</svg>';
  const eyes = (c) => '<circle cx="40" cy="52" r="2.6" fill="' + (c || '#16294a') + '"/><circle cx="56" cy="52" r="2.6" fill="' + (c || '#16294a') + '"/>';
  const face = '<circle cx="48" cy="54" r="21" fill="' + SKIN + '"/>';
  const PORTRAITS = {
    noel: svg('<rect width="96" height="96" fill="#16294a"/>' + face + eyes() +
      '<path d="M24 56 Q26 92 48 92 Q70 92 72 56 Q64 70 48 66 Q32 70 24 56Z" fill="#fff"/><ellipse cx="42" cy="61" rx="7" ry="4" fill="#fff"/><ellipse cx="54" cy="61" rx="7" ry="4" fill="#fff"/><circle cx="48" cy="57" r="4" fill="#e9857f"/>' +
      '<path d="M24 44 Q48 -4 72 44Z" fill="#d7263d"/><rect x="22" y="38" width="52" height="11" rx="5" fill="#fff"/><circle cx="48" cy="11" r="6" fill="#fff"/>'),
    fouettard: svg('<rect width="96" height="96" fill="#16294a"/><path d="M14 96 Q20 78 48 80 Q76 78 82 96Z" fill="#5a3a24"/>' + face + eyes() +
      '<path d="M44 46 L36 48M52 46 L60 48" stroke="#1a1410" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M26 56 Q28 90 48 90 Q68 90 70 56 Q62 68 48 64 Q34 68 26 56Z" fill="#1a1410"/><ellipse cx="48" cy="60" rx="10" ry="3.5" fill="#1a1410"/><path d="M42 68 Q48 72 54 68" stroke="#f3c9a5" stroke-width="2" fill="none"/>' +
      '<path d="M27 42 Q48 6 69 42Z" fill="#1a1410"/><rect x="18" y="38" width="60" height="9" rx="4" fill="#3a2616"/><rect x="31" y="36" width="34" height="5" fill="#8a5a3b"/>'),
    mere: svg('<rect width="96" height="96" fill="#16294a"/><path d="M14 96 Q18 80 48 80 Q78 80 82 96Z" fill="#d7263d"/><path d="M34 90 L62 90 L58 80 L38 80Z" fill="#fff"/>' + '<circle cx="48" cy="22" r="9" fill="#e6e9f0"/>' + face + eyes() +
      '<path d="M22 54 Q20 24 48 26 Q76 24 74 54 Q70 38 48 36 Q26 38 22 54Z" fill="#e6e9f0"/><path d="M26 32 Q48 6 70 32 Q48 24 26 32Z" fill="#d7263d"/>' +
      '<circle cx="40" cy="52" r="7" fill="none" stroke="#f4c95d" stroke-width="2"/><circle cx="56" cy="52" r="7" fill="none" stroke="#f4c95d" stroke-width="2"/><path d="M33 52H29M63 52H67M47 52H49" stroke="#f4c95d" stroke-width="2"/><path d="M42 65 Q48 70 54 65" stroke="#b5563f" stroke-width="2.5" fill="none" stroke-linecap="round"/>'),
    lutin: svg('<rect width="96" height="96" fill="#16294a"/><path d="M14 96 Q18 80 48 80 Q78 80 82 96Z" fill="#1f7a4d"/><path d="M26 54 L10 46 L28 62Z M70 54 L86 46 L68 62Z" fill="' + SKIN + '"/>' + face + eyes() +
      '<path d="M42 64 Q48 71 54 64" stroke="#b5563f" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="36" cy="60" r="3.5" fill="#f0a6a0" opacity=".7"/><circle cx="60" cy="60" r="3.5" fill="#f0a6a0" opacity=".7"/>' +
      '<path d="M26 44 Q40 10 80 8 Q60 20 70 44Z" fill="#1f7a4d"/><rect x="24" y="38" width="48" height="9" rx="4" fill="#d7263d"/><circle cx="80" cy="9" r="5" fill="#f4c95d"/>'),
    archiviste: svg('<rect width="96" height="96" fill="#16294a"/><path d="M14 96 Q18 80 48 80 Q78 80 82 96Z" fill="#2f5da8"/><rect x="30" y="76" width="36" height="20" rx="3" fill="#f6e7c1" stroke="#8a5a3b" stroke-width="2"/><path d="M36 83H60M36 88H54" stroke="#8a5a3b" stroke-width="2"/>' +
      '<path d="M26 54 L12 48 L28 62Z M70 54 L84 48 L68 62Z" fill="' + SKIN + '"/>' + face + eyes() +
      '<circle cx="40" cy="52" r="8" fill="#ffffff22" stroke="#f4c95d" stroke-width="2.5"/><circle cx="56" cy="52" r="8" fill="#ffffff22" stroke="#f4c95d" stroke-width="2.5"/><path d="M48 52H48" stroke="#f4c95d" stroke-width="2"/><path d="M43 66 Q48 68 53 66" stroke="#b5563f" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M24 44 Q34 -6 72 10 Q66 24 72 44Z" fill="#2f5da8"/><rect x="22" y="38" width="52" height="9" rx="4" fill="#9ec5ff"/>'),
    rodolphe: svg('<rect width="96" height="96" fill="#16294a"/><path d="M30 34 L18 12 M18 12 L10 16 M18 12 L22 4 M66 34 L78 12 M78 12 L86 16 M78 12 L74 4" stroke="#c9a37a" stroke-width="5" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="22" cy="42" rx="9" ry="5" fill="#6d4630" transform="rotate(-25 22 42)"/><ellipse cx="74" cy="42" rx="9" ry="5" fill="#6d4630" transform="rotate(25 74 42)"/>' +
      '<ellipse cx="48" cy="54" rx="24" ry="28" fill="#8a5a3b"/><ellipse cx="48" cy="68" rx="14" ry="11" fill="#c9a37a"/>' + eyes('#0d1b2e') +
      '<circle cx="48" cy="64" r="10" fill="#ff9d6e" opacity=".45"/><circle cx="48" cy="64" r="7" fill="#d7263d"/><circle cx="45.5" cy="61.5" r="2" fill="#ff9aa8"/>')
  };
  const ICON_BG = '<rect width="96" height="96" fill="#16294a"/>';
  const ICONS = {
    1: svg(ICON_BG + '<rect x="14" y="18" width="68" height="60" rx="3" fill="#2f5da8"/><rect x="18" y="22" width="60" height="52" fill="none" stroke="#f5f7fb" stroke-width="2"/><path d="M48 22V74M18 48H78" stroke="#f5f7fb" stroke-width="2"/><rect x="45" y="22" width="6" height="52" fill="#ffffff55"/><circle cx="62" cy="36" r="5" fill="#f4c95d"/><path d="M26 66 L36 54" stroke="#8a5a3b" stroke-width="3" stroke-linecap="round"/><ellipse cx="38" cy="51" rx="6" ry="8" fill="none" stroke="#d7263d" stroke-width="2.5" transform="rotate(35 38 51)"/><path d="M10 80 Q48 70 86 80V96H10Z" fill="#f5f7fb"/>'),
    2: svg(ICON_BG + '<rect x="58" y="14" width="10" height="22" fill="#5b3a26"/><circle class="smoke" cx="63" cy="12" r="5" fill="#a9b8cf" opacity=".6"/><rect x="16" y="38" width="64" height="44" fill="#8a5a3b"/><path d="M10 40 L48 14 L86 40Z" fill="#5b3a26"/><path d="M10 40 L48 14 L86 40" stroke="#f5f7fb" stroke-width="5" fill="none" stroke-linejoin="round"/><rect x="40" y="56" width="16" height="26" fill="#3a2616"/><rect x="22" y="48" width="12" height="12" fill="#f4c95d"/><rect x="62" y="48" width="12" height="12" fill="#f4c95d"/><rect x="18" y="70" width="14" height="12" fill="#d7263d"/><rect x="24" y="70" width="2.5" height="12" fill="#f4c95d"/><rect x="64" y="72" width="14" height="10" fill="#1f7a4d"/><path d="M8 84 Q48 76 88 84V96H8Z" fill="#f5f7fb"/>'),
    3: svg(ICON_BG + '<rect x="10" y="60" width="76" height="10" rx="3" fill="#8a5a3b"/><rect x="16" y="70" width="6" height="20" fill="#5b3a26"/><rect x="74" y="70" width="6" height="20" fill="#5b3a26"/><rect x="18" y="40" width="30" height="20" fill="#d7263d"/><rect x="31" y="40" width="4" height="20" fill="#f4c95d"/><path d="M33 40 Q24 28 31 32Q33 38 33 40Q42 28 35 32" fill="none" stroke="#f4c95d" stroke-width="3"/><rect x="56" y="32" width="26" height="28" rx="4" fill="#f5f7fb"/><ellipse cx="69" cy="32" rx="13" ry="5" fill="#d7263d"/><rect x="56" y="44" width="26" height="6" fill="#f4c95d"/>'),
    4: svg(ICON_BG + '<rect x="12" y="62" width="72" height="8" fill="#8a5a3b"/><rect x="26" y="20" width="44" height="46" rx="5" fill="#5f7896" stroke="#a9b8cf" stroke-width="3"/><rect x="32" y="26" width="32" height="34" rx="3" fill="#44607f"/><circle cx="48" cy="43" r="9" fill="#a9b8cf" stroke="#f4c95d" stroke-width="3"/><path d="M48 43 L53 38" stroke="#0d1b2e" stroke-width="2.5"/><rect x="60" y="48" width="4" height="8" fill="#f4c95d"/><rect x="62" y="54" width="22" height="12" rx="3" fill="#f6e7c1" stroke="#8a5a3b" stroke-width="1.5" transform="rotate(-8 73 60)"/><circle cx="20" cy="56" r="5" fill="none" stroke="#f4c95d" stroke-width="2"/><circle cx="30" cy="56" r="5" fill="none" stroke="#f4c95d" stroke-width="2"/>'),
    5: svg(ICON_BG + '<circle cx="76" cy="20" r="7" fill="#f5f7fb"/><path d="M6 80 L24 34 L42 80Z" fill="#1f7a4d"/><path d="M10 80 L24 44 L38 80Z" fill="#2a9a63"/><path d="M52 84 L74 24 L96 84Z" fill="#1f7a4d"/><path d="M58 84 L74 38 L90 84Z" fill="#2a9a63"/><path d="M20 62Q24 56 28 62M70 56Q74 50 78 56" stroke="#f5f7fb" stroke-width="3" fill="none"/><path d="M0 80 Q48 70 96 80V96H0Z" fill="#f5f7fb"/><circle cx="12" cy="88" r="2" fill="#a9b8cf"/><circle cx="20" cy="85" r="2" fill="#a9b8cf"/><circle cx="46" cy="58" r="14" fill="#d7263d" opacity=".25"/><circle cx="46" cy="58" r="8" fill="#d7263d"/><circle cx="43.5" cy="55.5" r="2.4" fill="#ff9aa8"/>'),
    6: svg(ICON_BG + '<circle cx="78" cy="18" r="7" fill="#f5f7fb"/><path d="M0 70 Q30 54 56 64 T96 58V96H0Z" fill="#dfe7f3"/><path d="M0 82 Q40 70 96 80V96H0Z" fill="#f5f7fb"/><rect x="52" y="44" width="36" height="26" rx="4" fill="#f5f7fb"/><path d="M52 52H88M52 60H88" stroke="#c3d0e4" stroke-width="2"/><path d="M60 44V38H68V44M74 44V38H82V44" fill="#f5f7fb" stroke="#c3d0e4" stroke-width="2"/><path d="M62 38 Q72 14 86 10 Q78 22 80 38Z" fill="#1f7a4d"/><rect x="60" y="34" width="22" height="6" rx="3" fill="#d7263d"/><circle cx="87" cy="10" r="4" fill="#f4c95d"/><circle cx="71" cy="42" r="2.2" fill="#16294a"/><circle cx="77" cy="42" r="2.2" fill="#16294a"/><path d="M18 58 H30 L34 70 H14Z" fill="#8a5a3b"/><circle cx="22" cy="54" r="9" fill="#f3c9a5"/><path d="M13 52 Q22 36 32 52Z" fill="#d7263d"/><rect x="12" y="50" width="20" height="5" rx="2.5" fill="#fff"/><circle cx="22" cy="35" r="4" fill="#fff"/><g fill="#fff" stroke="#a9b8cf" stroke-width="1.5"><circle cx="40" cy="44" r="6"/><circle cx="28" cy="70" r="4.5"/></g><path d="M34 46 Q36 45 38 44M24 48 Q26 47 30 46" stroke="#a9b8cf" stroke-width="1.5" fill="none" stroke-dasharray="2 3"/><circle cx="12" cy="20" r="1.6" fill="#fff"/><circle cx="40" cy="14" r="1.4" fill="#fff"/>'),
    7: svg(ICON_BG + '<path d="M48 8 L51 16 L60 16 L53 21 L56 30 L48 24 L40 30 L43 21 L36 16 L45 16Z" fill="#f4c95d"/><path d="M6 78 L50 66 L90 40 L96 96 L6 96Z" fill="#f5f7fb"/><g transform="rotate(-24 52 52)"><path d="M28 50 H62 Q68 50 66 42 L62 40 L60 56 H34Z" fill="#d7263d"/><path d="M26 62 H70 Q76 62 76 56" stroke="#f4c95d" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M34 56V62M58 56V62" stroke="#f4c95d" stroke-width="3"/><rect x="38" y="40" width="14" height="12" fill="#1f7a4d"/></g><circle cx="16" cy="40" r="1.8" fill="#fff"/><circle cx="82" cy="24" r="1.6" fill="#fff"/><circle cx="26" cy="22" r="1.4" fill="#fff"/>'),
    ville: svg(ICON_BG + '<circle cx="74" cy="20" r="9" fill="#f5f7fb"/><g fill="#0d1b2e"><rect x="8" y="58" width="20" height="38"/><rect x="30" y="68" width="22" height="28"/><rect x="54" y="52" width="16" height="44"/><rect x="72" y="64" width="20" height="32"/></g><g fill="#f4c95d"><rect x="12" y="64" width="4" height="5"/><rect x="20" y="72" width="4" height="5"/><rect x="36" y="74" width="4" height="5"/><rect x="58" y="60" width="4" height="5"/><rect x="78" y="72" width="4" height="5"/></g><g transform="translate(10 18)"><path d="M10 30 H38 Q44 30 42 22 L38 20 L36 34 H14Z" fill="#d7263d"/><path d="M8 38 H44" stroke="#f4c95d" stroke-width="3" stroke-linecap="round"/></g><circle cx="30" cy="10" r="1.5" fill="#fff"/><circle cx="56" cy="22" r="1.5" fill="#fff"/>')
  };
  function star(full, size) {
    return '<svg class="star" width="' + (size || 18) + '" height="' + (size || 18) + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6 5.7 21.4l1.5-7.1L1.8 9.4 9 8.6z" fill="' + (full ? '#f4c95d' : 'none') + '" stroke="#f4c95d" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  }
  const lock = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="#a9b8cf"/><path d="M8 11V8a4 4 0 018 0v3" stroke="#a9b8cf" stroke-width="2.4" fill="none"/></svg>';
  const check = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* village du Pôle Nord (viewBox 1600x500, bas de l'écran) */
  function house(x, b, w, h, rc, smoke) {
    const t = b - h;
    let s = '';
    if (smoke) s += '<rect x="' + (x + w * .7) + '" y="' + (t - h * .75) + '" width="16" height="' + (h * .6) + '" fill="#5b3a26"/>' +
      [0, 1, 2].map(i => '<circle class="smoke" style="animation-delay:' + (i * 2) + 's" cx="' + (x + w * .7 + 8) + '" cy="' + (t - h * .8) + '" r="9" fill="#a9b8cf"/>').join('');
    s += '<rect x="' + x + '" y="' + t + '" width="' + w + '" height="' + h + '" fill="#8a5a3b"/>' +
      '<path d="M' + x + ' ' + (t + h * .35) + 'H' + (x + w) + 'M' + x + ' ' + (t + h * .7) + 'H' + (x + w) + '" stroke="#6d4630" stroke-width="2"/>' +
      '<polygon points="' + (x - 10) + ',' + t + ' ' + (x + w / 2) + ',' + (t - h * .62) + ' ' + (x + w + 10) + ',' + t + '" fill="' + rc + '"/>' +
      '<polyline points="' + (x - 10) + ',' + t + ' ' + (x + w / 2) + ',' + (t - h * .62) + ' ' + (x + w + 10) + ',' + t + '" fill="none" stroke="#f5f7fb" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<rect x="' + (x + w * .12) + '" y="' + (t + h * .28) + '" width="' + (w * .22) + '" height="' + (h * .26) + '" fill="#f4c95d"/>' +
      '<rect x="' + (x + w * .66) + '" y="' + (t + h * .28) + '" width="' + (w * .22) + '" height="' + (h * .26) + '" fill="#f4c95d"/>' +
      '<rect x="' + (x + w * .42) + '" y="' + (t + h * .5) + '" width="' + (w * .16) + '" height="' + (h * .5) + '" fill="#3a2616"/>';
    return s;
  }
  function tree(x, b, h, deco) {
    let s = '<rect x="' + (x - 6) + '" y="' + (b - 14) + '" width="12" height="16" fill="#5b3a26"/>';
    for (let i = 0; i < 4; i++) {
      const y = b - 10 - i * h * .24, w = h * (.36 - i * .07);
      s += '<polygon points="' + (x - w) + ',' + y + ' ' + x + ',' + (y - h * .34) + ' ' + (x + w) + ',' + y + '" fill="' + (i % 2 ? '#2a9a63' : '#1f7a4d') + '"/>';
      s += '<path d="M' + (x - w * .8) + ' ' + (y - 4) + ' Q' + x + ' ' + (y - h * .1) + ' ' + (x + w * .8) + ' ' + (y - 4) + '" stroke="#f5f7fb" stroke-width="3" fill="none" opacity=".9"/>';
      if (deco) for (let k = 0; k < 3; k++) s += '<circle cx="' + (x - w * .5 + k * w * .5) + '" cy="' + (y - 6 - (k % 2) * 8) + '" r="4" fill="' + ['#d7263d', '#f4c95d', '#d7263d'][k] + '"/>';
    }
    return s + '<polygon points="' + x + ',' + (b - h - 12) + ' ' + (x + 7) + ',' + (b - h + 4) + ' ' + (x - 7) + ',' + (b - h + 4) + '" fill="#f4c95d"/>';
  }
  function villageSVG() {
    let s = '<path d="M0 300Q300 220 600 290T1200 270T1600 300V500H0Z" fill="#c3d0e4"/><path d="M0 360Q400 300 800 360T1600 340V500H0Z" fill="#dfe7f3"/>';
    // court de tennis (extrême gauche)
    s += '<polygon points="30,424 330,424 296,386 64,386" fill="#6e8fb8"/><polygon points="40,420 320,420 290,390 70,390" fill="none" stroke="#f5f7fb" stroke-width="2"/><path d="M180 390V420" stroke="#f5f7fb" stroke-width="2"/><rect x="176" y="378" width="8" height="30" fill="#f5f7fb" opacity=".5"/>';
    s += house(380, 430, 120, 90, '#a8321f', true) + house(1010, 430, 110, 80, '#7a2b1c', true);
    s += tree(560, 436, 160, true);
    s += house(660, 440, 260, 150, '#a8321f', false);
    // grande cheminée de l'atelier
    s += '<rect x="840" y="256" width="30" height="80" fill="#5b3a26"/><rect x="835" y="250" width="40" height="10" fill="#f5f7fb"/>' +
      [0, 1, 2, 3].map(i => '<circle class="smoke" style="animation-delay:' + (i * 1.5) + 's" cx="855" cy="244" r="12" fill="#a9b8cf"/>').join('');
    s += house(1160, 432, 130, 100, '#7a2b1c', false) + house(1320, 432, 90, 70, '#a8321f', true);
    s += '<g transform="translate(1440 400)"><path d="M0 20 H80 Q96 20 92 0 L84 -4 L80 28 H8Z" fill="#d7263d"/><path d="M-6 38 H96" stroke="#f4c95d" stroke-width="6" stroke-linecap="round"/><path d="M10 28V38M70 28V38" stroke="#f4c95d" stroke-width="4"/><rect x="26" y="4" width="26" height="18" fill="#f4c95d" opacity=".9"/></g>';
    s += '<path d="M0 430Q200 408 400 430T800 424T1200 432T1600 420V500H0Z" fill="#f5f7fb"/><path d="M0 470Q300 450 600 472T1200 466T1600 474V500H0Z" fill="#e8eef8"/>';
    return '<svg id="village" viewBox="0 0 1600 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">' + s + '</svg>';
  }
  function garlandSVG() {
    const cols = ['#d7263d', '#f4c95d', '#1f7a4d'];
    let b = '';
    for (let i = 0; i < 12; i++) {
      const x = 40 + i * (1520 / 11), yy = 4 + 24 * Math.sin(((x % 250) / 250) * Math.PI);
      b += '<circle class="bulb" style="animation-delay:' + (i * .37).toFixed(2) + 's" cx="' + x.toFixed(0) + '" cy="' + (yy + 7).toFixed(0) + '" r="7" fill="' + cols[i % 3] + '"/>';
    }
    return '<svg id="garland" viewBox="0 0 1600 64" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 4 Q125 50 250 4 T500 4 T750 4 T1000 4 T1250 4 T1500 4 T1600 4" stroke="#2c4570" stroke-width="3" fill="none"/>' + b + '</svg>';
  }
  window.HubArt = { PORTRAITS, ICONS, star, lock, check, villageSVG, garlandSVG };
})();
