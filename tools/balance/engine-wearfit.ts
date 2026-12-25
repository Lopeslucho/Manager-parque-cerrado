/** Busca la `tyreWear` por circuito (circuits.json) con la que el plan óptimo da las paradas reales. Meta: strategyStats 2019-25 (hasta 6 carreras limpias) y calib2026 (pesa 2) menos 0,15, que son las paradas por SC, daño y cobertura.
 *  npx tsx tools/balance/engine-wearfit.ts [circuitos] */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { racePlans, StratModel, TRUE_BELIEF } from '../../src/core/engine/stratmodel';
import { CIRCUITS, CIRCUIT_BY_ID } from '../../src/core/data';
import { raceConfig } from './strat-common';

const rd = (f: string): unknown => JSON.parse(readFileSync(fileURLToPath(new URL(`../../src/core/data/json/${f}`, import.meta.url)), 'utf8'));
const hist = (rd('strategyStats.json') as { circuits: Record<string, { nClean?: number; stops?: { avg: number } }> }).circuits, cal = (rd('calib2026.json') as { races: { circuit: string; race: string; stopsAvg: number }[] }).races;
function goal(id: string): number | null {
  const h = hist[id], c = cal.find((r) => r.circuit === id), n = h?.stops ? Math.min(6, h.nClean ?? 0) : 0, w = c?.race === 'dry' ? 2 : 0; return n + w ? (n * (h?.stops?.avg ?? 0) + w * (c?.stopsAvg ?? 0)) / (n + w) : null;
}
/** paradas medias del plan elegido, con el mismo azar de elección que usa la IA */
function planned(id: string, wear: number): number {
  const cfg = raceConfig(id, { seed: 1, dry: true }); cfg.circuit = { ...cfg.circuit, tyreWear: wear, id: 'ajuste' }; const m = new StratModel(cfg), es = cfg.entries.filter((_, i) => i % 3 === 0); let s = 0;
  for (const e of es) { const ps = racePlans(cfg, e, TRUE_BELIEF, { track: 35, air: 23, water: 0 }, m), t = (0.9 + 2.4 * (1 - e.strategist / 100)) * ((e.gridPos ?? 11) > 10 ? 1.5 : 1), t0 = ps[0]!.expectedTime!, w = ps.map((p) => Math.exp(-(p.expectedTime! - t0 + 1.5 * p.risk!) / t)), W = w.reduce((a, b) => a + b, 0); ps.forEach((p, i) => { s += (w[i]! / W) * (p.stints.length - 1); }); }
  return s / es.length;
}
for (const id of (process.argv[2] ?? CIRCUITS.map((c) => c.id).join(',')).split(',')) {
  const g = goal(id); if (g === null) { console.log(id, 'sin dato real'); continue; } const want = Math.max(1.02, g - 0.15); let best = [9, 0]; for (let w = 0; w <= 108; w += 4) { const e = Math.abs(planned(id, w) - want); if (e < best[0]! - 0.015) best = [e, w]; }
  console.log(id.padEnd(15), 'real', g.toFixed(2), '· meta del plan', want.toFixed(2), '· usa', CIRCUIT_BY_ID[id]!.tyreWear, '→', planned(id, CIRCUIT_BY_ID[id]!.tyreWear).toFixed(2), '· mejor', best[1], '±', best[0]!.toFixed(2));
}
