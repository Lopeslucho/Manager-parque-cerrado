/** Lecturas del plantel: qué lugar ocupa cada área en la parrilla, quién la sostiene, a quién le sirve y qué se vence. */
import type { GameState, InboxItem, Staff, StaffRole, TeamId } from '@core/types';
import { diffDays, fechaCorta } from '@core/util/dates';
import { dinero } from '@core/util/format';
import { ask, negFor, plantel, ROL } from '../pilotos/gente';

export const AREAS: { id: string; n: string; head: StaffRole; roles: StaffRole[] }[] = [
  { id: 'tecnica', n: 'El auto', head: 'technicalDirector', roles: ['headAero', 'chiefDesigner', 'headPerformance', 'headPU'] },
  { id: 'pista', n: 'La pista', head: 'sportingDirector', roles: ['raceEngineer', 'headStrategy', 'pitCrewChief'] },
  { id: 'negocio', n: 'El negocio y el futuro', head: 'commercialDirector', roles: ['academyDirector', 'scout'] },
];
export const cupo = (r: StaffRole): number => (r === 'raceEngineer' || r === 'scout' ? 2 : 1);
/** los puestos que este equipo necesita cubrir; la jefatura de motores sólo existe si el motor es propio */
export const puestos = (s: GameState): StaffRole[] => AREAS.flatMap((a) => [a.head, ...a.roles]).filter((r) => r !== 'headPU' || s.teams[s.playerTeam]!.pu.works || plantel(s, s.teams[s.playerTeam]!, 'headPU').length > 0);
/** Clave de ruta y de título: el puesto con artículo */
export const EL: Record<StaffRole, string> = { teamPrincipal: 'la jefatura', technicalDirector: 'la dirección técnica', headAero: 'la aerodinámica', chiefDesigner: 'el diseño', headPerformance: 'el rendimiento del auto', headStrategy: 'la estrategia', sportingDirector: 'la dirección deportiva', raceEngineer: 'la ingeniería de pista', pitCrewChief: 'la jefatura de boxes', commercialDirector: 'la dirección comercial', academyDirector: 'la academia', scout: 'el ojeo', headPU: 'el motor' };

const efecto = (s: GameState, t: TeamId, r: StaffRole): number => ask<number>('staffEffect', 45, s, t, r);
/** nivel de los once en un área y tu puesto */
export function area(s: GameState, r: StaffRole): { rank: number; all: { id: TeamId; v: number }[] } { const all = (r === 'headPU' ? s.teamOrder.filter((t) => s.teams[t]!.pu.works) : s.teamOrder).map((id) => ({ id, v: efecto(s, id, r) })), me = all.find((x) => x.id === s.playerTeam)?.v ?? 0; return { all, rank: 1 + all.filter((x) => x.v > me + 0.05).length }; }
/** el puesto que tendría el área si esa persona no estuviera */
export function sinEsa(s: GameState, p: Staff): number { const t = s.teams[s.playerTeam]!, v = efecto({ ...s, teams: { ...s.teams, [t.id]: { ...t, staff: t.staff.filter((x) => x !== p.id) } } }, t.id, p.role); return 1 + area(s, p.role).all.filter((x) => x.id !== t.id && x.v > v + 0.05).length; }

/** correo con una oferta de otro equipo que todavía no contestaste */
export const llamado = (s: GameState, p: Staff): InboxItem | undefined => s.inbox.find((m) => !m.chosen && (!m.expires || m.expires >= s.date) && m.choices?.some((c) => c.action?.startsWith(`people:matchStaff:${p.id}:`)));
export const rumores = (s: GameState, p: Staff): string[] => [...new Set(s.market.rumors.filter((r) => r.about.includes(p.id) && diffDays(r.date, s.date) < 75).map((r) => String(r.vars.rival ?? '')).filter(Boolean))];
/** A quién le mejoraría el área de forma clara y tiene con qué convencer: lectura de recursos humanos, no una certeza */
export function leSirve(s: GameState, p: Staff): TeamId[] {
  if (p.next) return []; const mio = ask<number>('personEffect', 0, s, p), pact = (t: TeamId): boolean => s.date <= String(s.flags[`world:pact.${t}`] ?? '');
  return s.teamOrder.filter((t) => t !== s.playerTeam && !pact(t) && efecto(s, t, p.role) < mio - 4).map((t) => ({ t, i: ask<number>('staffInterest', 0, s, p, t) })).filter((x) => x.i > 48).sort((a, b) => b.i - a.i).slice(0, 3).map((x) => x.t);
}
export const vence = (s: GameState, p: Staff): boolean => !!p.contract && p.contract.until <= s.year;
export const llegan = (s: GameState, r?: StaffRole): Staff[] => Object.values(s.staff).filter((p) => p.next?.team === s.playerTeam && (!r || p.role === r));

export interface Tema { w: number; tone?: 'bad' | 'warn'; sel: string; t: string; d: string }
/** Lo que hay que resolver con la gente, de lo más urgente a lo menos */
export function temas(s: GameState): Tema[] {
  const t = s.teams[s.playerTeam]!, o: Tema[] = [], gente = t.staff.map((x) => s.staff[x]).filter((p): p is Staff => !!p), left = diffDays(s.date, `${s.year}-12-31`);
  for (const p of gente) {
    const m = llamado(s, p), n = negFor(s, p.id); if (m) { const who = m.subject.replace(/^.*llamaron de /i, ''); o.push({ w: 100, tone: 'bad', sel: p.id, t: `${who} quiere llevarse a ${p.name}`, d: `${ROL[p.role]}. ${m.expires ? `Contesta el ${fechaCorta(m.expires)}.` : 'Espera tu respuesta.'}` }); continue; }
    if (n) { o.push({ w: n.status === 'agreed' ? 95 : 70, tone: 'warn', sel: p.id, t: n.status === 'agreed' ? `Falta tu firma para que siga ${p.name}` : `Estás negociando con ${p.name}`, d: `${ROL[p.role]}.` }); continue; }
    if (vence(s, p) && !p.next) o.push({ w: left < 130 ? 85 : 55, tone: 'warn', sel: p.id, t: `El contrato de ${p.name} termina en diciembre`, d: `${ROL[p.role]}. Desde enero queda libre y se puede ir sin receso.` });
    else if (p.morale < 42) o.push({ w: 60, tone: 'warn', sel: p.id, t: `${p.name} no la está pasando bien`, d: `${ROL[p.role]}. Rinde menos y escucha ofertas.` });
  }
  for (const r of puestos(s)) { const falta = cupo(r) - plantel(s, t, r).length, nx = llegan(s, r)[0]; if (falta > 0) o.push({ w: nx ? 40 : 90, tone: nx ? undefined : 'bad', sel: r, t: nx ? `${nx.name} llega el ${fechaCorta(nx.next!.from)}` : falta > 1 ? `${ROL[r]}: ${falta} puestos vacíos` : `Nadie a cargo de ${EL[r]}`, d: nx ? `${ROL[r]}. Hasta entonces hay un interino.` : 'Lo cubre un interino, y se nota.' }); }
  return o.sort((a, b) => b.w - a.w);
}
export const masa = (s: GameState): { hoy: number; tope: number | null } => { const hoy = s.teams[s.playerTeam]!.staff.reduce((a, id) => a + (s.staff[id]?.contract?.salaryM ?? 0), 0), b = ask<{ staffM: number } | null>('salaryBudget', null, s, s.playerTeam); return { hoy, tope: b?.staffM ?? null }; };
export const sueldo = (m: number): string => (m < 1 ? `US$ ${Math.round(m * 100) * 10} mil` : dinero(m));
