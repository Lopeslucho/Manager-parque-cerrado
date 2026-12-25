/** Cuánto vale EN SESIÓN un punto de cada área (s/vuelta de 85 s): se suman 10 puntos a los 22 autos y se compara la misma clasificación (Q1) o la misma
 *  carrera corta. De acá salen SENS y PU_SENS de mgmt/tech/lapgain.ts y, por ellas, `quickResult`. Rehacer si cambia la física del motor.
 *  Uso: npx tsx tools/balance/sens-report.ts Q|RACE [parte 0|1: media lista de pistas, para repartir en dos procesos]   (Q entera ≈ 2 min en dos procesos) */
import { circuitIds } from './common';
import { raceConfig } from './strat-common';
import { Session } from '../../src/core/engine/session';
import type { SessionConfig } from '../../src/core/types/session';
import { PU_SENS, SENS } from '../../src/core/mgmt/tech/lapgain';

const race = process.argv[2] === 'RACE', part = process.argv[3], ids = circuitIds().filter((_, i) => part === undefined || i % 2 === Number(part)).filter((_, i) => !race || i % 2 === 0);
type Var = [where: 'car' | 'pu' | 'attrs', key: string, step: number];
const VARS: Var[] = [...(['aeroLow', 'aeroMid', 'aeroHigh', 'dragEff', 'mech', 'brakes', 'tyreWarm', 'weightOver'] as const).map((k): Var => ['car', k, 10]), ...(['icePower', 'ersDeploy', 'ersHarvest'] as const).map((k): Var => ['pu', k, 10]), ['attrs', 'pace', -10]];
function run(id: string, v?: Var): Map<string, number> {
  const cfg: SessionConfig = raceConfig(id, { kind: race ? 'RACE' : 'Q', seed: 7, weatherSeed: 7, dry: true, ...(race ? { laps: 22 } : {}) });
  if (v) for (const e of cfg.entries) { const o = e[v[0]] as unknown as Record<string, number>; (e as unknown as Record<string, unknown>)[v[0]] = { ...o, [v[1]]: o[v[1]]! + v[2] }; }
  const s = new Session(cfg); s.runToEnd(); const m = new Map<string, number>();
  for (const c of s.result().classification) { const l = race ? c.lapTimes.slice(2).filter(x => x > 0).sort((a, b) => a - b) : [], t = race ? (l.length > 8 ? l[Math.floor(l.length * 0.35)]! : 0) : c.segmentTimes?.[0] ?? 0; if (t > 0) m.set(c.driverId, t); }
  return m;
}
const acc = new Map<string, number[]>();
for (const id of ids) { const b = run(id); for (const v of VARS) { const x = run(id, v), d = [...b].filter(([k]) => x.has(k)).map(([k, t]) => -((x.get(k)! / t - 1) * 85) / v[2]).sort((p, q) => p - q).slice(3, -3); acc.set(v[1], [...(acc.get(v[1]) ?? []), d.reduce((p, q) => p + q, 0) / d.length]); } }
const now: Record<string, number> = { ...SENS, ...PU_SENS };
for (const [k, l] of acc) { const m = l.reduce((a, b) => a + b, 0) / l.length, sd = Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length); console.log(k.padEnd(12), m.toFixed(4).padStart(8), `± ${(sd / Math.sqrt(l.length)).toFixed(4)}`, now[k] !== undefined ? `en el juego ${now[k]}` : ''); }
