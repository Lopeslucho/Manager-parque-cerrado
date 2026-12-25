import { inf, salta, foto, entrar, res } from './b1.mjs';
const ver = (p, m = 'tv', sigue = null) => p.evaluate(([m, sigue]) => camara3d({ vista: 'ambos', modo: m, sigue }), [m, sigue]);
const tapar = (p) => p.evaluate(() => camara3d({ vista: 'circuito' }));
export const cuadros = async (p, n) => { const a = await p.evaluate(() => vivo.cuadro.t); await p.evaluate((n) => new Promise((r) => { let k = 0; const f = () => { if (++k >= n) { vivo.pintores.delete(f); r(); } }; vivo.pintores.add(f); vivo.loop.play(); }), n); await p.evaluate(() => vivo.loop.pause()); return +(await p.evaluate(() => vivo.cuadro.t) - a).toFixed(1); };
export default async (x) => {
  const { p, shot, log } = x; await entrar(x); await tapar(p);
  log(await salta(p, '(ev, f) => f.phase === "running" && f.lap >= 6'));
  const fuerza = (n) => p.evaluate((n) => { const S = vivo.sim.real.sim, h = { id: 9999, car: -1, s: 1000, level: 2, t0: S.t, clearAt: S.t + 90, stopped: true, need: n, needAt: S.t, cause: 'debris', sev: 0.5, told: true }; S.control.neutralise(n, h); }, n);
  if (!process.env.SIN_SC) { await fuerza('sc'); log(await salta(p, '(ev, f) => f.sc.active && f.t > (window.__t ??= f.t) + 75')); await ver(p); log('cuadros', await cuadros(p, 12), await inf(p)); await foto(p, shot, 'd1-sc-tv');
  await ver(p, 'chase', await p.evaluate(() => vivo.cuadro.order[0])); await cuadros(p, 6); log(await inf(p)); await foto(p, shot, 'd2-sc-lider'); await tapar(p); }
  log(await salta(p, '(ev, f) => { const e = ev.find((e) => e.type === "crash"); if (e) window.__e = e; return !!e; }')); log(await p.evaluate(() => JSON.stringify(window.__e ?? null))); await ver(p); await cuadros(p, 10); log(await inf(p)); await foto(p, shot, 'd3-choque');
  const rep = await p.evaluate(() => { const m = [...vivo.reg.momentos].reverse().find((m) => m.ev.type === 'crash') ?? vivo.reg.momentos.at(-1); if (!m) return null; vivo.repetir(m); vivo.rep.setState({ t: m.ev.t - 1.2, vel: 1 }); return [m.ev.type, m.ev.car, m.t0, m.ev.t]; }); log('rep', JSON.stringify(rep));
  if (rep) { await p.waitForFunction((t) => vivo.rep.getState().t > t + 1.4, rep[3], { timeout: 90000 }); await p.evaluate(() => vivo.rep.setState({ corre: false })); log(await inf(p)); await foto(p, shot, 'd4-rep'); await p.evaluate(() => vivo.cerrarRepeticion()); }
  await tapar(p); await fuerza('red'); log(await salta(p, '(ev, f) => f.phase === "suspended" && f.t > (window.__r ??= f.t) + 200')); await ver(p); await cuadros(p, 8); log(await inf(p)); await foto(p, shot, 'd5-roja');
};
