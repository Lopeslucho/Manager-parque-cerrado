/** Desafíos: situaciones de partida armadas, con objetivos medibles y medalla. Todos son hipotéticos: usan equipos reales, no hechos reales. */
import type { DriverId, GameState, Scenario, TeamId } from '../types';
import { HISTORY } from '../data';
import { ageAt, yearOf } from '../util/dates';
import { clamp, round } from '../util/math';
import { addInbox, addMoment, allTeams, flag, log, player, requestStop, teamDrivers, teamStanding } from './common';

/** `atEnd`: sólo se juzga al vencer el plazo. `lower`: cumple si el valor es menor o igual. */
interface Goal { key: string; target: number; text: string; atEnd?: boolean; lower?: boolean }
/** Medalla por fecha de cumplimiento o por un valor al cierre. */
type Medal = { by: 'date'; gold: string; silver: string } | { by: 'value'; key: string; gold: number; silver: number; lower?: boolean };
export interface ScenarioDef {
  id: string; title: string; brief: string; difficulty: 1 | 2 | 3; team: TeamId; newTeam?: boolean; deadline: string; goals: Goal[]; medal: Medal;
  setup(s: GameState): void;
}

/** Baja a los dos titulares y sube a los mejores jóvenes que todavía no corrieron en F1. */
function twoRookies(s: GameState): void {
  const t = player(s), busy = new Set(allTeams(s).flatMap(x => x.drivers)), l = Object.values(s.drivers).filter(d => !busy.has(d.id) && d.career.starts === 0 && ageAt(d.birth, s.date) >= 18 && d.series !== 'RETIRED').sort((a, b) => b.potential * 0.5 + b.attrs.racePace * 0.5 - a.potential * 0.5 - a.attrs.racePace * 0.5);
  for (const c of [0, 1] as const) {
    const n = l[c]; if (!n) return; const old = t.drivers[c]; if (old) { const d = s.drivers[old]!; d.contract = null; d.series = 'FREE'; if (t.reserve === old) t.reserve = null; }
    for (const x of allTeams(s)) { x.academy = x.academy.filter(y => y !== n.id); if (x.reserve === n.id) x.reserve = null; }
    n.series = 'F1'; delete n.seriesTeam; n.contract = { team: t.id, from: 2026, until: 2028, salaryM: 1.2, role: 'equal', signedOn: '2025-12-10' }; t.drivers[c] = n.id; t.cars[c].driverId = n.id;
    const eng = Object.values(s.staff).find(x => x.team === t.id && x.engineerOf === old); if (eng) eng.engineerOf = n.id;
  }
}
const cash = (s: GameState, m: number): void => { player(s).finance.cashM = m; };

