/** Logros. Se revisan al terminar cada carrera, los lunes y al cierre del año. Los del guion pueden pisar título y descripción por id. */
import { CIRCUIT_BY_ID } from '../../data';
import type { GameState, SessionCarResult, SessionResult } from '../../types';
import { ageAt } from '../../util/dates';
import { addInbox, allTeams, numFlag, player } from '../common';
import { content } from './content';

interface Ach { id: string; title: string; desc: string; race?: (x: RaceCtx) => boolean; year?: (x: YearCtx) => boolean; check?: (s: GameState) => boolean }
interface RaceCtx { s: GameState; r: SessionResult; mine: SessionCarResult[]; fin: SessionCarResult[]; win?: SessionCarResult; poleId?: string }
interface YearCtx { s: GameState; pos: number; d?: string; driverMine: boolean }
const n = (s: GameState, k: string): number => numFlag(s, `world:n.${k}`), wins = (s: GameState): number => n(s, 'wins');
const titles = (s: GameState): number => s.manager.career.filter(c => c.pos === 1).length;
const skills = (s: GameState): number[] => Object.values(s.manager.skills);

export const ACHIEVEMENTS: readonly Ach[] = [
  // ── pista
  { id: 'firstPoint', title: 'Primer punto', desc: 'Sumá un punto en un gran premio.', race: x => x.mine.some(c => c.points > 0) },
  { id: 'firstPodium', title: 'Champán', desc: 'Subí un auto al podio.', race: x => x.fin.some(c => c.pos <= 3) },
  { id: 'firstWin', title: 'La primera', desc: 'Ganá un gran premio.', race: x => !!x.win },
  { id: 'oneTwo', title: 'Uno-dos', desc: 'Terminá primero y segundo en la misma carrera.', race: x => [1, 2].every(p => x.fin.some(c => c.pos === p)) },
  { id: 'hatTrick', title: 'Triplete', desc: 'Pole, victoria y vuelta rápida con el mismo piloto.', race: x => !!x.win && x.poleId === x.win.driverId && x.r.fastest?.driverId === x.win.driverId },
  { id: 'grandSlam', title: 'Fin de semana perfecto', desc: 'Pole, victoria, vuelta rápida y todas las vueltas en punta.', race: x => !!x.win && x.poleId === x.win.driverId && x.r.fastest?.driverId === x.win.driverId && x.win.ledLaps >= x.win.laps },
  { id: 'rainWin', title: 'Pies de agua', desc: 'Ganá una carrera con más de un tercio bajo la lluvia.', race: x => !!x.win && x.r.weatherSummary.rainShare > 0.33 },
  { id: 'comeback', title: 'Desde el fondo', desc: 'Ganá largando desde el puesto 10 o más atrás.', race: x => (x.win?.gridPos ?? 0) >= 10 },
  { id: 'climb12', title: 'Remontada', desc: 'Ganá doce puestos en una carrera con un mismo auto.', race: x => x.fin.some(c => c.gridPos - c.pos >= 12) },
  { id: 'lastToPoints', title: 'Del último al punto', desc: 'Largá último y terminá en los puntos.', race: x => x.fin.some(c => c.gridPos >= x.r.classification.length && c.points > 0) },
  { id: 'winMonaco', title: 'Mónaco no se olvida', desc: 'Ganá en Mónaco.', race: x => !!x.win && x.r.circuit === 'monaco' },
  { id: 'winMonza', title: 'A fondo', desc: 'Ganá en Monza.', race: x => !!x.win && x.r.circuit === 'monza' },
  { id: 'winSpa', title: 'Las Ardenas', desc: 'Ganá en Spa-Francorchamps.', race: x => !!x.win && x.r.circuit === 'spa' },
  { id: 'homeWin', title: 'En casa', desc: 'Ganá en el país donde está tu fábrica.', race: x => !!x.win && CIRCUIT_BY_ID[x.r.circuit]?.country === player(x.s).base.country },
  { id: 'winBuenosAires', title: 'El Gálvez, otra vez', desc: 'Ganá en Buenos Aires.', race: x => !!x.win && x.r.circuit === 'buenos-aires' },
  { id: 'streak3', title: 'Racha', desc: 'Ganá tres carreras seguidas con el equipo.', race: x => n(x.s, 'winRun') >= 3 },
  { id: 'streak7', title: 'Imparables', desc: 'Ganá siete carreras seguidas con el equipo.', race: x => n(x.s, 'winRun') >= 7 },
  { id: 'wins10', title: 'Diez victorias', desc: 'Ganá diez grandes premios en tu carrera.', race: x => wins(x.s) >= 10 },
  { id: 'wins50', title: 'Medio centenar', desc: 'Ganá cincuenta grandes premios en tu carrera.', race: x => wins(x.s) >= 50 },
  { id: 'double5', title: 'Los dos adentro', desc: 'Puntuá con los dos autos en cinco fechas seguidas.', race: x => n(x.s, 'doubleRun') >= 5 },
  { id: 'rookieWin', title: 'Primera vez', desc: 'Llevá a un piloto a su primera victoria.', race: x => !!x.win && x.s.drivers[x.win.driverId]?.career.wins === 1 },
  { id: 'teenPoints', title: 'Sin registro de adulto', desc: 'Puntuá con un piloto de menos de veinte años.', race: x => x.fin.some(c => c.points > 0 && ageAt(x.s.drivers[c.driverId]!.birth, x.s.date) < 20) },
  { id: 'veteranPodium', title: 'Todavía muerde', desc: 'Subí al podio a un piloto de cuarenta años o más.', race: x => x.fin.some(c => c.pos <= 3 && ageAt(x.s.drivers[c.driverId]!.birth, x.s.date) >= 40) },
  { id: 'academyWin', title: 'De la casa', desc: 'Ganá con un piloto de tu academia.', race: x => !!x.win && x.s.drivers[x.win.driverId]?.academy === x.s.playerTeam },
  { id: 'pit2', title: 'Dos segundos', desc: 'Hacé una parada en menos de dos segundos.', race: x => x.mine.some(c => c.pitTimes.some(t => t > 1.5 && t < 2)) },
  { id: 'pit18', title: 'Récord del mundo', desc: 'Bajá de 1,80 en una parada: el récord real de McLaren en 2023.', race: x => x.mine.some(c => c.pitTimes.some(t => t > 1.5 && t < 1.8)) },
  { id: 'tenOvertakes', title: 'Diez menos', desc: 'Que un piloto tuyo haga diez pases en una carrera.', race: x => x.mine.some(c => c.overtakes >= 10) },
  // ── campeonatos
  { id: 'champTeams', title: 'Campeones de constructores', desc: 'Ganá el campeonato de constructores.', year: x => x.pos === 1 },
  { id: 'champDriver', title: 'Tu piloto, campeón', desc: 'Ganá el campeonato de pilotos.', year: x => x.driverMine },
  { id: 'champDouble', title: 'Los dos títulos', desc: 'Ganá pilotos y constructores el mismo año.', year: x => x.pos === 1 && x.driverMine },
  { id: 'champ3', title: 'Era propia', desc: 'Ganá tres campeonatos de constructores.', year: x => titles(x.s) >= 3 }, { id: 'champ5', title: 'Dinastía', desc: 'Ganá cinco campeonatos de constructores.', year: x => titles(x.s) >= 5 },
  { id: 'overTarget', title: 'Más de lo pedido', desc: 'Terminá tres puestos mejor de lo que pidió el directorio.', year: x => x.pos > 0 && player(x.s).board.targetPos - x.pos >= 3 },
  { id: 'smallGiant', title: 'Gigante chico', desc: 'Terminá entre los cuatro primeros con un equipo que tomaste entre los últimos cuatro.', year: x => x.pos <= 4 && x.pos > 0 && numFlag(x.s, `world:start.${x.s.playerTeam}`) >= allTeams(x.s).length - 3 },
  { id: 'fullFinish', title: 'Ni un tornillo', desc: 'Terminá una temporada con cuatro abandonos o menos entre los dos autos.', year: x => { const l = x.s.season.rounds.flatMap(r => r.results.RACE?.classification.filter(c => c.teamId === x.s.playerTeam) ?? []); return l.length >= 30 && l.filter(c => c.status !== 'finished').length <= 4; } },
  { id: 'years5', title: 'Cinco años', desc: 'Cumplí cinco temporadas como jefe de equipo.', year: x => x.s.manager.career.length >= 5 }, { id: 'years10', title: 'Una vida en boxes', desc: 'Cumplí diez temporadas como jefe de equipo.', year: x => x.s.manager.career.length >= 10 },
  { id: 'loyal', title: 'De la casa', desc: 'Dirigí al mismo equipo durante cinco temporadas.', year: x => x.s.manager.career.filter(c => c.team === x.s.playerTeam).length >= 5 },
  { id: 'nomad', title: 'Trotamundos', desc: 'Dirigí a tres equipos distintos.', check: s => new Set([...s.manager.career.map(c => c.team), s.playerTeam]).size >= 3 },
  { id: 'secondChance', title: 'Segunda oportunidad', desc: 'Conseguí equipo después de un despido.', check: s => !s.manager.unemployed && s.manager.career.some(c => c.reason === 'fired') },
  // ── gente
  { id: 'promoted', title: 'La escalera funciona', desc: 'Subí a la F1 a un piloto de tu academia.', check: s => s.market.transferLog.some(x => x.kind === 'promote' && x.to === s.playerTeam) },
  { id: 'factoryHappy', title: 'Dan ganas de llegar temprano', desc: 'Llevá el ánimo de la fábrica a 88.', check: s => s.climate.factoryMorale >= 88 },
  { id: 'unity', title: 'Un solo equipo', desc: 'Llevá la unidad del equipo a 88.', check: s => s.climate.unity >= 88 },
  { id: 'voices', title: 'Los conocés por el nombre', desc: 'Tené buen vínculo con las ocho voces de la fábrica.', check: s => s.voices.filter(v => !v.gone && v.bond >= 68).length >= 8 },
  { id: 'mates', title: 'Compañeros en serio', desc: 'Que tus dos pilotos se lleven muy bien.', check: s => { const l = player(s).drivers.map(d => (d ? s.drivers[d]?.relMate ?? 0 : 0)); return l.every(x => x >= 60); } },
  { id: 'word10', title: 'Hombre o mujer de palabra', desc: 'Cumplí diez compromisos.', check: s => n(s, 'kept') >= 10 },
  { id: 'wordClean', title: 'Ni una mancha', desc: 'Cumplí cinco compromisos seguidos sin romper ninguno.', check: s => n(s, 'keptRun') >= 5 },
  // ── oficio
  { id: 'agenda100', title: 'Agenda llena', desc: 'Completá cien actividades de agenda.', check: s => n(s, 'agenda') >= 100 }, { id: 'great20', title: 'Día redondo', desc: 'Conseguí veinte resultados sobresalientes en la agenda.', check: s => n(s, 'great') >= 20 },
  { id: 'paddock40', title: 'Vida de paddock', desc: 'Usá cuarenta huecos de fin de semana.', check: s => n(s, 'weekendSlots') >= 40 }, { id: 'press25', title: 'Frente a los micrófonos', desc: 'Dá la cara en veinticinco ruedas de prensa.', check: s => n(s, 'press') >= 25 },
  { id: 'perk1', title: 'Oficio', desc: 'Ganá tu primer rasgo.', check: s => s.manager.perks.length > numFlag(s, 'world:perks0') }, { id: 'perks8', title: 'Maestría', desc: 'Reuní ocho rasgos.', check: s => s.manager.perks.length >= 8 },
  { id: 'skill90', title: 'Referente', desc: 'Llevá una habilidad a 90.', check: s => skills(s).some(v => v >= 90) }, { id: 'allRound', title: 'Jefe completo', desc: 'Llevá las seis habilidades a 65.', check: s => skills(s).every(v => v >= 65) },
  { id: 'burnout', title: 'Fundido', desc: 'Quedate sin energía. No es para festejar.', check: s => s.agenda.energy <= 5 },
  // ── política y fábrica
  { id: 'voteWon', title: 'Mano alzada', desc: 'Que se apruebe una propuesta que votaste a favor.', check: s => s.politics.proposals.some(p => p.status === 'passed' && p.playerVote === 'yes') },
  { id: 'ownRule', title: 'Tu letra en el reglamento', desc: 'Que se apruebe una propuesta tuya.', check: s => s.politics.proposals.some(p => p.status === 'passed' && p.proposer === s.playerTeam) },
  { id: 'baReturn', title: 'Vuelve Buenos Aires', desc: 'Votá a favor del regreso de Buenos Aires y que se apruebe.', check: s => s.politics.proposals.some(p => p.status === 'passed' && p.playerVote === 'yes' && Object.values(p.impact).some(v => String(v).includes('buenos-aires'))) },
  { id: 'protestWon', title: 'Con la regla en la mano', desc: 'Ganá una protesta.', check: s => n(s, 'protestWon') >= 1 }, { id: 'cleared', title: 'Todo en regla', desc: 'Salí sin sanción de una investigación.', check: s => n(s, 'cleared') >= 1 }, { id: 'appealWon', title: 'Última instancia', desc: 'Ganá una apelación.', check: s => n(s, 'appealWon') >= 1 },
  { id: 'friends', title: 'Todos te atienden', desc: 'Tené buena relación con cinco equipos rivales.', check: s => Object.values(player(s).relTeams).filter(v => v >= 40).length >= 5 }, { id: 'enemies', title: 'Contra todos', desc: 'Tené mala relación con cinco equipos rivales.', check: s => Object.values(player(s).relTeams).filter(v => v <= -40).length >= 5 },
  { id: 'upgrades5', title: 'El túnel no miente', desc: 'Acertá cinco mejoras grandes.', check: s => n(s, 'upgradeHit') >= 5 }, { id: 'ownPu', title: 'Motor propio', desc: 'Corré con tu propia unidad de potencia.', check: s => s.moments.some(m => m.key === 'moment.ownPu') },
  { id: 'copied', title: 'El halago más caro', desc: 'Que un rival copie una idea tuya.', check: s => n(s, 'copied') >= 1 }, { id: 'rescue', title: 'De rojo a negro', desc: 'Tené veinte millones en caja después de haber estado en rojo.', check: s => numFlag(s, 'world:wasBroke') === 1 && player(s).finance.cashM >= 20 },
];
export function achievementsList(s: GameState): { id: string; title: string; desc: string; done: boolean; date?: string }[] {
  const by = new Map(s.achievements.map(a => [a.id, a.date])), C = content().achievements; return ACHIEVEMENTS.map(a => ({ id: a.id, title: C[a.id]?.title ?? a.title, desc: C[a.id]?.desc ?? a.desc, done: by.has(a.id), ...(by.has(a.id) ? { date: by.get(a.id)! } : {}) }));
}
function sweep(s: GameState, f: (a: Ach) => boolean): void {
  if (s.manager.unemployed) return; const got = new Set(s.achievements.map(a => a.id)), fresh = ACHIEVEMENTS.filter(a => { if (got.has(a.id)) return false; try { return f(a); } catch { return false; } }); if (!fresh.length) return;
  for (const a of fresh) s.achievements.push({ id: a.id, date: s.date }); const C = content().achievements, name = (a: Ach): string => C[a.id]?.title ?? a.title;
  addInbox(s, { kind: 'info', from: 'Tu cuaderno', fromRole: player(s).name, subject: fresh.length === 1 ? `Logro: ${name(fresh[0]!)}` : `${fresh.length} logros nuevos`, body: fresh.map(a => `${name(a)}. ${C[a.id]?.desc ?? a.desc}`).join('\n'), link: { screen: 'achievements' } });
}
export const weeklyAchievements = (s: GameState): void => { if (player(s).finance.cashM < 0) s.flags['world:wasBroke'] = 1; sweep(s, a => !!a.check?.(s)); };
export function raceAchievements(s: GameState, r: SessionResult): void {
  const mine = r.classification.filter(c => c.teamId === s.playerTeam), fin = mine.filter(c => c.status === 'finished'), win = fin.find(c => c.pos === 1), poleId = s.season.rounds.find(x => x.round === r.round)?.results.Q?.classification.find(c => c.pos === 1)?.driverId;
  const x: RaceCtx = { s, r, mine, fin, ...(win ? { win } : {}), ...(poleId ? { poleId } : {}) }; sweep(s, a => !!a.race?.(x));
}
export function yearAchievements(s: GameState): void { const y = s.archive.at(-1); if (!y) return; const d = y.drivers[0]?.id; sweep(s, a => !!a.year?.({ s, pos: y.teams.find(t => t.id === s.playerTeam)?.pos ?? 0, driverMine: !!d && player(s).drivers.includes(d), ...(d ? { d } : {}) })); }
