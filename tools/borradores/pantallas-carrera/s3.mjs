import { hasta, alFinde } from './lib.mjs';
export default async (x) => {
  const { p, shot, log, est, abrir } = x; await abrir(); log(await hasta(p, { sprint: true, ses: 'SQ' })); await alFinde(p);
  await p.click('.pant-acc .btn-primary'); await p.waitForSelector('.car-antes .btn-primary', { timeout: 60000 }); await p.click('.car-antes .btn-primary'); await p.waitForTimeout(1000);
  await p.click('.car-dir'); await p.click('.car-vel button >> nth=4');
  for (let i = 0; i < 6; i++) { const b = await p.$$('.car-auto .btn-primary:not([disabled])'); log(i, b.length, (await p.innerText('.car-autos')).replace(/\n+/g, ' / ').slice(0, 700)); if (b[0]) { await b[0].click({ timeout: 2000 }).catch((e) => log(String(e).slice(0, 300))); await p.waitForTimeout(400); await shot('s3-' + i); const o = await p.$('.ventana footer .btn-primary, .ventana-pie .btn-primary'); if (o) await o.click({ timeout: 2000 }).catch((e) => log('NO', String(e).slice(0, 900))); } await p.waitForTimeout(6000); }
};
