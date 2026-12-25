/** Información imperfecta: rangos visibles, ojeadores, informes y su precisión. */
import type { ActionResult, Driver, DriverId, GameState, ScoutReport, StaffId } from '../../types';
import { addDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { chance, hashSeed } from '../../util/rng';
import { addInbox, addLedger, delegated, fail, newId, numFlag, ok, player, reportDelegated, reportFog } from '../common';
import { ATTR_KEYS, WEIGHTS, ageOf, has, overall, type AttrKey } from './model';
import { roleRating } from './gen';

/** Sesgo fijo por partida, piloto y atributo: no se puede promediar mirando muchas veces. -1..1 */
const bias = (s: GameState, id: string, k: string): number => ((hashSeed(s.seed, id, k) >>> 0) % 2001) / 1000 - 1;
/** Cuánto se conoce a un piloto, 0-1. En F1 hay telemetría pública de todos; el propio se conoce casi entero. */
export function knowledgeOf(s: GameState, d: Driver): number {
  const own = d.contract?.team === s.playerTeam || d.academy === s.playerTeam, pub = d.career.starts > 0 ? 0.42 + Math.min(0.24, d.career.starts / 250) : d.series === 'F2' ? 0.25 : 0.1;
  return clamp(Math.max(d.scouted, pub) + (own ? 0.15 : 0), 0, own ? 1 : 0.92);
}
const range = (s: GameState, id: string, k: string, v: number, know: number, scale = 1): [number, number] => { const w = (1.2 + (1 - know) * 15 * reportFog(s)) * scale; if (know >= 0.97) return [Math.round(v), Math.round(v)]; const c = v + bias(s, id, k) * w * 0.75; return [Math.round(clamp(c - w, 1, 99)), Math.round(clamp(c + w, 1, 99))]; };
export function visibleAttrs(s: GameState, id: DriverId): { attrs: Record<string, [number, number]>; overall: [number, number]; potential: [number, number] } {
  const d = s.drivers[id]; if (!d) return { attrs: {}, overall: [0, 0], potential: [0, 0] }; const know = knowledgeOf(s, d), attrs: Record<string, [number, number]> = {}; for (const k of ATTR_KEYS) attrs[k] = range(s, id, k, d.attrs[k], know);
  const all = visibleOverall(s, d, know), age = ageOf(s, d), young = age < 26 ? 1 + (26 - age) * 0.09 : 0.6, pot = range(s, id, 'potential', d.potential, Math.min(know, 0.9), young); // el techo nunca se sabe del todo
  return { attrs, overall: all, potential: [Math.max(all[0], pot[0]), Math.max(all[1], pot[1])] };
}
export const visibleOverall = (s: GameState, d: Driver, know = knowledgeOf(s, d)): [number, number] => range(s, d.id, 'overall', overall(d), know, 0.6);
/** Estimación central, para ordenar listas sin espiar el valor real. */
export const seenOverall = (s: GameState, d: Driver): number => { const [a, b] = visibleOverall(s, d); return (a + b) / 2; };

// ───────────── Ojeadores ─────────────
const REGIONS: Record<string, string[]> = { southAmerica: ['AR', 'BR', 'CO', 'UY', 'CL', 'PE', 'PY', 'EC', 'VE'], iberia: ['ES', 'PT'], britain: ['GB', 'IE'], centralEurope: ['DE', 'AT', 'CH', 'CZ', 'PL', 'HU', 'NL', 'BE', 'LU'], latinEurope: ['FR', 'IT', 'MC', 'SM'], nordic: ['SE', 'NO', 'DK', 'FI', 'IS', 'EE', 'LV', 'LT'], northAmerica: ['US', 'CA', 'MX'], asia: ['JP', 'CN', 'IN', 'TH', 'KR', 'ID', 'MY', 'SG', 'PH', 'VN'], oceania: ['AU', 'NZ'] };
export const SCOUT_REGIONS = Object.keys(REGIONS);
const TRIP = { series: 0.022, region: 0.03, driver: 0.014 } as const; // M USD por semana de viaje
const DAYS = { series: 84, region: 84, driver: 35 } as const;
export interface ScoutTrip { type: 'series' | 'region' | 'driver'; /** M USD por semana */ weeklyM: number; days: number; /** M USD si se queda todo el plazo */ totalM: number }
/** Costo y duración de cada tipo de viaje, para mostrarlos antes de mandar a nadie. */
export const scoutTrips = (): ScoutTrip[] => (['driver', 'series', 'region'] as const).map(type => ({ type, weeklyM: TRIP[type], days: DAYS[type], totalM: Math.round(TRIP[type] * (DAYS[type] / 7) * 1000) / 1000 }));
export function assignScout(s: GameState, scout: StaffId, target: { type: 'series' | 'region' | 'driver'; id: string }): ActionResult {
  const p = s.staff[scout], t = player(s); if (!p || p.team !== t.id || (p.role !== 'scout' && p.role !== 'academyDirector')) return fail('Esa persona no es ojeador de tu equipo');
  if (target.type === 'driver' && !s.drivers[target.id]) return fail('No encuentro a ese piloto'); if (target.type === 'region' && !REGIONS[target.id]) return fail('Esa región no está en la red de ojeo'); if (target.type === 'series' && !['F2', 'F3', 'OTHER', 'FREE', 'F1'].includes(target.id)) return fail('Esa categoría no está en la red de ojeo');
  s.market.scouting = s.market.scouting.filter(a => a.scoutId !== scout); s.market.scouting.push({ scoutId: scout, target, until: addDays(s.date, DAYS[target.type]), progress: 0 }); return ok();
}
const targets = (s: GameState, t: { type: string; id: string }): Driver[] => (t.type === 'driver' ? [s.drivers[t.id]].filter((d): d is Driver => !!d) : Object.values(s.drivers).filter(d => d.series !== 'RETIRED' && (t.type === 'series' ? d.series === t.id : REGIONS[t.id]?.includes(d.nat) && ageOf(s, d) < 25)));
export function scoutingWeek(s: GameState): void {
  if (s.manager.unemployed) return; const t = player(s); autoAssign(s);
  for (const a of [...s.market.scouting]) {
    const p = s.staff[a.scoutId]; if (!p || p.team !== t.id) { s.market.scouting = s.market.scouting.filter(x => x !== a); continue; }
    const l = targets(s, a.target), eye = roleRating(p, 'scout') / 100, each = (0.32 * eye) / Math.max(1, Math.sqrt(l.length)); addLedger(s, t.id, 'scouting', -TRIP[a.target.type], { noteKey: 'led.scoutTrip' }); a.progress = clamp(a.progress + (a.target.type === 'driver' ? 0.2 : 0.085), 0, 1);
    for (const d of l) d.scouted = clamp(d.scouted + each * (1 - d.scouted) * (d.contract?.team === t.id ? 0.3 : 1), 0, 0.94);
    if (a.target.type === 'driver' ? a.progress >= 1 : chance(s, 0.3)) { const d = a.target.type === 'driver' ? l[0] : pickFind(s, l); if (d) fileReport(s, d, eye); }
    if (a.until <= s.date || a.progress >= 1) s.market.scouting = s.market.scouting.filter(x => x !== a);
  }
}
/** El ojeador elige a quién escribir: los que más le llaman la atención según lo que se ve. */
const pickFind = (s: GameState, l: Driver[]): Driver | undefined => l.filter(d => !s.market.reports.some(r => r.driverId === d.id && r.date > addDays(s.date, -120))).sort((a, b) => hot(s, b) - hot(s, a))[0];
const hot = (s: GameState, d: Driver): number => { const v = visibleAttrs(s, d.id); return (v.potential[0] + v.potential[1]) / 2 + (d.form - 50) * 0.05 + (24 - ageOf(s, d)) * 0.3; };
const NOTE: [AttrKey, string, string][] = [['pace', 'sco.fast', 'sco.slow'], ['racePace', 'sco.racePace', 'sco.racePaceLow'], ['tyreMgmt', 'sco.tyres', 'sco.tyresLow'], ['wet', 'sco.wet', 'sco.wetLow'], ['overtaking', 'sco.overtaking', 'sco.overtakingLow'], ['consistency', 'sco.consistent', 'sco.erratic'], ['starts', 'sco.starts', 'sco.startsLow'], ['feedback', 'sco.feedback', 'sco.feedbackLow'], ['composure', 'sco.cool', 'sco.nervous'], ['adaptability', 'sco.adapts', 'sco.adaptsLow']];
const findSubject = (s: GameState, d: Driver, top: number): string => {
  const l = [`Miren a ${d.last}`, `${d.last}, ${ageOf(s, d)} años: conviene seguir de cerca su año`, `Informe del ojeador: ${d.first} ${d.last}`, d.series === 'F2' || d.series === 'F3' ? `Vimos a ${d.last} en la ${d.series}` : `Vimos correr a ${d.last}`, ...(top >= 92 ? [`${d.last} puede llegar muy arriba`] : [])];
  return l[(hashSeed(d.id, s.date) >>> 0) % l.length]!;
};
export function fileReport(s: GameState, d: Driver, eye: number): ScoutReport {
  const v = visibleAttrs(s, d.id), o = overall(d), by = NOTE.map(n => ({ n, x: d.attrs[n[0]] - o + bias(s, d.id, `n${n[0]}`) * (1 - eye) * 8 })).sort((a, b) => b.x - a.x), notesKeys = [by[0]!.n[1], by[1]!.n[1], by[by.length - 1]!.n[2]];
  if (d.potential > 91 && d.scouted > 0.45) notesKeys.unshift('sco.special'); else if (d.potential - o < 2.5 && ageOf(s, d) < 23 && d.scouted > 0.5) notesKeys.push('sco.ceiling'); if (has(d, 'hothead') || has(d, 'crasher')) notesKeys.push('sco.temper'); if (numFlag(s, `people:backing:${d.id}`)) notesKeys.push('sco.backing');
  const r: ScoutReport = { id: newId(s, 'i'), driverId: d.id, date: s.date, precision: Math.round(d.scouted * 100) / 100, notesKeys, projected: v.potential }; s.market.reports.unshift(r); if (s.market.reports.length > 80) s.market.reports.length = 80;
  if (v.potential[1] >= 88 && ageOf(s, d) < 22) addInbox(s, { kind: 'academy', from: 'Red de ojeo', fromRole: 'Academia', subject: findSubject(s, d, v.potential[1]), link: { screen: 'academy', id: d.id }, body: `${d.first} ${d.last}, ${ageOf(s, d)} años, ${d.series === 'F2' || d.series === 'F3' ? `corre en ${d.series}` : 'todavía sin categoría fija'}. Lo vimos de cerca y nos gustó: le calculamos un techo de entre ${v.potential[0]} y ${v.potential[1]}.${d.academy ? ` Hoy pertenece a la academia de ${s.teams[d.academy]?.name ?? 'otro equipo'}.` : ' No pertenece a ninguna academia.'}` });
  return r;
}
function autoAssign(s: GameState): void { if (!delegated(s, 'scouting', { costM: 0.3 })) return; const busy = new Set(s.market.scouting.map(a => a.scoutId)); player(s).staff.forEach((id, i) => { const p = s.staff[id]; if (p?.role !== 'scout' || busy.has(id)) return; const series = i % 2 ? 'F3' : 'F2'; if (assignScout(s, id, { type: 'series', id: series }).ok) reportDelegated(s, 'scouting', `${p.name} salió a ver la ${series}.`); }); }
