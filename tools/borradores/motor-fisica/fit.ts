import { circuit, geom, telemetry, RULES26 } from '/home/user/manager-parque-cerrado/tools/balance/common';
import { buildTrack } from '/home/user/manager-parque-cerrado/src/core/engine/track';
import { calibrate, quickLap } from '/home/user/manager-parque-cerrado/src/core/engine/laptime';
import { REF_CAR, REF_PU, BASE } from '/home/user/manager-parque-cerrado/src/core/engine/physics';
const ids = ['barcelona','hungaroring','silverstone','miami','las-vegas','cota','spa','red-bull-ring','albert-park','madring'];
const T = ids.map((id) => ({ id, g: geom(id)!, c: circuit(id), tel: telemetry(id)! }));
const cfg: any = { bonus: 2.8 };
function evalAll(show = false): number {
  let tot = 0; const gs: number[] = [];
  for (const x of T) {
    const t = buildTrack(x.g); const cal = calibrate(t, x.c, RULES26); const q = quickLap(t, cal, REF_CAR, REF_PU, x.c, RULES26, undefined, { netMJ: cfg.bonus });
    let best = 1e9, bs = 0; const V = q.v!;
    for (let sh = -40; sh <= 100; sh += 10) { let e = 0; for (let i = 0; i < t.n; i++) { const m = x.tel.v.length; const vt = x.tel.v[(((Math.round((i * t.ds + sh) / x.tel.ds)) % m) + m) % m]!; e += Math.abs(V[i]! - vt); } e = (e / t.n) * 3.6; if (e < best) { best = e; bs = sh; } }
    gs.push(cal.grip); tot += best + 0.35 * Math.abs(q.vmax * 3.6 - x.tel.vmax); if (show) console.log(x.id.padEnd(14), 'mae', best.toFixed(1), 'shift', bs, 'grip', cal.grip.toFixed(3), 'vmax', (q.vmax * 3.6).toFixed(0), (x.tel.vmax).toFixed(0), 'dep', (q.deployed/1e6).toFixed(1), 'sens', cal.sens.toFixed(2));
  }
  const mg = gs.reduce((a, b) => a + b, 0) / gs.length; const sd = Math.sqrt(gs.reduce((a, b) => a + (b - mg) ** 2, 0) / gs.length);
  return tot / T.length + 40 * sd + 30 * Math.abs(mg - 1);
}
let best = evalAll(true); console.log('ini', best);
const keys: [any, string, number][] = [[BASE,'trac',.06],[BASE,'brk',.06],[BASE,'cdaZ',.06],[BASE,'cdaX',.04],[BASE,'pEff',.03],[BASE,'kDep',.08],[BASE,'kEff',.08],[BASE,'cla0',.25],[BASE,'mu',.08],[cfg,'bonus',.4]];
const N = Number(process.argv[2] ?? 2);
for (let r = 0; r < N; r++) for (const k of keys) { for (const sgn of [1, -1]) { let moved = false; for (let q = 0; q < 3; q++) { const o = k[0][k[1]]; k[0][k[1]] = o + sgn * k[2]; if (k[1]==='pEff' && (k[0].pEff > 0.98 || k[0].pEff < 0.88)) { k[0][k[1]] = o; break; } const e = evalAll(); if (e < best - 1e-3) { best = e; moved = true; } else { k[0][k[1]] = o; break; } } if (moved) break; } if (r) k[2] *= 0.6; }
console.log(JSON.stringify(BASE), JSON.stringify(cfg), best); evalAll(true);
