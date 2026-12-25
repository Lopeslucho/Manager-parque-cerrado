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
/** Reparto de lo que hay hasta fin de año: primero se gasta el cupo y lo usado; la sanción aparece sólo cuando ya no queda vida útil. */
function corre(rs: RoundState[], f: Fila, plan: Map<number, number>): { l: Tramo[]; /** primera carrera sin nada para poner */ seco: number; /** carrera desde la que el cupo está gastado */ cupo: number } {
  const have = f.pool.map((x) => ({ n: x.u.index, w: x.u.wear, act: x.i === f.act })), l: Tramo[] = []; let nuevos = Math.max(0, f.limit - f.used), next = Math.max(f.used, ...have.map((x) => x.n)) + 1, cur = have.find((x) => x.act), seco = -1, cupo = nuevos ? -1 : 0;
  const saca = (): void => { cur = { n: next++, w: 0, act: true }; have.push(cur); };
  rs.forEach((r, k) => {
    let nuevo = false, sancion = plan.get(r.round); const ult = k === rs.length - 1;
    if (sancion) { saca(); nuevo = true; }
    else if (!cur || cur.w + f.porGp > (ult ? 1 : FIN + 0.06)) {
      const old = have.filter((x) => x !== cur && x.w + f.porGp <= (ult ? 1 : FIN + 0.06)).sort((a, b) => a.w - b.w)[0];
      if (nuevos > 0 && (!old || (circ(r)?.powerSens ?? 50) >= 50)) { nuevos--; saca(); nuevo = true; if (!nuevos) cupo = k; } else if (old) cur = old; else { if (seco < 0) seco = k; sancion = 0; }
    }
    if (cur) { cur.w = Math.min(1, cur.w + f.porGp); l.push({ r, n: cur.n, wear: cur.w, nuevo, sancion: sancion || undefined }); }
  });
  return { l, seco, cupo };
}
export function reparto(s: GameState, f: Fila): { l: Tramo[]; sanciones: Tramo[] } {
  const rs = upcoming(s).filter((r) => r.status !== 'done'), plan = new Map<number, number>(); let x = corre(rs, f, plan);
  for (let n = 0; n < 3 && x.seco >= 0; n++) { // mientras falte, se paga donde menos duele, entre que se gasta el cupo y que no queda nada
    const best = rs.slice(Math.max(0, Math.min(x.cupo < 0 ? 0 : x.cupo + (f.limit > f.used ? 1 : 0), x.seco)), x.seco + 1).filter((r) => !plan.has(r.round)).sort((a, b) => conviene(b) - conviene(a))[0]; if (!best) break;
    plan.set(best.round, plan.size || f.pen === 5 ? 5 : 10); x = corre(rs, f, plan);
  }
  return { l: x.l, sanciones: x.l.filter((q) => q.sancion) };
}
/** el elemento que manda en cada grupo: el que antes se queda sin vida */
export const critico = (rows: Fila[], els: El[]): Fila => rows.filter((r) => els.includes(r.type)).sort((a, b) => a.total - b.total)[0]!;

// ───────────── Motoristas ─────────────
export interface Vista { pu: string; ratings: Record<string, number>; lapS: number; err: number; mine: boolean }
export interface Opcion { pu: string; costM: number; available: boolean; reason?: string; forYear: number; exitFeeM?: number }
export const vistas = (s: GameState): Vista[] => ask<Vista[]>('puView', [], s);
export const opciones = (s: GameState): Opcion[] => ask<Opcion[]>('puOptions', [], s);
export const FOCO: Record<string, { n: string; d: string }> = { power: { n: 'Potencia', d: 'Más motor térmico y menos consumo' }, ers: { n: 'Energía', d: 'Cargar más y entregar mejor' }, reliability: { n: 'Confiabilidad', d: 'Menos roturas y mejor respuesta' } };
