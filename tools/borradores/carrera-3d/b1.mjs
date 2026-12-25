import { hasta } from '../pantallas-carrera/lib.mjs';
export const inf = (p) => p.evaluate(() => { const w = vista3d, r = w.rig, s = w.states[r.target], f = vivo.cuadro, fr = f.cars[r.target], u = vivo.loop.ui.getState(); return JSON.stringify({ fase: f.phase, flag: f.flag, lap: f.lap, t: +f.t.toFixed(1), kind: r.kind, label: r.label, target: vivo.codigo(r.target), vis: s.visible, mode: s.mode, st: fr.status, v: +fr.v.toFixed(0), n: w.states.filter((x) => x.visible).length, vel: u.speed, why: u.why, foco: u.focus, cam: r.out.pos.toArray().map((x) => +x.toFixed(0)), auto: s.pos.toArray().map((x) => +x.toFixed(0)), sc: f.sc }); });
// salto sin dibujar: fn es texto (ev, f) => bool
export const salta = (p, fn, txt = 'x') => p.evaluate(async ([fn, txt]) => { const u = vivo.loop.ui.getState(); if (u.decision) vivo.loop.decide(u.decision.id, u.decision.recommended ?? u.decision.options[0].id); const f = eval(fn); let r = null; for (let k = 0; k < 40 && !r; k++) { let d = null; const ok = await vivo.loop.jump((ev, fr) => { d = ev.find((e) => e.decision); if (d) vivo.loop.decide(d.decision.id, d.decision.recommended ?? d.decision.options[0].id); return f(ev, fr); }, txt); r = ok || vivo.sim.finished; } const g = vivo.cuadro; return JSON.stringify({ r, lap: g.lap, t: +g.t.toFixed(0), flag: g.flag, fase: g.phase }); }, [fn, txt]);
export const res = (p, k) => p.evaluate((k) => { const e = vista3d.engine; e.ratio = k; e.apply(); }, k);
export const foto = async (p, shot, n) => { await res(p, 1); await p.waitForTimeout(1500); await shot(n); await res(p, 0.35); };
export const entrar = async ({ p, log, abrir }, ses = 'RACE') => {
  await abrir('escritorio'); log(await hasta(p, { sprint: false, ses, pista: process.env.PISTA })); await p.evaluate((s) => { location.hash = '#carrera/' + s; }, ses); await p.waitForSelector('.car-antes .btn-primary', { timeout: 60000 }); await p.waitForFunction(() => window.vista3d, null, { timeout: 100000 }); await res(p, 0.35); log('lista');
};
export default async (x) => {
  const { p, shot, log } = x; await entrar(x); log(await inf(p));
  await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => vivo.cuadro.phase === 'running' && vivo.cuadro.cars[0].v > 25, null, { timeout: 90000 }); log(await inf(p)); await foto(p, shot, 'c1-largada');
  await p.evaluate(() => camara3d({ modo: 'onboard', sigue: null })); await p.waitForTimeout(3000); log(await inf(p)); await foto(p, shot, 'c2-abordo'); await p.evaluate(() => camara3d({ modo: 'tv' }));
  log(await salta(p, '(ev, f) => vivo.mios.some((i) => f.cars[i].status === "pitEntry")')); await p.evaluate(() => vivo.loop.play()); await p.waitForTimeout(3000); log(await inf(p));
  await p.waitForFunction(() => vivo.mios.some((i) => vivo.cuadro.cars[i].status === 'pitBox'), null, { timeout: 90000 }); log(await inf(p)); await p.evaluate(() => vivo.loop.pause()); await foto(p, shot, 'c3-parada'); log(await inf(p));
};
