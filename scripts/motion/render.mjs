// node scripts/motion/render.mjs sheet plik.png id[,id…] [fazy] [yaw]   arkusz do sprawdzania
// node scripts/motion/render.mjs thumbs [id,id…]                      miniaturki do public/cw
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { execSync } from 'node:child_process';
const req = createRequire(import.meta.url); let pw; try { pw = req('playwright'); } catch { pw = req(execSync('npm root -g').toString().trim() + '/playwright'); }
const [mode, ...a] = process.argv.slice(2), srv = await createServer({ server: { port: +(process.env.PORT || 5199) }, logLevel: 'error' }); await srv.listen();
const br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1300, height: 900 }, deviceScaleFactor: 1 }); pg.on('console', m => m.type() === 'error' && console.log(m.text())); pg.on('pageerror', e => console.log(e.message));
await pg.goto(`http://localhost:${srv.config.server.port}/scripts/motion/lab.html`); await pg.waitForFunction(() => 'shot' in window);
try {
  if (mode === 'sheet') {
    const has = await pg.evaluate(() => window.has()), ids = a[1].startsWith('/') ? has.filter(i => new RegExp(a[1].slice(1)).test(i)) : a[1].split(',').filter(i => has.includes(i) || console.log('brak ruchu:', i)), ph = (a[2] || '0,key').split(','), size = +(process.env.SIZE || 190), out = [];
    for (const id of ids) for (const p of ph) { const r = await pg.evaluate(([i, t, s, y, x]) => window.shot(i, t, s, x, y, '#24262c'), [id, p === 'key' ? null : +p, size, a[3] === undefined ? undefined : +a[3], process.env.SEX || 'm']); out.push([id, p, r]); }
    await pg.setContent(`<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;width:${Math.floor(1300 / size) * (size + 2)}px">` + out.map(([id, p, r]) => `<div style="width:${size}px;margin:1px;position:relative;font:10px sans-serif;color:#fff"><img src="${r.url}" style="width:${size}px;display:block"><span style="position:absolute;left:2px;top:1px">${id} ${p}</span>${r.miss.some(x => x > .15) ? `<span style="position:absolute;left:2px;bottom:1px;color:#f88">${r.miss}</span>` : ''}</div>`).join(''));
    await pg.screenshot({ path: a[0], fullPage: true });
  } else {
    mkdirSync('public/cw', { recursive: true }); const ids = a[0] ? a[0].split(',') : await pg.evaluate(() => window.ids());
    for (const id of ids) { const r = await pg.evaluate(i => window.shot(i, null, 176), id); writeFileSync(`public/cw/${id}.webp`, Buffer.from(r.url.split(',')[1], 'base64')); }
    console.log('miniaturki:', ids.length);
  }
} finally { await br.close(); await srv.close(); }