export const SCENARIOS: ScenarioDef[] = [
  { id: 'caja-vacia', title: 'La caja vacía', difficulty: 2, team: 'haas', deadline: '2026-12-31',
    brief: 'Es una situación hipotética: hay cuatro millones en el banco, un préstamo caro y los sueldos salen el 1.º de cada mes. Cerrá el año con la caja sana y sin caerte de la tabla.',
    goals: [{ key: 'cash', target: 20, text: 'Terminar 2026 con al menos 20 millones en caja', atEnd: true }, { key: 'teamPos', target: 8, text: 'Terminar entre los ocho primeros de constructores', atEnd: true, lower: true }],
    medal: { by: 'value', key: 'teamPos', gold: 6, silver: 7, lower: true },
    setup(s) { cash(s, 4); player(s).finance.loan = { principalM: 45, ratePct: 11, until: '2028-12-31', monthlyM: round(45 / 36 + (45 * 0.11) / 12, 2) }; } },
  { id: 'dos-novatos', title: 'Campeón con dos novatos', difficulty: 3, team: 'redbull', deadline: '2028-12-31',
    brief: 'Es una situación hipotética: tus dos titulares se fueron en diciembre y subiste a dos chicos que nunca largaron una carrera de F1. El auto da para ganar. Ellos todavía no. Tenés tres temporadas para hacer un campeón.',
    goals: [{ key: 'ownDriverTitle', target: 1, text: 'Ganar un título de pilotos con uno de los dos novatos' }], medal: { by: 'date', gold: '2026-12-31', silver: '2027-12-31' }, setup: twoRookies },
  { id: 'motor-cliente', title: 'Ganarle al que te vende el motor', difficulty: 3, team: 'williams', deadline: '2028-12-31',
    brief: 'Corrés con el mismo motor que Mercedes y pagás la factura todos los meses. Ganá con motor cliente y terminá un campeonato por delante de tu proveedor.',
    goals: [{ key: 'wins', target: 1, text: 'Ganar un gran premio' }, { key: 'beatSupplier', target: 1, text: 'Terminar una temporada delante de Mercedes en constructores' }], medal: { by: 'date', gold: '2026-12-31', silver: '2027-12-31' }, setup() { /* arranca como está */ } },
  { id: 'gigante-dormido', title: 'Despertar al gigante', difficulty: 3, team: 'williams', deadline: '2028-12-31',
    brief: 'Nueve títulos de constructores en la vitrina y ninguno desde 1997. La dirección te da tres años y todo su respaldo para volver a la cima.',
    goals: [{ key: 'teamTitles', target: 1, text: 'Ganar un campeonato de constructores antes de que termine 2028' }], medal: { by: 'date', gold: '2026-12-31', silver: '2027-12-31' }, setup(s) { player(s).board.confidence = 75; } },
  { id: 'recien-llegado', title: 'Sobrevivir siendo el nuevo', difficulty: 2, team: 'cadillac', newTeam: true, deadline: '2027-12-31',
    brief: 'Nadie te espera y a varios les molestás: cada equipo nuevo achica la torta. Aguantá dos temporadas sin quebrar y demostrá que merecés el lugar. Si creaste un equipo propio, lo jugás con ese.',
    goals: [{ key: 'points', target: 10, text: 'Sumar 10 puntos entre las dos temporadas' }, { key: 'cash', target: 5, text: 'Terminar 2027 con la caja en positivo (5 millones o más)', atEnd: true }], medal: { by: 'value', key: 'points', gold: 60, silver: 25 }, setup() { /* arranca como está */ } },
  { id: 'tope-roto', title: 'La cuenta que dejó el anterior', difficulty: 3, team: 'astonmartin', deadline: '2026-12-31',
    brief: 'Es una situación hipotética: abrís los libros y en la primera semana de enero ya hay 48 millones cargados al tope de gastos del año. Desarrollá el auto sin pasarte del límite, porque la FIA va a mirar cada factura.',
    goals: [{ key: 'capOver', target: 0, text: 'Cerrar el año sin pasar el tope de gastos', atEnd: true, lower: true }, { key: 'teamPos', target: 9, text: 'Terminar noveno o mejor en constructores', atEnd: true, lower: true }], medal: { by: 'value', key: 'teamPos', gold: 7, silver: 8, lower: true },
    setup(s) { const f = player(s).finance; f.capSpentM = 48; f.ledger.push({ date: s.date, cat: 'development', amountM: -48, inCap: true, noteKey: 'led.inherited' }); player(s).relFIA = -25; } },
  { id: 'ano-del-diluvio', title: 'El año del diluvio', difficulty: 2, team: 'racingbulls', deadline: '2026-12-31',
    brief: 'Los meteorólogos no lo pueden creer: casi todos los domingos llueve. El auto pesa menos, las decisiones del muro pesan más. Aprovechá.',
    goals: [{ key: 'podiums', target: 3, text: 'Conseguir tres podios en la temporada' }], medal: { by: 'value', key: 'podiums', gold: 8, silver: 5 }, setup(s) { flag(s, 'core:rainSeason', true); } },
  { id: 'buenos-aires', title: 'Ganar en Buenos Aires', difficulty: 2, team: 'alpine', deadline: '2028-12-31',
    brief: 'La Fórmula 1 vuelve al Autódromo Gálvez y las tribunas ya están vendidas. Tenés hasta 2028 para ganar delante de esa gente.',
    goals: [{ key: 'winAt:buenos-aires', target: 1, text: 'Ganar el Gran Premio de Argentina' }], medal: { by: 'date', gold: '2027-12-31', silver: '2028-06-30' }, setup(s) { flag(s, 'core:venue:buenos-aires', true); flag(s, 'core:keepVenue:buenos-aires', true); } },
  { id: 'ultimo-baile', title: 'El último baile', difficulty: 2, team: 'ferrari', deadline: '2027-12-31',
    brief: 'Lewis Hamilton tiene siete títulos y no le quedan muchas temporadas. Dale el octavo de rojo antes de que cuelgue el casco.',
    goals: [{ key: 'driverTitle:lewis-hamilton', target: 1, text: 'Que Lewis Hamilton gane un título con tu equipo' }], medal: { by: 'date', gold: '2026-12-31', silver: '2027-12-31' }, setup(s) { const d = s.drivers['lewis-hamilton']; if (d?.contract) d.contract.until = Math.max(d.contract.until, 2027); } },
  { id: 'casa-dividida', title: 'Casa dividida', difficulty: 2, team: 'mclaren', deadline: '2026-12-31',
    brief: 'Es una situación hipotética: tus dos pilotos pueden ser campeones y ninguno piensa ceder. Ganá el campeonato de constructores sin que se te rompa el equipo.',
    goals: [{ key: 'teamTitles', target: 1, text: 'Ganar el campeonato de constructores 2026', atEnd: true }, { key: 'minMorale', target: 55, text: 'Terminar con los dos pilotos con la moral en 55 o más', atEnd: true }], medal: { by: 'value', key: 'minMorale', gold: 75, silver: 65 },
    setup(s) { const [a, b] = teamDrivers(s, player(s)); if (a && b) { a.relations[b.id] = -35; b.relations[a.id] = -35; a.morale = 58; b.morale = 58; } s.climate.unity = 38; } },
  { id: 'proyecto-fabrica', title: 'El plan de cinco años', difficulty: 2, team: 'audi', deadline: '2030-12-31',
    brief: 'Motor propio, chasis propio y una casa matriz que puso la fecha en una placa: pelear por el título en 2030. Empezás de abajo y con todo por construir.',
    goals: [{ key: 'podiums', target: 1, text: 'Subir al podio' }, { key: 'wins', target: 1, text: 'Ganar un gran premio' }, { key: 'anyTitle', target: 1, text: 'Ganar un campeonato de pilotos o de constructores' }], medal: { by: 'date', gold: '2028-12-31', silver: '2029-12-31' }, setup(s) { player(s).board.confidence = 70; } },
  { id: 'desde-el-fondo', title: 'Desde el fondo', difficulty: 3, team: 'cadillac', deadline: '2026-12-31',
    brief: 'Todos dan por hecho que vas a terminar último. Un año para callar a la parrilla entera.',
    goals: [{ key: 'teamPos', target: 9, text: 'Terminar noveno o mejor en constructores', atEnd: true, lower: true }, { key: 'points', target: 6, text: 'Sumar seis puntos' }], medal: { by: 'value', key: 'teamPos', gold: 7, silver: 8, lower: true }, setup() { /* arranca como está */ } },
];
export const scenarioById = (id: string): ScenarioDef | undefined => SCENARIOS.find(x => x.id === id);
export const listScenarios = (): { id: string; title: string; brief: string; difficulty: 1 | 2 | 3; team: TeamId; goals: string[] }[] => SCENARIOS.map(x => ({ id: x.id, title: x.title, brief: x.brief, difficulty: x.difficulty, team: x.team, goals: x.goals.map(g => g.text) }));

