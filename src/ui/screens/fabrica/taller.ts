/** Cuentas del taller: qué repuestos hay de cada pieza, cuánto aguanta lo que está montado y cuándo llega lo que se está haciendo. */
import type { FacilityKey, GameState, ISODate, PartDesign, PartType, PartUnit, RoundState, Team } from '@core/types';
import { addDays, diffDays } from '@core/util/dates';
import { query } from '@app/api';
import { designOf, gainS, making, mine, PARTS, roundFor, upcoming } from '../auto/comun';

/** kilómetros que hace un auto en un fin de semana normal: carrera, clasificación y prácticas (estimación propia sobre las partidas simuladas) */
const KM_FIN = 470;
/** por debajo de esto conviene no salir a correr con la pieza */
const GASTADA = 30;
export type Estado = 'montada' | 'lista' | 'gastada' | 'rota' | 'camino' | 'descarte';
export const estadoDe = (s: GameState, u: PartUnit): Estado => (making(s, u) ? 'camino' : u.condition < 6 ? 'descarte' : u.broken ? 'rota' : u.fittedTo !== undefined ? 'montada' : u.condition > 42 ? 'lista' : 'gastada');
/** cuántas carreras más aguanta al ritmo que viene gastándose; null si todavía no se sabe */
export const aguanta = (u: PartUnit): number | null => { if (u.km < 200 || u.condition >= 99) return null; const porKm = (100 - u.condition) / u.km; return Math.max(0, Math.floor((u.condition - GASTADA) / (porKm * KM_FIN))); };

/** próximo cierre obligatorio de la fábrica (o el que está corriendo) */
export function cierre(s: GameState): { from: ISODate; to: ISODate; now: boolean } | null {
  if (s.flags['core:shutdown'] === true) { const e = s.events.filter((x) => x.type === 'core:shutdownEnd' && x.date > s.date).sort((a, b) => (a.date < b.date ? -1 : 1))[0]; return { from: s.date, to: e ? addDays(e.date, -1) : s.date, now: true }; }
  const e = s.events.filter((x) => x.type === 'core:shutdownStart' && x.date >= s.date).sort((a, b) => (a.date < b.date ? -1 : 1))[0]; return e ? { from: e.date, to: String(e.data?.until ?? addDays(e.date, 13)), now: false } : null;
}
/** la fecha de salida con el cierre obligatorio ya contado */
export const sale = (s: GameState, d: ISODate): ISODate => { const c = cierre(s); return c && d >= c.from ? addDays(d, diffDays(c.from, c.to) + 1) : d; };

export interface Renglon { type: PartType; vig?: PartDesign; autos: (PartUnit | undefined)[]; box: PartUnit[]; camino: PartUnit[]; viejas: PartUnit[]; malas: PartUnit[]; meta: number; listos: number; /** hay algo mejor en el box que lo que llevan los dos autos */ sinMontar: boolean; /** autos que siguen con la pieza gastada */ cambiar: number[]; tono: 'bien' | 'justo' | 'corto' | 'nada'; frase: string }
/** el mejor diseño del año, según lo que el equipo cree */
export function vigente(s: GameState, t: Team, type: PartType): PartDesign | undefined {
  const l = t.designs.filter((d) => d.type === type && d.year === s.year && !d.withdrawn && !d.trackType); if (l.length < 2) return l[0];
  return l.map((d) => ({ d, v: gainS(s, d, l[0]) ?? 0 })).sort((a, b) => b.v - a.v || b.d.version - a.d.version)[0]!.d;
}
export function stock(s: GameState): Renglon[] {
  const t = mine(s), v = query('factoryView', (a) => a.factoryView(s), null), next = upcoming(s)[0];
  return PARTS.map((type) => {
    const vig = vigente(s, t, type), units = t.units.filter((u) => designOf(t, u.designId)?.type === type), autos = ([0, 1] as const).map((c) => units.find((u) => u.fittedTo === c)), meta = Math.max(1, (v?.targets[type] ?? 3) - 2);
    const libres = units.filter((u) => u.fittedTo === undefined), camino = libres.filter((u) => estadoDe(s, u) === 'camino').sort((a, b) => (a.readyOn! < b.readyOn! ? -1 : 1)), sanas = libres.filter((u) => estadoDe(s, u) === 'lista' && !designOf(t, u.designId)?.withdrawn);
    const base = vig?.id, box = sanas.filter((u) => u.designId === base), viejas = sanas.filter((u) => u.designId !== base), malas = libres.filter((u) => ['gastada', 'rota'].includes(estadoDe(s, u)));
    const listos = box.length, llega = camino.find((u) => next && sale(s, u.readyOn!) <= next.dates[0]);
    const tono = listos >= meta ? 'bien' : listos > 0 ? 'justo' : llega || viejas.length ? 'corto' : 'nada';
    const sinMontar = box.length > 0 && autos.every((u) => u && u.designId !== base);
    const cambiar = autos.flatMap((u, i) => (u && u.condition < GASTADA ? [i] : []));
    const frase = cambiar.length && box.length ? `Hay repuesto: montalo en ${cambiar.length === 2 ? 'los dos autos' : 'ese auto'}` : cambiar.length ? 'Gastada y sin repuesto' : sinMontar ? `${listos === 1 ? 'Hay una nueva' : `Hay ${listos} nuevas`} sin montar` : listos >= meta ? (listos > meta ? `${listos} de repuesto` : meta === 1 ? 'Un repuesto, lo justo' : `${listos} de repuesto, lo justo`) : listos > 0 ? `Queda ${listos} de los ${meta} que conviene tener` : llega ? 'Sin repuesto hoy; el que viene llega a tiempo' : viejas.length ? 'De repuesto sólo hay una versión vieja' : 'Sin repuesto: un golpe y se arma algo de apuro';
    return { type, vig, autos, box, camino, viejas, malas, meta, listos, sinMontar, cambiar, tono, frase };
  });
}
export const PESO: Record<Renglon['tono'], number> = { nada: 3, corto: 2, justo: 1, bien: 0 };
export const llegaA = (s: GameState, d: ISODate): RoundState | null => roundFor(s, sale(s, d));

