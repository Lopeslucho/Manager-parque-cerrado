/**
 * Hechos de la carrera que puede citar una frase. Sólo se carga lo que es cierto en este momento: si un dato no está, las variantes que lo nombran no salen.
 * `Pista` es la parte de la sesión en vivo que se necesita (la cumple `Vivo`, de ui/screens/carrera/sesion.ts, y la versión de prueba).
 */
import { placeOf } from '../../core/mgmt/world/vars';
import type { GameState } from '../../core/types/game';
import type { SessionConfig, SessionEntry, SessionFrame, SessionResult, TrackGeom, WeatherForecast } from '../../core/types/session';
import type { TyreSet } from '../../core/types/data';
import type { Vars } from '../types';
import { nombreCurva } from './curvas';

export interface Pista {
  readonly cfg: SessionConfig; readonly geom: TrackGeom; readonly entries: SessionEntry[]; readonly mios: number[]; readonly esMio: Set<number>;
  readonly esCarrera: boolean; readonly clave: string; readonly gp: string; readonly orden: number[];
  readonly reg: { largada: number[]; vueltas: { pos: number }[][] };
  readonly sim: { frame(): SessionFrame; forecast(): WeatherForecast; readonly time: number };
  apellido(i: number): string; equipo(i: number): { id: string; name: string }; proxima(i: number): { lap: number; kind: TyreSet } | null;
}
const GOMA: Record<TyreSet, string> = { S: 'blandos', M: 'medios', H: 'duros', I: 'intermedios', W: 'goma de lluvia' };
export const nombreGoma = (k: unknown): string => GOMA[k as TyreSet] ?? 'otro juego';
const coma = (x: number, d = 1): string => x.toFixed(d).replace('.', ',');
/** puestos que suman en esta sesión */
export const suman = (v: Pista): number => (v.clave === 'SPRINT' ? v.cfg.rules.sprintPoints : v.cfg.rules.points).length;

// ───────────── Campeonato en vivo ─────────────
export interface Fila { id: string; puntos: number; victorias: number; pos: number }
export interface Tabla { pilotos: Fila[]; equipos: Fila[]; /** puntos que todavía se podrán ganar después de esta sesión */ quedan: number; fechas: number }
/** La tabla como estaba antes de esta sesión. Con menos de tres fechas corridas no hay campeonato del que hablar. */
export function tabla(s: GameState | null, clave: string): Tabla | null {
  if (!s || (clave !== 'RACE' && clave !== 'SPRINT') || !s.weekend) return null; const R = s.season.rounds, ronda = s.weekend.round, fechas = R.filter((r) => r.results.RACE).length; if (fechas < 3) return null;
  const f = (l: GameState['season']['drivers']): Fila[] => [...l].sort((a, b) => b.points - a.points || b.wins - a.wins).map((x, k) => ({ id: x.id, puntos: x.points, victorias: x.wins, pos: k + 1 }));
  let quedan = 0; for (const r of R) if (!r.results.RACE && r.status !== 'cancelled') { if (r.round > ronda) quedan += 25 + (r.sprint ? 8 : 0); else if (r.round === ronda && clave === 'SPRINT') quedan += 25; }
  return { pilotos: f(s.season.drivers), equipos: f(s.season.teams), quedan, fechas };
}
/** La tabla si la sesión terminara así: `puntos` por piloto y por equipo. */
export function proyectar(t: Tabla, hoy: Map<string, number>, cual: 'pilotos' | 'equipos'): Fila[] {
  const l = t[cual].map((x) => ({ ...x, puntos: x.puntos + (hoy.get(x.id) ?? 0) })); for (const [id, p] of hoy) if (!l.some((x) => x.id === id)) l.push({ id, puntos: p, victorias: 0, pos: 99 });
  const antes = new Map(t[cual].map((x) => [x.id, x.pos])); return l.sort((a, b) => b.puntos - a.puntos || (antes.get(a.id) ?? 99) - (antes.get(b.id) ?? 99)).map((x, k) => ({ ...x, pos: k + 1 }));
}
export const puntosHoy = (v: Pista, orden: readonly number[]): { pilotos: Map<string, number>; equipos: Map<string, number> } => {
  const P = v.clave === 'SPRINT' ? v.cfg.rules.sprintPoints : v.cfg.rules.points, pilotos = new Map<string, number>(), equipos = new Map<string, number>();
  orden.forEach((i, k) => { const p = P[k] ?? 0, e = v.entries[i]!; pilotos.set(e.driverId, p); equipos.set(e.teamId, (equipos.get(e.teamId) ?? 0) + p); }); return { pilotos, equipos };
};

