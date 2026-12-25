/** Guion técnico del documental: convierte los momentos del año en planos (qué se ve, qué se lee y cuánto dura). */
import { CIRCUITS, CIRCUIT_BY_ID } from '@core/data';
import { documentary, sceneOf } from '@core/mgmt/world/documentary';
import type { GameState, Moment, SessionCarResult, StandingRow } from '@core/types';
import { addDays, diffDays } from '@core/util/dates';
import { gpShort, history, lower, plural, raced, togo, upper } from '../clasificacion/comun';

export type Visual =
  | { k: 'pista'; circuit: string; cars?: SessionCarResult[]; podium?: string[] }
  | { k: 'cascos'; ids: string[] } | { k: 'persona'; name: string; role?: string }
  | { k: 'hoja'; from: string; subject: string; mark?: string } | { k: 'placa' } | { k: 'auto' };
export interface Plano { id: string; date: string; title: string; text: string; weight: number; bad: boolean; v: Visual; s: number }
export interface Punto { date: string; pos: number; gp: string }
export interface Peli { year: number; team: string; reason: 'season' | 'fired'; trailer: boolean; planos: Plano[]; curva: Punto[]; meta?: number; costs: string[]; gone: string[]; closing: string; pos?: number; points?: number; teams: number; from: string; to: string; /** pista del afiche si ninguna escena tiene la suya: donde cerró el año */ home: string }

