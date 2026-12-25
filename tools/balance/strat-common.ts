/** Arma SessionConfig completos con equipos y pilotos reales para probar estrategia, clima y dirección de carrera. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Compound, RawDriver, RawPu, RawRound, RawTeam, SessionKey, TyreSet } from '../../src/core/types/data';
import type { SessionConfig, SessionEntry, SessionRules, TyreSetState } from '../../src/core/types/session';
import { BASE_SETUP, initialKnowledge, suggestSetup } from '../../src/core/engine/setup';
import { Rng, hashSeed } from '../../src/core/util/rng';
import { circuit, geom } from './common';

const root = fileURLToPath(new URL('../../src/core/data/json/', import.meta.url)), rd = <T>(f: string): T => JSON.parse(readFileSync(root + f, 'utf8')) as T;
export const teams = rd<RawTeam[]>('teams.json'), drivers = rd<RawDriver[]>('drivers.json'), pus = rd<RawPu[]>('pu.json');
const cal = rd<RawRound[] | { rounds: RawRound[] }>('calendar2026.json'); export const rounds: RawRound[] = Array.isArray(cal) ? cal : cal.rounds;
export const rules26 = rd<{ sessionRules: Record<string, SessionRules> }>('regs.json').sessionRules['2026']!;

export function tyres(compounds: [Compound, Compound, Compound], r: Rng, phase: SessionKey, sprint = false): TyreSetState[] {
  const out: TyreSetState[] = [], n: Record<TyreSet, number> = { H: 2, M: sprint ? 4 : 3, S: sprint ? 6 : 8, I: 5, W: 2 }, race = phase === 'RACE' || phase === 'SPRINT', q = race || phase === 'Q';
  for (const k of ['H', 'M', 'S', 'I', 'W'] as const) for (let i = 0; i < n[k]; i++) {
    const c = k === 'H' ? compounds[0] : k === 'M' ? compounds[1] : k === 'S' ? compounds[2] : undefined;
    // al llegar a la carrera quedan 7 juegos de seco: 1-2 duros nuevos, 1-2 medios (uno puede estar usado), blandos usados
    const returned = race ? (k === 'M' && i >= 2) || (k === 'S' && i >= 3) : q ? (k === 'M' && i >= 2) || (k === 'S' && i >= 7) : false;
    const used = race ? (k === 'S' ? i > 0 || r.chance(0.7) : k === 'M' ? i === 1 && r.chance(0.5) : k === 'H' ? i === 1 && r.chance(0.35) : false) : false;
    out.push({ id: `${k}${i + 1}`, kind: k, ...(c ? { compound: c } : {}), ageLaps: used ? 3 : 0, wear: used ? 0.07 : 0, used, ...(returned ? { returned } : {}) });
  }
  return out;
}
export interface CfgOpts { kind?: SessionKey; seed?: number; month?: number; player?: string; difficulty?: number; weatherSeed?: number; laps?: number; dry?: boolean; shuffleGrid?: boolean }
export function raceConfig(id: string, o: CfgOpts = {}): SessionConfig {
  const c0 = circuit(id), g = geom(id); if (!g) throw new Error(`sin pista ${id}`);
  const rd26 = rounds.find((x) => x.circuit === id), seed = o.seed ?? 1, r = new Rng(hashSeed('cfg', id, seed)), kind = o.kind ?? 'RACE', compounds = rd26?.compounds ?? (['C2', 'C3', 'C4'] as [Compound, Compound, Compound]);
  const month = o.month ?? (rd26 ? Number(rd26.dates[1].slice(5, 7)) : c0.climate[0]!.month), hm = (rd26?.raceStartLocal ?? '15:00').split(':').map(Number), c = o.dry ? { ...c0, climate: c0.climate.map((k) => ({ ...k, rainProb: 0 })) } : c0;
  const list = teams.flatMap((t) => drivers.filter((d) => d.team === t.id && d.series === 'F1' && d.contract?.role !== 'reserve').slice(0, 2).map((d) => ({ t, d })));
  const entries: SessionEntry[] = list.map(({ t, d }, idx) => {
    const pu = pus.find((p) => p.id === t.pu)!, e = { driverId: d.id, teamId: t.id, car: t.car, traits: d.traits, aggression: d.aggression }, kn = initialKnowledge(c, 2026, e, 0.9, seed);
    return {
      idx, driverId: d.id, teamId: t.id, number: d.number ?? idx + 1, code: d.code, name: `${d.first} ${d.last}`, isPlayer: t.id === o.player, attrs: d.attrs, aggression: d.aggression, morale: 60, confidence: 55, traits: d.traits, trackKnowledge: 0.7, penaltyPoints: 0,
      car: t.car, pu: { ...pu.ratings, id: pu.id, mode: 3, elements: (['ICE', 'TC', 'ES', 'CE', 'MGUK', 'EXH'] as const).map((type) => ({ type, wear: r.range(0.1, 0.5), index: 2 })) }, gearboxWear: 0.3, setup: kind === 'RACE' || kind === 'SPRINT' ? suggestSetup(kn) : { ...BASE_SETUP, ...suggestSetup(kn) }, setupKnowledge: kn,
      tyreSets: tyres(compounds, r, kind, rd26?.sprint), crew: { stopMean: t.pitStopAvg, stopSigma: 0.28, errorProb: 0.03 }, engineer: 60 + r.range(0, 30), strategist: 55 + t.reputation * 0.35 + r.range(-6, 6), frontWingSpares: 2,
    };
  });
  // grilla: ritmo de clasificación con ruido
  const q = entries.map((e) => ({ e, v: teams.find((t) => t.id === e.teamId)!.pace2026.startGapPct + (95 - e.attrs.pace) * 0.04 + r.normal(0, o.shuffleGrid ? 1.5 : 0.22) })).sort((a, b) => a.v - b.v);
  q.forEach((x, i) => { x.e.gridPos = i + 1; });
  return { kind, year: 2026, round: rd26?.round ?? 1, circuit: c, geom: g, entries, seed: hashSeed('s', seed, id), laps: o.laps ?? (kind === 'SPRINT' ? Math.ceil(100000 / c.lengthM) : c.laps), durationS: 3600, compounds, rubber: kind === 'RACE' ? 0.7 : kind === 'Q' ? 0.47 : 0.35, weatherSeed: hashSeed('w', o.weatherSeed ?? seed, id), month, startLocalMin: hm[0]! * 60 + (hm[1] ?? 0), rules: rules26, difficulty: o.difficulty ?? 1, ...(o.player ? { playerTeamId: o.player } : {}) };
}
