// final de carrera con la Dirección prendida: velocidad, motivo y duelo por vuelta
import { hasta, alFinde, roto, radio, fps } from './lib.mjs'; import fs from 'node:fs';
export default async (x) => {
  const { p, shot, log, est, abrir } = x, n = process.env.N ?? 'cl', D = +(process.env.D ?? 6); await abrir(); log(await hasta(p, { sprint: false, ses: 'RACE', pista: process.env.PISTA })); await alFinde(p);
  await p.click('.pant-acc .btn-primary'); await p.waitForSelector('.car-antes .btn-primary', { timeout: 60000 }); await p.click('.car-antes .btn-primary'); for (let k = 0; k < 120; k++) { const e = await est(); if (e?.fase === 'running') break; if (e?.dec) await p.click('.car-dec .es-rec, .car-dec li button').catch(() => {}); await p.waitForTimeout(400); }
  await p.evaluate((D) => vivo.loop.jump((e, f) => f.lap >= f.totalLaps - D, 'x', { autopilot: true }), D); await p.waitForFunction(() => !vivo.loop.ui.getState().jumping, null, { timeout: 60000 }); log(JSON.stringify(await est())); if (await p.getAttribute('.car-dir', 'aria-checked') !== 'true') await p.click('.car-dir'); if (!(await est()).juega) await p.click('.car-play');
  const t0 = Date.now(); let k = '', foto = 0; const F = {}; while (Date.now() - t0 < 400e3) {
    const e = await est(); if (!e || e.fin) break; if (e.dec) { await p.click('.car-dec .es-rec, .car-dec li button').catch(() => {}); } else if (!e.juega) { log('parado', e.por); await p.click('.car-play').catch(() => {}); }
    const d = (await p.locator('.car-due').innerText({ timeout: 300 }).catch(() => '-')).replace(/\n+/g, ' '), q = `${e.lap} ${e.vel}x ${e.why}`; if (q !== k && !(/\d\.\d\dx|\d\.\d{3,}x/.test(q))) { k = q; log(((Date.now() - t0) / 1000).toFixed(0) + 's', q, JSON.stringify(e.pos), '·', d); }
    if (!F[e.lap]) { F[e.lap] = 1; if (foto < 7) await shot(`${n}-f${foto++}`); } await p.waitForTimeout(350);
  }
  log('tardó', ((Date.now() - t0) / 1000).toFixed(0)); await p.waitForSelector('.car-final', { timeout: 30000 }); await p.waitForTimeout(600); await shot(n + '-fin'); log(await roto(p)); fs.writeFileSync(n + '-radio.txt', await radio(p));
};