// ───────────── Un auto, y otro si lo hay ─────────────
/** `fresco`: el cuadro es del instante del suceso (en un salto de vueltas ya pasó un rato y no se puede decir dónde fue). */
export function hechos(v: Pista, f: SessionFrame, i?: number, j?: number, o: { fresco?: boolean; pos?: number; tabla?: Tabla | null } = {}): Vars {
  const r: Vars = {}, put = (k: string, x: string | number | boolean | undefined | null): void => { if (x === true) r[k] = 1; else if (x !== undefined && x !== null && x !== false && x !== '') r[k] = x; };
  const c = i === undefined ? undefined : f.cars[i], d = j === undefined ? undefined : f.cars[j], n = suman(v);
  put('gp', v.gp); put('gpEn', v.gp.replace(/^Gran Premio/, 'el Gran Premio')); put('lugar', placeOf(v.cfg.circuit.id)); put('vueltasT', f.totalLaps || undefined); put('sprint', v.clave === 'SPRINT'); put('mojado', f.wetness > 0.15); put('noche', v.cfg.circuit.night === 'night');
  if (v.esCarrera) { const q = Math.max(0, f.totalLaps - f.lap + 1); r.lap = f.lap; put('quedan', q); put('final', q >= 2 && q <= 5); put('ultima', q === 1); put('inicio', f.lap <= 1); }
  if (i !== undefined && c) {
    put('q', v.apellido(i)); put('eq', v.equipo(i).name); put('gomaQ', nombreGoma(c.tyre.kind)); r.edadQ = c.tyre.age;
    const pos = o.pos ?? c.pos; put('pos', pos);
    if (v.esCarrera) {
      put('punta', pos === 1); put('podio', pos === 2 || pos === 3); put('puntos', pos <= n); put('borde', pos === n); put('fuera', pos === n + 1 || pos === n + 2); put('fondo', pos >= 15);
      const g = v.reg.largada[i]; if (g) { r.larga = g; put('ganados', g > pos && g - pos); put('perdidos', pos > g && pos - g); }
      put('iba', v.reg.vueltas[i]?.at(-1)?.pos);
    }
    if (o.fresco) {
      put('modo', c.overtakeMode); put('grava', c.surface === 'gravel'); put('pasto', c.surface === 'grass'); put('pelea', c.inBattle);
      const s = c.s, k = v.geom.corners.find((x) => s >= x.s0 - 70 && s <= x.s1 + 15); if (k) put('curva', nombreCurva(k.n, k.name)); else if (v.geom.straightZones.some((z) => (z.s0 <= z.s1 ? s >= z.s0 && s <= z.s1 : s >= z.s0 || s <= z.s1))) r.recta = 1;
    }
  }
  if (j !== undefined && d && c && i !== undefined) {
    put('o', v.apellido(j)); put('eqO', v.equipo(j).name); put('gomaO', nombreGoma(d.tyre.kind)); r.edadO = d.tyre.age; r.dGoma = d.tyre.age - c.tyre.age; put('otraGoma', d.tyre.kind !== c.tyre.kind); put('comp', v.entries[i]!.teamId === v.entries[j]!.teamId);
  }
  const t = o.tabla; if (t && i !== undefined) {
    const de = (k: number): Fila | undefined => t.pilotos.find((x) => x.id === v.entries[k]!.driverId), a = de(i); put('liderQ', a?.pos === 1 && a.puntos > 0);
    if (a && v.clave === 'RACE') { put('gana1', a.victorias === 0); put('ganaN', a.victorias > 0 && a.victorias + 1); }
    if (j !== undefined) { const b = de(j); put('liderO', b?.pos === 1 && b.puntos > 0); if (a && b && Math.abs(a.pos - b.pos) === 1 && a.puntos > 0 && b.puntos > 0 && Math.abs(a.puntos - b.puntos) <= 25 && a.puntos !== b.puntos) { r.rivalC = 1; r.difC = Math.abs(a.puntos - b.puntos); } }
  }
  return r;
}

