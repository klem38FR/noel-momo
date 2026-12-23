/* Test de fumée : ouvre le hub et chaque chapitre dans Chrome, vérifie l'absence d'erreur JS,
   termine chaque chapitre via le bouton debug et contrôle la progression enregistrée.
   Usage : python3 -m http.server 8790 (à la racine du dépôt), puis
           node tests/smoke.js [http://localhost:8790] */
const path = process.env.PLAYWRIGHT_PATH || '/opt/npm-tools/node_modules/playwright';
const { chromium } = require(path);
const BASE = process.argv[2] || 'http://localhost:8790';
const CH = ['01-tennis', '02-atelier', '03-emballage', '04-quiz', '05-rennes', '06-bataille', '07-tournee'];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  let fail = 0;
  const open = async (url) => {
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await p.goto(BASE + url); await p.waitForTimeout(2500); return { p, errs };
  };
  { const { p, errs } = await open('/index.html'); console.log((errs.length ? 'ÉCHEC' : 'ok   ') + ' hub', errs.join(' | ')); fail += errs.length ? 1 : 0; await p.close(); }
  { const { p, errs } = await open('/levels/02-atelier/index.html?debug=1&level=backoffice');   // niveau caché : entrée, musique, retour
    const r = await p.evaluate(() => { const a = __atelier.level.bonus && NM_MUSIC.style() === 'prout'; __atelier.leaveOffice(); return a && !__atelier.level.bonus && __atelier.state.level === 2 && NM_MUSIC.style() !== 'prout'; });
    const ok = r && !errs.length; console.log((ok ? 'ok   ' : 'ÉCHEC') + ' 02-atelier back-office', errs.join(' | ')); if (!ok) fail++; await p.close(); }
  for (const id of CH) {
    const { p, errs } = await open('/levels/' + id + '/index.html?debug=1');
    const btn = await p.$('#nm-debug-finish');
    if (btn) await btn.click({ force: true });
    const isDone = () => p.evaluate(i => { try { return !!JSON.parse(localStorage.getItem('noel-momo-v1')).done[i]; } catch (e) { return false; } }, id);
    let done = false;
    for (let t = 0; t < 50 && btn && !(done = await isDone()); t++) { const c = await p.$('#scrollBtn.on'); if (c) await c.click().catch(() => {}); await p.waitForTimeout(500); }
    const ok = !errs.length && btn && done;
    console.log((ok ? 'ok   ' : 'ÉCHEC') + ' ' + id, btn ? '' : '(pas de bouton debug)', done ? '' : '(progression non enregistrée)', errs.join(' | '));
    if (!ok) fail++;
    await p.close();
  }
  await b.close(); process.exit(fail ? 1 : 0);
})();
