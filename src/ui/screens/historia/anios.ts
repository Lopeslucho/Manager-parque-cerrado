/** Un solo hilo de campeones: los reales desde 1950 y los de tu partida. */
import '@core/mgmt/api';
import { HISTORY } from '@core/data';
import type { GameState, TeamId } from '@core/types';

export interface Fila { name: string; sub?: string; points: number; wins: number; id?: string }
export interface Anio { year: number; tuyo: boolean; piloto: string; marca: string; equipo: string; color: string; races: number; pilotos: Fila[]; equipos: Fila[]; carreras?: { gp: string; circuit: string; ganador: string; id: string }[]; mio?: { pos: number; team: TeamId } }
/** Tonos propios para las marcas que ya no corren. */
const VIEJAS: Record<string, string> = { 'Alfa Romeo': '#8c1c2b', BRM: '#4d6b4f', Benetton: '#3f9a7c', Brabham: '#3d6a80', 'Brabham-Repco': '#3d6a80', Brawn: '#d3dd4a', Cooper: '#2d5f45', 'Cooper-Climax': '#2d5f45', Lotus: '#b99a4b', 'Lotus-Climax': '#b99a4b', Maserati: '#7d2a2a', Matra: '#4a72b8', Renault: '#e4c72e', Tyrrell: '#3b57a0', Vanwall: '#5d7a56' };
const limpio = (x: string): string => x.replace(/-(Climax|Repco)$/, '');
export function anios(s: GameState): Anio[] {
  const by = new Map(Object.values(s.teams).map((t) => [t.name, t])), col = (n: string): string => VIEJAS[n] ?? by.get(n)?.colors.primary ?? '#6b7175', full = (id: string): string => { const d = s.drivers[id]; return d ? `${d.first} ${d.last}` : id; }, sub = (id: string, y: number): string | undefined => { const t = s.drivers[id]?.seasons.find((x) => x.year === y && x.series === 'F1')?.team; return t ? s.teams[t]?.name ?? t : undefined; };
  const real: Anio[] = HISTORY.seasons.map((x) => ({ year: x.year, tuyo: false, piloto: x.driverChampion.name, marca: limpio(x.driverChampion.constructor ?? ''), equipo: x.constructorChampion && x.constructorChampion !== 'None' ? limpio(x.constructorChampion) : '', color: col(x.driverChampion.constructor ?? ''), races: x.races, pilotos: x.driversTop10.map((d) => ({ name: d.name, sub: d.constructor, points: d.points, wins: d.wins, id: d.id })), equipos: x.constructorsTop10.map((c) => ({ name: c.name, points: c.points, wins: c.wins, id: by.get(c.name)?.id })) }));
  const mine: Anio[] = s.archive.map((a) => { const d = a.drivers[0]!, t = a.teams[0]!, marca = sub(d.id, a.year) ?? '', c = s.manager.career.find((q) => q.year === a.year); return { year: a.year, tuyo: true, piloto: full(d.id), marca, equipo: s.teams[t.id]?.name ?? '', color: col(marca), races: a.rounds.length, pilotos: a.drivers.slice(0, 10).map((r) => ({ name: full(r.id), sub: sub(r.id, a.year), points: r.points, wins: r.wins, id: r.id })), equipos: a.teams.slice(0, 11).map((r) => ({ name: s.teams[r.id]?.name ?? r.id, points: r.points, wins: r.wins, id: r.id })), carreras: a.rounds.map((r) => ({ gp: r.gpName, circuit: r.circuit, ganador: s.drivers[r.winner]?.last ?? '', id: r.winner })), ...(c ? { mio: { pos: c.pos, team: c.team } } : {}) }; });
  return [...real.filter((r) => !mine.some((m) => m.year === r.year)), ...mine].sort((a, b) => a.year - b.year);
}
/** Rachas: años seguidos del mismo piloto o de la misma marca. */
export function rachas(l: Anio[], k: 'piloto' | 'equipo'): { from: number; n: number; name: string; color: string }[] {
  const out: { from: number; n: number; name: string; color: string; c?: string }[] = [];
  l.forEach((a, i) => { const p = out.at(-1), name = a[k]; if (p && p.name === name && name) p.n++; else out.push({ from: i, n: 1, name, color: a.color }); });
  return out;
}
export const colorDe = (s: GameState, name: string): string => VIEJAS[name] ?? Object.values(s.teams).find((t) => t.name === name)?.colors.primary ?? '#6b7175';