/** Cómo queda el campeonato para uno de los tuyos y para el equipo, si se cobraran ahora los puntos. */
export function enJuego(v: Pista, t: Tabla | null, i: number, final?: SessionResult): { piloto: Vars | null; equipo: Vars | null } {
  if (!t) return { piloto: null, equipo: null }; const hoy = puntosHoy(v, v.orden); if (final) { hoy.pilotos.clear(); hoy.equipos.clear(); for (const c of final.classification) { hoy.pilotos.set(c.driverId, c.points); hoy.equipos.set(c.teamId, (hoy.equipos.get(c.teamId) ?? 0) + c.points); } }
  const e = v.entries[i]!, D = proyectar(t, hoy.pilotos, 'pilotos'), yo = D.find((x) => x.id === e.driverId), antes = t.pilotos.find((x) => x.id === e.driverId), ape = (id: string | undefined): string | undefined => { const k = v.entries.findIndex((x) => x.driverId === id); return k < 0 ? undefined : v.apellido(k); };
  let piloto: Vars | null = null;
  if (yo && antes && yo.puntos > 0) {
    const p: Vars = { campPos: yo.pos, campPts: yo.puntos }, sig = D[1], rivalAntes = t.pilotos[antes.pos - 2], dif = (id: string): number => (hoy.pilotos.get(e.driverId) ?? 0) - (hoy.pilotos.get(id) ?? 0);
    if (yo.pos === 1 && sig) { p.campVent = yo.puntos - sig.puntos; if (yo.puntos - sig.puntos > t.quedan) { p.tituloHoy = 1; p.campeon = 1; } else if (yo.puntos > sig.puntos && (antes.pos !== 1 || final)) p.lidera = 1; }
    else if (yo.pos < antes.pos) { const r = ape(D[yo.pos]?.id); if (r && (t.pilotos.find((x) => x.id === D[yo.pos]!.id)?.pos ?? 99) < antes.pos) { p.sube = 1; p.campRival = r; } }
    else if (yo.pos > antes.pos) { const r = ape(D[yo.pos - 2]?.id); if (r && (t.pilotos.find((x) => x.id === D[yo.pos - 2]!.id)?.pos ?? 0) > antes.pos) { p.baja = 1; p.campRival = r; } }
    else if (rivalAntes && rivalAntes.puntos - antes.puntos <= 40 && ape(rivalAntes.id)) { const d = dif(rivalAntes.id); if (d) { p[d > 0 ? 'corta' : 'pierde'] = 1; p.campCorte = Math.abs(d); p.campRival = ape(rivalAntes.id)!; } }
    if (Object.keys(p).length > 2) piloto = p;
  }
  const E = proyectar(t, hoy.equipos, 'equipos'), eq = E.find((x) => x.id === e.teamId), eqA = t.equipos.find((x) => x.id === e.teamId); let equipo: Vars | null = null;
  if (eq && eqA) {
    const h = hoy.equipos.get(e.teamId) ?? 0, q: Vars = { eq: v.equipo(i).name, eqPos: eq.pos, eqHoy: h }, nombre = (id: string | undefined): string | undefined => { const k = v.entries.findIndex((x) => x.teamId === id); return k < 0 ? undefined : v.equipo(k).name; };
    if (eq.pos < eqA.pos) { const r = nombre(E[eq.pos]?.id); if (r) { q.subeE = 1; q.eqRival = r; } } else if (eq.pos > eqA.pos) { const r = nombre(E[eq.pos - 2]?.id); if (r) { q.bajaE = 1; q.eqRival = r; } }
    const suma = v.mios.filter((k) => (hoy.pilotos.get(v.entries[k]!.driverId) ?? 0) > 0); if (h && suma.length === 2) q.sumaE = 1; else if (h && suma.length === 1 && suma[0] === i && v.mios.length > 1) q.unoE = 1;
    if (Object.keys(q).length > 3) equipo = q;
  }
  return { piloto, equipo };
}

/** La próxima lluvia que vale la pena avisar, según el pronóstico público, si cae antes de que termine la carrera. */
export function lluviaCerca(v: Pista, f: SessionFrame, vuelta: number): Vars | null {
  if (f.weather.rain > 0.05 || f.wetness > 0.05) return null; const fin = f.t + Math.max(0, f.totalLaps - f.lap) * vuelta, x = v.sim.forecast().points.find((p) => p.t > f.t + 180 && p.t < Math.min(fin, f.t + 2700) && p.rainProb >= 0.35); if (!x) return null;
  return { lluMin: Math.max(5, Math.round((x.t - f.t) / 300) * 5), lluProb: `${Math.round(x.rainProb * 10) * 10} %` };
}
export { coma };