export function applyScenario(s: GameState, d: ScenarioDef): void {
  s.scenario = { id: d.id, startedOn: s.date, deadline: d.deadline, goals: d.goals.map(g => ({ key: g.key, target: g.target, progress: 0, done: false })), status: 'active' }; s.manager.contractUntil = Math.max(s.manager.contractUntil, yearOf(d.deadline)); d.setup(s);
  for (const g of s.scenario.goals) g.progress = round(measure(s, g.key), 1);
  addInbox(s, { kind: 'board', from: 'Dirección', fromRole: 'Desafío', subject: d.title, body: `${d.brief}\n\nObjetivos:\n${d.goals.map(g => `- ${g.text}.`).join('\n')}`, link: { screen: 'office' } });
}

/** Valor actual de una métrica del desafío. Sirve también para decisiones y compromisos (decisions.ts). */
export function measure(s: GameState, key: string): number {
  const t = player(s), from = yearOf(s.scenario?.startedOn ?? '2026-01-01'), cur = teamStanding(s, t.id), closed = s.archive.some(a => a.year === s.year), hist = t.history.filter(h => h.year >= from), tot = (k: 'wins' | 'podiums' | 'points'): number => hist.reduce((a, h) => a + h[k], 0) + (closed ? 0 : cur?.[k] ?? 0);
  const [k, arg] = key.split(':') as [string, string | undefined], years = s.archive.filter(a => a.year >= from);
  switch (k) {
    case 'wins': case 'podiums': case 'points': return tot(k);
    case 'cash': return t.finance.cashM;
    case 'capOver': return Math.max(0, t.finance.capSpentM - t.finance.capLimitM);
    case 'teamPos': return cur?.pos ?? 12;
    case 'teamTitles': return years.filter(a => a.teams[0]?.id === t.id).length;
    case 'driverTitle': return years.filter(a => a.drivers[0]?.id === arg && s.drivers[arg!]?.seasons.some(x => x.year === a.year && x.team === t.id)).length;
    case 'ownDriverTitle': return years.filter(a => { const d = s.drivers[a.drivers[0]?.id ?? '']; return !!d && !racedBefore(d.id) && d.seasons.some(x => x.year === a.year && x.series === 'F1' && x.team === t.id); }).length;
    case 'anyTitle': return years.filter(a => a.teams[0]?.id === t.id || s.drivers[a.drivers[0]?.id ?? '']?.seasons.some(x => x.year === a.year && x.team === t.id)).length;
    case 'beatSupplier': { const sup = s.puMakers[t.pu.pu]?.worksTeam; return sup && sup !== t.id ? years.filter(a => pos(a.teams, t.id) < pos(a.teams, sup)).length : 0; }
    case 'winAt': return years.flatMap(a => a.rounds.map(r => ({ r, y: a.year }))).filter(x => x.r.circuit === arg && s.drivers[x.r.winner]?.seasons.some(q => q.year === x.y && q.team === t.id)).length + (closed ? 0 : s.season.rounds.filter(r => r.circuit === arg && r.status === 'done' && r.results.RACE?.classification[0]?.teamId === t.id).length);
    case 'minMorale': return Math.min(100, ...teamDrivers(s, t).map(d => d.morale));
    case 'morale': return s.drivers[arg ?? '']?.morale ?? 0;
    default: return NaN;
  }
}
const pos = (l: { id: string; pos: number }[], id: string): number => l.find(x => x.id === id)?.pos ?? 99;
/** ¿Tenía carreras de F1 antes de 2026? */
const racedBefore = (id: DriverId): boolean => (HISTORY.driverRecords.starts ?? []).some(r => r.id === id);

