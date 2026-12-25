/** Cuentas de la unidad de potencia: cuánto le queda a cada elemento, si el cupo alcanza hasta el final y dónde duele menos la sanción. */
import type { GameState, PuElementState, RoundState } from '@core/types';
import { CIRCUIT_BY_ID } from '@core/data';
import { ask } from '../pilotos/gente';
import { upcoming } from '../auto/comun';

export type El = PuElementState['type'];
export const ELS: El[] = ['ICE', 'TC', 'EXH', 'ES', 'CE', 'MGUK'];
export const EL: Record<El, { n: string; the: string; d: string }> = {
  ICE: { n: 'Motor térmico', the: 'el motor térmico', d: 'La mitad de la potencia. Es el que más se castiga.' }, TC: { n: 'Turbo', the: 'el turbo', d: 'Sufre en altura y con calor.' }, EXH: { n: 'Escape', the: 'el escape', d: 'Barato y noble: casi nunca es el problema.' },
  ES: { n: 'Batería', the: 'la batería', d: 'Guarda la energía que mueve la otra mitad del auto.' }, CE: { n: 'Centralita', the: 'la centralita', d: 'Reparte la energía. Cuando falla, avisa poco.' }, MGUK: { n: 'MGU-K', the: 'el MGU-K', d: 'Frena, carga la batería y empuja en las rectas.' },
};
/** los que se cambian juntos porque viven lo mismo */
export const GRUPO: { id: 'termico' | 'electrico'; n: string; els: El[] }[] = [{ id: 'termico', n: 'Motor, turbo y escape', els: ['ICE', 'TC', 'EXH'] }, { id: 'electrico', n: 'Batería, centralita y MGU-K', els: ['ES', 'CE', 'MGUK'] }];
/** con más desgaste que esto no se sale a correr si se puede evitar */
export const FIN = 0.9;
type Unit = PuElementState & { km?: number; since?: number };
export interface Fila { type: El; used: number; limit: number; pen: number; pool: { u: Unit; i: number }[]; act: number; wear: number; risk: number; /** carreras que aguanta el montado */ dura: number; porGp: number; /** carreras que le quedan sumando todo lo que hay y el cupo */ total: number }
const slot = (s: GameState, car: 0 | 1) => s.teams[s.playerTeam]!.cars[car];
export const riesgos = (s: GameState, car: 0 | 1): { type: El; wear: number; risk: number }[] => ask('puRisk', [], s, car);
export function filas(s: GameState, car: 0 | 1): Fila[] {
  const c = slot(s, car), al = ask<{ type: El; used: number; limit: number; nextPenalty: number }[]>('puAllowance', [], s, car), rk = riesgos(s, car), done = Math.max(1, s.season.rounds.filter((r) => r.status === 'done').length);
  return ELS.map((type) => {
    const pool = (c.puPool as Unit[]).map((u, i) => ({ u, i })).filter((x) => x.u.type === type), a = al.find((x) => x.type === type), act = c.puActive[type] ?? -1, wear = c.puPool[act]?.wear ?? 0, sum = pool.reduce((n, x) => n + Math.min(1, x.u.wear), 0), porGp = Math.max(0.05, Math.min(0.3, sum / done || 0.12));
    const left = (w: number): number => Math.max(0, (FIN - w) / porGp), nuevos = Math.max(0, (a?.limit ?? 4) - (a?.used ?? 1));
    return { type, used: a?.used ?? pool.length, limit: a?.limit ?? 4, pen: a?.nextPenalty ?? 0, pool, act, wear, risk: rk.find((x) => x.type === type)?.risk ?? 0, dura: Math.floor(left(wear)), porGp, total: pool.reduce((n, x) => n + left(x.u.wear), 0) + nuevos * (FIN / porGp) };
  });
}
/** qué pasaría con otro elemento puesto: misma consulta, sobre una copia */
export function riesgoCon(s: GameState, car: 0 | 1, type: El, i: number | 'new'): number {
  const t = s.teams[s.playerTeam]!, c = t.cars[car], pool = i === 'new' ? [...c.puPool, { type, wear: 0, index: 99 }] : c.puPool, cars = t.cars.map((x, k) => (k === car ? { ...x, puPool: pool, puActive: { ...x.puActive, [type]: i === 'new' ? pool.length - 1 : i } } : x)) as typeof t.cars;
  return riesgos({ ...s, teams: { ...s.teams, [t.id]: { ...t, cars } } }, car).find((x) => x.type === type)?.risk ?? 0;
}
/** chance de que se rompa algo en la próxima carrera */
export const abandono = (s: GameState, car: 0 | 1): number => 1 - riesgos(s, car).reduce((a, x) => a * (1 - x.risk), 1);

