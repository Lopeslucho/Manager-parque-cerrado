import { hasta } from '../pantallas-carrera/lib.mjs';
export default async ({ p, shot, log, est, abrir }) => {
  await abrir('escritorio'); log(await hasta(p, { sprint: false, ses: 'RACE', pista: process.env.PISTA }));
  await p.evaluate(() => { location.hash = '#carrera/RACE'; }); await p.waitForSelector('.car-antes .btn-primary', { timeout: 60000 }); log('muro');
  await p.waitForFunction(() => window.vista3d, null, { timeout: 100000 }); await p.waitForTimeout(1500); log('3d lista'); await shot('a-antes');
};