const hit = (v: number, target: number, lower?: boolean): boolean => (lower ? v <= target : v >= target);
/** Se llama cada día: actualiza avances y resuelve si ganaste o perdiste. */
export function checkScenario(s: GameState): void {
  const sc = s.scenario; if (!sc || sc.status !== 'active') return; const d = scenarioById(sc.id); if (!d) return;
  if (s.manager.unemployed) { close(s, sc, d, 'lost', 'Te quedaste sin equipo y el desafío terminó ahí.'); return; }
  const end = s.date >= d.deadline;
  sc.goals.forEach((g, i) => { const def = d.goals[i]!, v = measure(s, g.key); g.progress = round(Number.isFinite(v) ? v : 0, 1); if (def.atEnd) g.done = end && hit(v, g.target, def.lower); else if (hit(v, g.target, def.lower)) g.done = true; });
  // si la medalla se mide por valor, se espera al cierre para que puedas mejorarla
  if (sc.goals.every(g => g.done) && (d.medal.by === 'date' || end)) { const m = d.medal; sc.medal = m.by === 'date' ? (s.date <= m.gold ? 'gold' : s.date <= m.silver ? 'silver' : 'bronze') : hit(measure(s, m.key), m.gold, m.lower) ? 'gold' : hit(measure(s, m.key), m.silver, m.lower) ? 'silver' : 'bronze'; close(s, sc, d, 'won', `Cumpliste todo: medalla de ${{ gold: 'oro', silver: 'plata', bronze: 'bronce' }[sc.medal]}. Podés seguir jugando la partida todo lo que quieras.`); return; }
  if (end) close(s, sc, d, 'lost', `Se cumplió el plazo y quedó pendiente: ${sc.goals.map((g, i) => (g.done ? '' : d.goals[i]!.text.toLowerCase())).filter(Boolean).join('; ')}. La partida sigue si querés seguir.`);
}
function close(s: GameState, sc: Scenario, d: ScenarioDef, st: 'won' | 'lost', body: string): void {
  sc.status = st; addInbox(s, { kind: 'board', from: 'Dirección', fromRole: 'Desafío', urgent: true, subject: st === 'won' ? `Desafío cumplido: ${d.title}` : `Desafío no cumplido: ${d.title}`, body, link: { screen: 'office' } });
  if (st === 'won') addMoment(s, 9, 'scenario.won', { titulo: d.title, medalla: sc.medal ?? 'bronze' }); log(s, 'desafío', `${d.id} ${st} ${sc.medal ?? ''}`); requestStop(s, 'scenario', d.id);
}
export const goalProgress = (g: Scenario['goals'][number]): number => clamp(g.progress / (g.target || 1), 0, 1);
