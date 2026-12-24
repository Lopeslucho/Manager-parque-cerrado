import { circuit, circuitIds, geom, telemetry, RULES26 } from '/home/user/manager-parque-cerrado/tools/balance/common';
import { buildTrack } from '/home/user/manager-parque-cerrado/src/core/engine/track';
import { calibrate, quickLap } from '/home/user/manager-parque-cerrado/src/core/engine/laptime';
import { REF_CAR, REF_PU } from '/home/user/manager-parque-cerrado/src/core/engine/physics';
const f = (x: number, d = 2) => x.toFixed(d).padStart(7);
const verb = process.argv[2];
console.log('circuito        grip   sens  perKg   resid  lapQ    vmaxS vmaxR vminS vminR dep  harv full  rmsV  race  ms');
for (const id of circuitIds()) {
  const g = geom(id)!; const c = circuit(id); const t0 = performance.now(); const t = buildTrack(g); const cal = calibrate(t, c, RULES26); const ms = performance.now() - t0;
  const q = quickLap(t, cal, REF_CAR, REF_PU, c, RULES26); const tel = telemetry(id);
  let rms = 0; const V = q.v!; const rows: string[] = [];
  if (tel) { for (let i = 0; i < t.n; i++) { const vt = tel.v[Math.min(tel.v.length - 1, Math.round((i * t.ds) / tel.ds))]!; rms += (V[i]! - vt) ** 2; if (verb === id && i % 6 === 0) rows.push(`${(i * t.ds).toFixed(0).padStart(5)} k ${(1 / (Math.abs(t.kr[i]!) + 1e-5)).toFixed(0).padStart(6)} sim ${(V[i]! * 3.6).toFixed(0).padStart(4)} real ${(vt * 3.6).toFixed(0).padStart(4)} ers ${(q.ers![i]! / 1000).toFixed(0).padStart(5)} open ${t.open[i]} pr ${(t.prio[i]! * 1e5).toFixed(2)}`); } rms = Math.sqrt(rms / t.n) * 3.6; }
  console.log(id.padEnd(14), f(cal.grip, 3), f(cal.sens, 3), f(cal.perKg, 4), f(cal.residual), f(q.time), f(q.vmax * 3.6, 0), f(tel?.vmax ?? 0, 0), f(q.vmin * 3.6, 0), f(tel ? Math.min(...tel.v) * 3.6 : 0, 0), f(q.deployed / 1e6, 1), f(q.harvested / 1e6, 1), f(q.fullShare), f(rms, 1), f(cal.refLap / q.time, 3), f(ms, 0));
  if (rows.length) console.log(rows.join('\n'));
}