const BAD = /zero|clash|dsq|Flop|Fail|Sacked|Poached|Gone|Broken|contradiction|scandal|spy|ultimatum|sale|fired|contractEnd|admin|capBreach/;
const PAPEL: Record<string, [string, string]> = { 'mom.ultimatum': ['El directorio', 'Un número y una fecha'], 'mom.fired': ['El directorio', 'Fin de la relación'], 'mom.contractEnd': ['Recursos humanos', 'Vencimiento de contrato'], 'mom.saleTalks': ['Los dueños', 'Conversaciones en curso'], 'mom.admin': ['Los administradores', 'Inventario'], 'mom.newOwner': ['Los dueños', 'Cambio de propietario'], 'mom.capBreach': ['FIA, control de costos', 'Exceso del tope'], 'mom.scandal': ['FIA, comisarios', 'Documentos ajenos'], 'mom.dsq': ['FIA, comisarios', 'Descalificación'], 'race.dsq': ['FIA, comisarios', 'Descalificación'], 'mom.protestWon': ['FIA, comisarios', 'Protesta aceptada'], 'mom.voteWon': ['La Comisión de la F1', 'Resultado de la votación'] };
/** circuitos sin foto de satélite en public/tracks */
const SIN_FOTO = new Set(['portimao', 'istanbul', 'paul-ricard', 'hockenheim', 'nurburgring', 'sepang', 'buenos-aires', 'kyalami', 'estoril', 'mugello', 'magny-cours', 'indianapolis']);
const flat = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const dot = (t: string): string => (/[.!?…»]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`);
/** segundos de un plano: lo que se tarda en leerlo sin apuro */
const time = (t: string): number => Math.max(6.5, Math.min(13, 3.6 + t.split(/\s+/).length * 0.3));

const byName = (s: GameState, n: unknown): string | undefined => (typeof n === 'string' ? Object.values(s.drivers).find((d) => `${d.first} ${d.last}` === n)?.id : undefined);
function place(s: GameState, m: Moment, year: number): string | undefined {
  const r = m.round != null ? (year === s.season.year ? s.season.rounds.find((x) => x.round === m.round)?.circuit : s.archive.find((a) => a.year === year)?.rounds[m.round - 1]?.circuit) : undefined, t = flat(String(m.vars.gp ?? m.vars.lugar ?? ''));
  if (r) return r; if (!t) return undefined;
  return (year === s.season.year ? s.season.rounds.find((x) => flat(x.gpName) === t || flat(gpShort(x)) === t)?.circuit : undefined) ?? CIRCUITS.find((c) => [c.shortName, c.name, c.city].some((x) => flat(x) === t))?.id;
}
function visual(s: GameState, m: Moment, year: number): Visual {
  const v = m.vars, dr = [v.piloto, v.companero, v.reemplazo].map((x) => byName(s, x)).filter((x): x is string => !!x), at = place(s, m, year);
  if (m.key === 'mom.choice') return { k: 'hoja', from: String(v.de ?? 'Correo'), subject: String(v.asunto ?? ''), mark: String(v.opcion ?? '') };
  if (PAPEL[m.key]) return { k: 'hoja', from: PAPEL[m.key]![0], subject: PAPEL[m.key]![1] };
  if (/clash|driverSwap|driverSacked|retirement/.test(m.key) && dr.length) return { k: 'cascos', ids: dr };
  if (at && /win|Win|podium|zero|title|upgrade/.test(m.key)) {
    const r = year === s.season.year ? s.season.rounds.find((x) => x.circuit === at)?.results.RACE : undefined, old = s.archive.find((a) => a.year === year)?.rounds.find((x) => x.circuit === at);
    return { k: 'pista', circuit: at, ...(r ? { cars: r.classification.filter((c) => c.teamId === s.playerTeam) } : {}), ...(old ? { podium: old.podium } : {}) };
  }
  if (/staff|voice/.test(m.key) && (v.staff ?? v.nombre)) return { k: 'persona', name: String(v.staff ?? v.nombre), role: String(v.rol ?? v.area ?? '') };
  if (/^moment\./.test(m.key)) return { k: 'auto' };
  if (/promise|contradiction/.test(m.key) && dr.length) return { k: 'cascos', ids: dr };
  return { k: 'placa' };
}
/** El relato del motor, arreglado para leerse en pantalla: sin «Una decisión» genérica y con las frases cerradas. */
function words(m: Moment, title: string, text: string): [string, string] {
  const v = m.vars;
  if (m.key === 'mom.choice') return [String(v.asunto ?? title).replace(/[«»]/g, ''), `Decidiste vos: ${lower(dot(String(v.opcion ?? '')))}`];
  if (m.key === 'mom.fired' && v.motivo) return [title, `${v.equipo} te comunica que no sigue con vos. El motivo que dan: ${lower(dot(String(v.motivo)))}`];
  if (m.key === 'mom.win') return [Number(v.grilla) === 1 ? 'Pole y victoria' : title, `${v.piloto} gana el ${v.gp}, ${Number(v.grilla) === 1 ? 'largando desde la pole' : `largando ${v.grilla}.º`}.`];
  return [title, dot(text)];
}
/** Puesto en el campeonato después de cada fecha. De los años archivados quedan los puntos por carrera: la fecha se estima. */
function curve(s: GameState, year: number): Punto[] {
  if (year === s.season.year && raced(s).length) { const h = history(s, 'teams'); return h.rounds.map((r, i) => ({ date: r.dates[1], pos: h.pos[s.playerTeam]?.[i] ?? 0, gp: gpShort(r) })).filter((x) => x.pos); }
  const a = s.archive.find((x) => x.year === year); if (!a) return [];
  const tm = teamOf(s, year), n = a.rounds.length, sum = new Map<string, number>(a.teams.map((t) => [t.id, 0])), at = (i: number): string => { const m = s.moments.find((x) => x.round === i + 1 && x.date.startsWith(String(year))); return m?.date ?? addDays(`${year}-03-08`, Math.round((i / Math.max(1, n - 1)) * 273)); };
  return a.rounds.map((r, i) => { for (const t of a.teams) sum.set(t.id, sum.get(t.id)! + (t.perRound[i] ?? 0)); const me = sum.get(tm) ?? 0; return { date: at(i), pos: 1 + [...sum.values()].filter((x) => x > me).length, gp: gpShort(r) }; });
}
export const teamOf = (s: GameState, year: number): string => s.manager.career.find((c) => c.year === year)?.team ?? s.playerTeam;

export function film(s: GameState, year: number, reason: 'season' | 'fired'): Peli {
  const d = documentary(s, year, reason), tm = teamOf(s, year), live = year === s.season.year && togo(s).length > 0 && !s.manager.unemployed && reason === 'season', row: StandingRow | undefined = (year === s.season.year && !s.archive.some((a) => a.year === year) ? s.season.teams : (s.archive.find((a) => a.year === year)?.teams ?? [])).find((r) => r.id === tm);
  const L = s.moments.filter((m) => m.date.startsWith(String(year))), used = new Set<Moment>();
  const planos = d.scenes.map((sc, i): Plano | null => {
    const m = L.find((x) => x.date === sc.date && x.weight === sc.weight && !used.has(x) && sceneOf(x)?.text === sc.text); if (!m) return null; used.add(m);
    const [title, text] = words(m, sc.title, sc.text); return { id: `${i}`, date: sc.date, title, text, weight: sc.weight, bad: BAD.test(m.key), v: visual(s, m, year), s: time(`${title} ${text}`) };
  }).filter((x): x is Plano => !!x);
  const curva = curve(s, year), t = s.teams[tm]!, left = togo(s).length, kept = s.commitments.filter((c) => c.madeOn.startsWith(String(year)) && c.status === 'kept').length, broken = s.commitments.filter((c) => c.madeOn.startsWith(String(year)) && c.status === 'broken').length;
  const closing = [row && (row.points || curva.length) ? (live ? `${t.name} va ${row.pos}.º con ${plural(row.points, 'punto', 'puntos')}. ${left === 1 ? 'Falta una fecha' : `Faltan ${left} fechas`}.` : `${t.name} terminó ${row.pos}.º con ${plural(row.points, 'punto', 'puntos')}.`) : '', kept + broken ? `De ${plural(kept + broken, 'promesa', 'promesas')}, ${kept === 0 ? 'no cumpliste ninguna' : kept === kept + broken ? 'cumpliste todas' : `cumpliste ${kept}`}.` : '', live ? 'El final todavía no está filmado.' : reason === 'fired' ? 'El equipo va a seguir sin vos. La pregunta es qué te llevás.' : 'El primero de enero, el marcador vuelve a cero.'].filter(Boolean).join('\n');
  const from = [planos[0]?.date, curva[0]?.date, `${year}-02-01`].filter((x): x is string => !!x).sort()[0]!, to = [planos.at(-1)?.date, live ? `${year}-12-06` : curva.at(-1)?.date, live ? undefined : `${year}-12-10`].filter((x): x is string => !!x).sort().at(-1)!;
  return { year, team: tm, reason, trailer: live, planos, curva, ...(year === s.year && t.board ? { meta: t.board.targetPos } : {}), costs: d.costs, gone: d.gone, closing, ...(row ? { pos: row.pos, points: row.points } : {}), teams: s.teamOrder.length, from, to, home: (raced(s).at(-1)?.r.circuit && year === s.season.year ? [...raced(s)].reverse().map((x) => x.r.circuit) : [...(s.archive.find((a) => a.year === year)?.rounds ?? [])].reverse().map((x) => x.circuit)).find((c) => !SIN_FOTO.has(c)) ?? 'interlagos' };
}
/** años con algo para mostrar, del más nuevo al más viejo */
export const years = (s: GameState): number[] => [...new Set([s.year, ...s.archive.map((a) => a.year)])].filter((y) => s.moments.some((m) => m.date.startsWith(String(y)) && sceneOf(m))).sort((a, b) => b - a);
export const frac = (p: Pick<Peli, 'from' | 'to'>, d: string): number => Math.max(0, Math.min(1, diffDays(p.from, d) / Math.max(1, diffDays(p.from, p.to))));
export const lugar = (id: string): string => CIRCUIT_BY_ID[id]?.name ?? id;
export { upper };