const circ = (r: RoundState) => CIRCUIT_BY_ID[r.circuit];
/** dónde conviene largar atrás: se puede pasar y el motor nuevo rinde */
export const conviene = (r: RoundState): number => (circ(r)?.overtaking ?? 50) * 0.65 + (circ(r)?.powerSens ?? 50) * 0.35;
export const pasar = (r: RoundState): string => { const v = circ(r)?.overtaking ?? 50; return v >= 66 ? 'Se pasa fácil' : v >= 42 ? 'Se puede pasar' : v >= 22 ? 'Cuesta pasar' : 'No se pasa'; };
export interface Tramo { r: RoundState; n: number; wear: number; nuevo?: boolean; sancion?: number }
/** Reparto de lo que hay hasta fin de año. Si no alcanza, pone la sanción donde menos duele antes de quedarse sin vida útil. */
export function reparto(s: GameState, f: Fila): { l: Tramo[]; sanciones: Tramo[] } {
  const rs = upcoming(s).filter((r) => r.status !== 'done'), have = f.pool.map((x) => ({ n: x.u.index, w: x.u.wear, act: x.i === f.act })); let nuevos = Math.max(0, f.limit - f.used), next = Math.max(f.used, ...have.map((x) => x.n)) + 1, cur = have.find((x) => x.act) ?? have[have.length - 1], pen = f.pen || 10; const l: Tramo[] = [];
  const faltan = Math.max(0, Math.ceil((rs.length - f.total) / (FIN / f.porGp) - 0.12)), best = [...rs].slice(0, Math.max(1, Math.floor(f.total))).sort((a, b) => conviene(b) - conviene(a)).slice(0, faltan).map((r) => r.round);
  for (const r of rs) {
    let nuevo = false, sancion: number | undefined;
    if (best.includes(r.round)) { cur = { n: next++, w: 0, act: true }; have.push(cur); nuevo = true; sancion = pen; pen = 5; }
    else if (!cur || cur.w + f.porGp > FIN + 0.06) { const old = have.filter((x) => x !== cur && x.w + f.porGp <= FIN).sort((a, b) => a.w - b.w)[0]; if (nuevos > 0 && (!old || (circ(r)?.powerSens ?? 50) >= 50 || rs.length - l.length <= nuevos * (FIN / f.porGp))) { nuevos--; cur = { n: next++, w: 0, act: true }; have.push(cur); nuevo = true; } else if (old) cur = old; else if (nuevos > 0) { nuevos--; cur = { n: next++, w: 0, act: true }; have.push(cur); nuevo = true; } }
    if (!cur) break; cur.w = Math.min(1, cur.w + f.porGp); l.push({ r, n: cur.n, wear: cur.w, nuevo, sancion });
  }
  return { l, sanciones: l.filter((x) => x.sancion) };
}
/** el elemento que manda en cada grupo: el que antes se queda sin vida */
export const critico = (rows: Fila[], els: El[]): Fila => rows.filter((r) => els.includes(r.type)).sort((a, b) => a.total - b.total)[0]!;

// ───────────── Motoristas ─────────────
export interface Vista { pu: string; ratings: Record<string, number>; lapS: number; err: number; mine: boolean }
export interface Opcion { pu: string; costM: number; available: boolean; reason?: string; forYear: number; exitFeeM?: number }
export const vistas = (s: GameState): Vista[] => ask<Vista[]>('puView', [], s);
export const opciones = (s: GameState): Opcion[] => ask<Opcion[]>('puOptions', [], s);
export const FOCO: Record<string, { n: string; d: string }> = { power: { n: 'Potencia', d: 'Más motor térmico y menos consumo' }, ers: { n: 'Energía', d: 'Cargar más y entregar mejor' }, reliability: { n: 'Confiabilidad', d: 'Menos roturas y mejor respuesta' } };