// ───────────── Instalaciones ─────────────
export const OBRAS: FacilityKey[] = ['windTunnel', 'cfd', 'designOffice', 'factory', 'simulator', 'pitTraining', 'academy', 'hq'];
export const OBRA: Record<FacilityKey, { n: string; the: string; para: string; /** pantalla donde se nota */ to: string; ver: string }> = {
  windTunnel: { n: 'Túnel de viento', the: 'el túnel de viento', para: 'Que lo que promete el diseño aparezca en la pista.', to: 'desarrollo', ver: 'Ver desarrollo' }, cfd: { n: 'Centro de cálculo', the: 'el centro de cálculo', para: 'Que cada proyecto pase antes por la etapa de cálculo.', to: 'desarrollo', ver: 'Ver desarrollo' },
  designOffice: { n: 'Oficina técnica', the: 'la oficina técnica', para: 'Que la misma gente saque más planos.', to: 'desarrollo', ver: 'Ver desarrollo' }, factory: { n: 'Taller', the: 'el taller', para: 'Piezas antes, más baratas y más a la vez.', to: 'fabrica', ver: 'Ver el taller' },
  simulator: { n: 'Simulador', the: 'el simulador', para: 'Llegar al viernes con el auto casi puesto a punto.', to: 'finde', ver: 'Ver el fin de semana' }, pitTraining: { n: 'Centro de paradas', the: 'el centro de paradas', para: 'Paradas más rápidas y menos tuercas trabadas.', to: 'boxes', ver: 'Ver boxes' },
  academy: { n: 'Academia', the: 'la academia', para: 'Juveniles que crecen y quieren venir.', to: 'academia', ver: 'Ver la academia' }, hq: { n: 'Sede', the: 'la sede', para: 'Lugar para más ingenieros y visitas que cierran contratos.', to: 'patrocinadores', ver: 'Ver patrocinadores' },
};
export interface InfoObra { level: number; next?: { costM: number; days: number; capYearM?: number; effectKeys: string[] }; upkeepM: number; effect: string }
export const info = (s: GameState, k: FacilityKey): InfoObra | null => query('facilityInfo', (a) => a.facilityInfo(s, k) as InfoObra, null);
/** la misma consulta con la instalación un nivel más arriba: sirve para decir qué cambia, sin tocar la partida */
export const conObra = (s: GameState, k: FacilityKey): InfoObra | null => { const t = mine(s), f = t.facilities[k]; return info({ ...s, teams: { ...s.teams, [t.id]: { ...t, facilities: { ...t.facilities, [k]: { level: f.level + 1, condition: 100 } } } } }, k); };
/** puesto entre los once: 1 = la mejor de la parrilla */
export const puesto = (s: GameState, k: FacilityKey): number => { const me = mine(s).facilities[k].level; return 1 + s.teamOrder.filter((x) => s.teams[x]!.facilities[k].level > me).length; };
