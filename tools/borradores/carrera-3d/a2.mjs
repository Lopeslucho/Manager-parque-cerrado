import { hasta } from '../pantallas-carrera/lib.mjs';
const inf = (p) => p.evaluate(() => { const w = vista3d, r = w.rig, s = w.states[r.target], f = vivo.cuadro, fr = f.cars[r.target]; return JSON.stringify({ fase: f.phase, t: +f.t.toFixed(1), kind: r.kind, target: r.target, vis: s.visible, mode: s.mode, st: fr.status, ss: +s.s.toFixed(0), fs: +fr.s.toFixed(0), pos: s.pos.toArray().map((x) => +x.toFixed(0)), cam: r.out.pos.toArray().map((x) => +x.toFixed(0)), hist: w.anim.history.last?.t, n: w.states.filter((x) => x.visible).length, vel: vivo.loop.ui.getState().speed, why: vivo.loop.ui.getState().why }); });
export default async ({ p, shot, log, est, abrir }) => {
  await abrir('escritorio'); log(await hasta(p, { sprint: false, ses: 'RACE', pista: process.env.PISTA }));
  await p.evaluate(() => { location.hash = '#carrera/RACE'; }); await p.waitForSelector('.car-antes .btn-primary', { timeout: 60000 });
  await p.waitForFunction(() => window.vista3d, null, { timeout: 100000 }); await p.waitForTimeout(1500); log('lista', await inf(p));
  await p.click('.car-antes .btn-primary'); await p.waitForTimeout(6000); log(await inf(p)); await shot('b-grilla');
  await p.waitForFunction(() => vivo.cuadro.phase === 'running' && vivo.cuadro.cars[0].v > 30, null, { timeout: 60000 }); log(await inf(p)); await shot('b-largo');
};
