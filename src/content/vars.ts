/**
 * Variables del guion. Las básicas y las de los actores las arma src/core/mgmt/world/vars.ts; acá se agregan nombres de la fábrica,
 * los hechos de la última carrera y la situación de cada piloto, para que todo texto pueda apoyarse en algo que pasó.
 */
import { diffDays } from '../core/util/dates';
import { driverStanding, player, staffOf, teamDrivers, teammate, upcomingRound } from '../core/mgmt/common';
import type { StaffRole } from '../core/types/data';
import type { GameState } from '../core/types/game';
import { baseVars as worldBase, driverVars, placeOf } from '../core/mgmt/world/vars';
import { VOICE_NAMES, VOICE_VAR, type VoiceRole } from './cast';
import type { Actors, Vars } from './types';

/** Última carrera corrida: cuenta desde que baja la bandera, aunque la fecha siga abierta. */
export const ultima = (s: GameState): GameState['season']['rounds'][number] | null => [...s.season.rounds].reverse().find(r => r.results.RACE) ?? null;
/** Cómo se nombra al motorista al hablar: «Ferrari», no «Ferrari Gestione Sportiva». */
export const motorCorto = (s: GameState, pu: string): string => (s.puMakers[pu]?.maker ?? 'el motorista').split(' / ')[0]!.replace(/(-AMG)? (Gestione Sportiva|High Performance Powertrains|Racing Corporation|Formula Racing|Powertrains)$/, '');
/** Nombre del área, sin género: firma cuando el puesto está vacante. */
export const AREA: Record<StaffRole, string> = {
  teamPrincipal: 'Jefatura de equipo', technicalDirector: 'Dirección técnica', headAero: 'Aerodinámica', chiefDesigner: 'Diseño', headPerformance: 'Rendimiento en pista',
  headStrategy: 'Estrategia', sportingDirector: 'Dirección deportiva', raceEngineer: 'Ingeniería de carrera', pitCrewChief: 'Jefatura de boxes', commercialDirector: 'Área comercial',
  academyDirector: 'Academia', scout: 'Ojeo', headPU: 'Unidad de potencia',
};
const nombre = (s: GameState, r: StaffRole): string => staffOf(s, s.playerTeam, r)?.name ?? AREA[r];

/** Lo que se agrega a las variables básicas. Siempre están todas. */
export function extraVars(s: GameState): Vars {
  const t = player(s), last = ultima(s), up = upcomingRound(s), ds = teamDrivers(s, t), res = last?.results.RACE?.classification.filter(c => c.teamId === t.id) ?? [];
  const best = res.filter(c => c.status === 'finished').sort((a, b) => a.pos - b.pos)[0], row = s.season.teams.find(r => r.id === t.id), i = last ? last.round - 1 : -1;
  const v: Vars = {
    motorista: motorCorto(s, t.pu.pu), dt: nombre(s, 'technicalDirector'), jefeAero: nombre(s, 'headAero'), disenador: nombre(s, 'chiefDesigner'), jefeRendimiento: nombre(s, 'headPerformance'), estratega: nombre(s, 'headStrategy'),
    directorDeportivo: nombre(s, 'sportingDirector'), jefeBoxes: nombre(s, 'pitCrewChief'), comercial: nombre(s, 'commercialDirector'), directorAcademia: nombre(s, 'academyDirector'), ojeador: nombre(s, 'scout'),
    dueno: dueno(String(s.flags[`biz.owner.${t.id}`] ?? 'el directorio')), chasis: t.chassis, anioProx: s.year + 1, objetivo: t.board.targetPos, puntos: row?.points ?? 0,
    ultimoGp: last?.gpName ?? 'la última carrera', ultimoLugar: last ? placeOf(last.circuit) : 'los ensayos', ultimosPuntos: (i >= 0 ? row?.perRound[i] : 0) ?? 0, mejorPos: best?.pos ?? 0, abandonos: res.filter(c => c.status === 'dnf').length,
    proximoLugar: up ? placeOf(up.circuit) : 'los ensayos', diasGp: up ? Math.max(0, diffDays(s.date, up.dates[1])) : 0, faltan: s.season.rounds.filter(r => (r.status === 'future' || r.status === 'live') && !r.results.RACE).length,
    ...driverVars(s, ds[0]?.id, 'piloto1'), ...driverVars(s, ds[1]?.id, 'piloto2'), reserva: t.reserve && s.drivers[t.reserve] ? `${s.drivers[t.reserve]!.first} ${s.drivers[t.reserve]!.last}` : 'el piloto de reserva',
  };
  for (const r of Object.keys(VOICE_VAR) as VoiceRole[]) v[VOICE_VAR[r]] = s.voices?.find(x => x.role === r && !x.gone)?.name ?? VOICE_NAMES[r][0]!;
  return v;
}
function form(s: GameState, id: string | undefined, k: string): Vars {
  if (!id || !s.drivers[id]) return {};
  const row = driverStanding(s, id), last = ultima(s), c = last?.results.RACE?.classification.find(x => x.driverId === id);
  return { [`${k}Pos`]: row?.pos ?? 0, [`${k}Puntos`]: row?.points ?? 0, [`${k}Ultima`]: !c ? 'no corrió' : c.status === 'finished' ? `${c.pos}.º` : c.status === 'dnf' ? 'abandono' : 'fuera de clasificación', [`${k}Edad`]: s.year - Number(s.drivers[id]!.birth.slice(0, 4)) };
}
/** El dueño, para usar en una frase en singular: «la gente de Mumtalakat pidió…». Los equipos figuran con la sociedad entera («Audi AG y Qatar Investment Authority»), que no se puede decir así ni conviene personalizar. */
const DUENO: readonly (readonly [RegExp, string])[] = [[/Mumtalakat/, 'Mumtalakat'], [/AMR GP|Stroll/, 'AMR GP'], [/^Gene Haas/, 'Haas Automation'], [/^Mercedes/, 'Mercedes-Benz'], [/^Red Bull/, 'Red Bull GmbH'], [/^Ferrari/, 'Ferrari N.V.'], [/^Dorilton/, 'Dorilton'], [/^Audi/, 'Audi AG'], [/^Renault/, 'Renault'], [/^TWG/, 'TWG']];
export const dueno = (nombre: string): string => { const x = DUENO.find(([re]) => re.test(nombre)); return x ? `la gente de ${x[1]}` : / y |[(,]|^(Hermanos|Inversiones)/.test(nombre) ? `la gente de ${nombre.split(/ y | \(|,/)[0]!}` : nombre; };
/** Todo junto: lo registra world/wire.ts y lo usan las historias, los sucesos y los correos. */
export function actorVars(s: GameState, a: Actors): Vars {
  const mate = a.driver2 ?? (a.driver ? teammate(s, a.driver)?.id : undefined), p = a.staff ? s.staff[a.staff] : undefined, r = a.team ? s.teams[a.team] : undefined;
  return { ...extraVars(s), ...(a.pu ? { motorista: motorCorto(s, a.pu) } : {}), ...form(s, a.driver, 'piloto'), ...form(s, mate, 'companero'), ...(p ? { area: AREA[p.role] } : {}), ...(r ? { sedeRival: r.base.city } : {}) };
}
/** Para correos sueltos que no pasan por el motor del mundo. */
export const mailVars = (s: GameState): Vars => ({ ...worldBase(s), ...extraVars(s) });
