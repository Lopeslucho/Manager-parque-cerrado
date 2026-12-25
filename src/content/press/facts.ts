/**
 * Hechos de la partida que puede citar una pregunta. `hechos(s, actores)` devuelve sólo las variables que hoy tienen sentido:
 * si una pregunta usa una que falta, no se hace. Así ninguna rueda habla de algo que no pasó.
 */
import { CIRCUIT_BY_ID } from '../../core/data';
import { allTeams, player, teamDrivers, teammate, upcomingRound } from '../../core/mgmt/common';
import { closestRival, scorelessRun, teamPoints, teamPos } from '../../core/mgmt/world/ctx';
import { PART, placeOf, ROLE } from '../../core/mgmt/world/vars';
import type { DriverId, TeamId } from '../../core/types/data';
import type { GameState, RoundState, Team } from '../../core/types/game';
import type { SessionCarResult, SessionResult } from '../../core/types/session';
import { ageAt, diffDays, fechaLarga } from '../../core/util/dates';
import { dinero } from '../../core/util/format';
import type { Actors, Vars } from '../types';
import { motorCorto, ultima } from '../vars';

const s1 = (x: number, d = 1): string => `${x.toFixed(d).replace('.', ',')} s`;
export const ROTURA: Record<string, string> = {
  engine: 'el motor', turbo: 'el turbo', gearbox: 'la caja', brakes: 'los frenos', battery: 'la batería', hydraulics: 'la hidráulica', suspension: 'la suspensión', overheating: 'la temperatura', electrical: 'una falla eléctrica', waterPressure: 'la presión de agua', waterLeak: 'una pérdida de agua', fuel: 'la nafta',
  mgu: 'el motor eléctrico', mguk: 'el motor eléctrico', oil: 'una pérdida de aceite', driveshaft: 'un semieje', wheel: 'una rueda', cooling: 'la refrigeración', clutch: 'el embrague',
};
const lower = (x: string): string => x.charAt(0).toLocaleLowerCase('es') + x.slice(1);
const corridas = (s: GameState): number => s.season.rounds.filter(r => r.results.RACE).length, porCorrer = (s: GameState): number => s.season.rounds.filter(r => (r.status === 'future' || r.status === 'live') && !r.results.RACE).length;
const race = (r: RoundState | null | undefined): SessionResult | undefined => r?.results.RACE;
const apellido = (s: GameState, id: DriverId | undefined): string | undefined => (id ? s.drivers[id]?.last : undefined);
const equipoDe = (s: GameState, id: DriverId | undefined): Team | undefined => (id ? allTeams(s).find(t => t.drivers.includes(id)) : undefined);
/** carreras corridas desde la última victoria del equipo en el año (o todas las del año) */
export const sequia = (s: GameState, id: TeamId): number => { let n = 0; for (const r of [...s.season.rounds].reverse()) { const c = race(r)?.classification.find(x => x.pos === 1); if (!c) continue; if (c.teamId === id) break; n++; } return n; };

/** Lo que declaraste sobre un tema hace entre 20 y 200 días: la primera frase, para poder citarla. */
function dicho(s: GameState, k: string, tema = k): Vars { const x = s.flags[`saidq.${k}`], d = s.flags[`saidd.${k}`], val = s.flags[`said.${k}`]; if (typeof x !== 'string' || typeof d !== 'string' || typeof val !== 'number') return {}; const n = diffDays(d, s.date); return n >= 20 && n <= 200 ? { [`dijo_${tema}`]: x.split(/(?<=[.!?])\s/)[0]!.replace(/[.]$/, ''), [`dijoV_${tema}`]: val } : {}; }
/** Lo que vale para todo el equipo. */
function delEquipo(s: GameState): Vars {
  const t = player(s), v: Vars = {}, last = ultima(s), R = race(last), n = corridas(s), left = porCorrer(s), row = s.season.teams.find(r => r.id === t.id), up = upcomingRound(s);
  const put = (k: string, x: string | number | undefined | null | false): void => { if (x !== undefined && x !== null && x !== false && x !== '') v[k] = x; };
  put('hechas', n || undefined); put('faltan', left || undefined); put('meta', t.board.targetPos); put('posAnterior', t.history.at(-1)?.pos); put('anioAnterior', t.history.at(-1)?.year);
  if (row) { put('victorias', row.wins || undefined); put('podios', row.podiums || undefined); put('poles', row.poles || undefined); }
  const run = scorelessRun(s, t.id); put('racha', run >= 2 && run); const dry = sequia(s, t.id); put('sequia', dry >= 5 && dry);
  if (R && last) {
    const pts = R.classification.filter(c => c.teamId === t.id).reduce((x, c) => x + c.points, 0); v.sumaron = pts; if (!pts) v.enCero = 1; const antes = corridas(s) - 1; if (antes >= 3 && row && pts > (row.points - pts) / antes * 1.7 + 3) v.sorpresa = 1; v.ultimoGp = last.gpName; v.ultimoLugar = placeOf(last.circuit);
    const w = R.classification.find(x => x.pos === 1), p2 = R.classification.find(x => x.pos === 2), mine = R.classification.filter(c => c.teamId === t.id), fin = mine.filter(c => c.status === 'finished').sort((a, b) => a.pos - b.pos), slow = Math.max(0, ...mine.flatMap(c => c.pitTimes));
    put('ganador', apellido(s, w?.driverId)); put('ganadorEquipo', w && s.teams[w.teamId]?.name); if (w) v.ganador_g = s.drivers[w.driverId]?.gender ?? 'm'; if (p2 && p2.gap > 0) v.margen = s1(p2.gap);
    put('mejor', fin[0]?.pos); if (fin[0]?.pos === 1) { v.ganamos = 1; if (row?.wins === 1) v.primeraDelAnio = 1; if (fin[1]?.pos === 2) v.doblete = 1; } if (fin.length === 2 && fin[1]!.pos <= 10) v.dosEnPuntos = 1; const boxA = mine[0], boxB = mine[1]; if (boxA && boxB && boxA.status === 'dnf' && boxB.status === 'dnf') v.dobleAbandono = 1; put('peor', fin.length > 1 && fin[1]!.pos); put('mejorPiloto', apellido(s, fin[0]?.driverId)); put('abandonosCarrera', mine.filter(c => c.status === 'dnf').length || undefined);
    if (slow > 4.2) { v.paradaLenta = s1(slow); put('pilotoParada', apellido(s, mine.find(c => c.pitTimes.includes(slow))?.driverId)); } const quick = mine.flatMap(c => c.pitTimes).filter(x => x > 1.5).sort((a, b) => a - b)[0]; if (quick && quick < 2.4) v.paradaRapida = s1(quick, 2);
    put('neutralizada', (R.sc + R.vsc) || undefined); if (R.weatherSummary.rainShare > 0.15) v.lluvia = 1; put('roja', R.red || undefined); const out = R.classification.filter(c => c.status === 'dnf').length; put('abandonosTotal', out >= 5 && out);
    const ord = R.orders?.filter(o => o.teamId === t.id && o.order === 'swap').at(-1); if (ord) { const id = (i: number): string | undefined => apellido(s, R.classification.find(c => c.idx === i)?.driverId); put('ordenCede', id(ord.front)); put('ordenPasa', id(ord.back)); v.ordenHecha = ord.done ? 1 : 0; v.ordenVuelta = ord.lap; }
  }
  const dnf = s.season.rounds.flatMap(r => race(r)?.classification.filter(c => c.teamId === t.id && c.status === 'dnf') ?? []); put('abandonosAnio', dnf.length >= 3 && dnf.length); const mec = dnf.filter(c => c.dnfKind === 'mechanical').length; put('roturasAnio', mec >= 3 && mec);
  const crash = s.season.rounds.flatMap(r => Object.values(r.results).flatMap(x => x?.classification.filter(c => c.teamId === t.id) ?? [])).reduce((a, c) => a + c.damageCost, 0); if (crash >= 2.5) v.choquesM = dinero(crash);
  const [a, b] = s.season.drivers, [ta, tb] = s.season.teams;
  if (n && a && b) { put('lider', apellido(s, a.id)); put('segundo', apellido(s, b.id)); put('ventajaLider', a.points - b.points || undefined); put('liderEquipo', equipoDe(s, a.id)?.name); } if (n && ta && tb) { put('punteroEquipos', s.teams[ta.id]?.name); put('ventajaEquipos', ta.points - tb.points || undefined); if (row && ta.id !== t.id) v.difPuntero = ta.points - row.points; }
  const wins = new Map<TeamId, number>(); for (const r of s.season.rounds) { const c = race(r)?.classification.find(x => x.pos === 1); if (c) wins.set(c.teamId, (wins.get(c.teamId) ?? 0) + 1); } const dom = [...wins].sort((x, y) => y[1] - x[1])[0]; if (dom && n >= 5 && dom[1] / n >= 0.6 && dom[0] !== t.id) { put('dominador', s.teams[dom[0]]?.name); v.victoriasDom = dom[1]; }
  const fresh = t.designs.filter(d => d.year === s.year && d.introducedRound && d.introducedRound > 1 && n - d.introducedRound <= 2).sort((x, y) => (y.introducedRound ?? 0) - (x.introducedRound ?? 0))[0];
  if (fresh) { v.piezaNueva = PART[fresh.type]; if (PART[fresh.type].startsWith('los ')) v.piezaPl = 1; put('piezaLugar', placeOf(s.season.rounds.find(r => r.round === fresh.introducedRound)?.circuit)); if (fresh.verdict) v[`pieza_${fresh.verdict}`] = 1; } const upg = t.designs.filter(d => d.year === s.year && (d.introducedRound ?? 0) > 1).length; put('mejorasAnio', upg >= 2 && upg);
  const doubt = t.designs.filter(d => d.year === s.year && d.introducedRound && !d.withdrawn && d.legality < 62).sort((x, y) => x.legality - y.legality)[0]; if (doubt) v.piezaDudosa = PART[doubt.type];
  put('foco', t.nextCar.focusPct >= 35 && Math.round(t.nextCar.focusPct)); v.tunel = Math.round(t.atr.pct); v.topePct = Math.round(t.finance.capSpentM / Math.max(1, t.finance.capLimitM) * 100); v.tope = dinero(t.finance.capLimitM);
  if (t.finance.cashM < 12) v.cajaBaja = dinero(Math.max(0, t.finance.cashM)); if (t.finance.loan) v.deuda = dinero(t.finance.loan.principalM); put('motorHasta', t.pu.until <= s.year + 1 && !t.nextPu && !t.pu.works && t.pu.until); if (t.nextPu && t.nextPu.pu !== t.pu.pu) put('motorNuevo', motorCorto(s, t.nextPu.pu));
  if (t.tech?.ownPu) v.motorPropio = t.tech.ownPu.entryYear;
  const P = s.politics, mineInv = P.investigations.find(i => i.accused === t.id && i.status === 'open'), byMe = P.investigations.find(i => i.by === t.id && i.status === 'open'), subj = (x: string): string => PART[x as keyof typeof PART] ?? { cap: 'el tope de gastos', espionage: 'el uso de información ajena', pu: 'la unidad de potencia', procedure: 'un procedimiento' }[x] ?? 'un asunto técnico';
  if (mineInv) { v.investigan = subj(mineInv.subject); put('denunciante', mineInv.by !== 'fia' && s.teams[mineInv.by]?.name); } if (byMe) { v.protestamos = subj(byMe.subject); put('protestado', s.teams[byMe.accused]?.name); }
  const dir = P.directives.find(d => diffDays(d.date, s.date) <= 40); if (dir?.affects[0]) { v.directiva = PART[dir.affects[0]]; } const prop = P.proposals.filter(p => p.status === 'open').sort((x, y) => (x.votesOn < y.votesOn ? -1 : 1))[0]; if (prop) { v.propuesta = lower(prop.title); v.votaEl = fechaLarga(prop.votesOn).replace(/ de \d{4}$/, '').replace(/^\D+ (?=\d)/, ''); v.votaAnio = prop.effectiveYear; } const pass = P.proposals.find(p => p.status === 'passed' && diffDays(p.votesOn, s.date) <= 45); if (pass) { v.aprobada = lower(pass.title); v.aprobadaAnio = pass.effectiveYear; }
  const L = s.market.transferLog.filter(x => diffDays(x.date, s.date) <= 45).reverse(), ll = (k: string[], f: (x: (typeof L)[number]) => boolean): (typeof L)[number] | undefined => L.find(x => k.includes(x.kind) && f(x));
  const inn = ll(['sign', 'promote'], x => x.to === t.id && !!s.drivers[x.who]); if (inn) { put('fichado', apellido(s, inn.who)); put('fichadoDe', inn.from && inn.from !== t.id && s.teams[inn.from]?.name); } const gone = ll(['staffLeave'], x => x.from === t.id && !!s.staff[x.who]); if (gone) { v.fugado = s.staff[gone.who]!.name; v.fugadoRol = ROLE[s.staff[gone.who]!.role]; put('fugadoA', gone.to && s.teams[gone.to]?.name); }
  const come = ll(['staffSign'], x => x.to === t.id && x.from !== t.id && !!s.staff[x.who]); if (come) { v.llegado = s.staff[come.who]!.name; v.llegadoRol = ROLE[s.staff[come.who]!.role]; } const swap = ll(['swap'], x => x.from === t.id && !t.drivers.includes(x.who) && !!s.drivers[x.who]); if (swap) put('bajado', apellido(s, swap.who)); const big = ll(['sign'], x => x.to !== t.id && x.from !== x.to && !!x.from && x.from !== t.id && (s.drivers[x.who]?.attrs.pace ?? 0) >= 86); if (big) { put('bombazo', apellido(s, big.who)); put('bombazoA', big.to && s.teams[big.to]?.name); }
  const ret = ll(['retire'], x => !!s.drivers[x.who]); if (ret) put('retirado', apellido(s, ret.who));
  const pibe = t.academy.map(x => s.drivers[x]).filter(x => x && (x.series === 'F2' || x.series === 'F3')).map(x => { const st = s.juniors[x!.series === 'F2' ? 'f2' : 'f3'].standings, i = st.findIndex(y => y.id === x!.id); return { d: x!, i, wins: st[i]?.wins ?? 0 }; }).filter(x => x.i >= 0 && x.i < 6).sort((x, y) => x.i - y.i)[0]; if (pibe && s.juniors[pibe.d.series === 'F2' ? 'f2' : 'f3'].rounds.some(r => r.done)) { v.juvenil = pibe.d.last; v.juvenil_g = pibe.d.gender ?? 'm'; v.juvenilPos = pibe.i + 1; v.serie = pibe.d.series; }
  if (t.board.ultimatum) { const u = s.biz?.ultimatums[t.id]; if (u) { v.ultimatumPuntos = u.needPoints; put('ultimatumGp', s.season.rounds.find(r => r.dates[1] === u.by)?.gpName); } } put('sinDirectorio', t.board.confidence < 34 && 1); const cap = t.finance.capReports.at(-1); if (cap && cap.verdict !== 'ok' && cap.year === s.year - 1) v.topeAnio = cap.year;
  const others = allTeams(s).filter(x => !x.isPlayer && x.finance.capReports.at(-1)?.year === s.year - 1 && ['minor', 'material'].includes(x.finance.capReports.at(-1)!.verdict))[0]; if (others) v.topeAjeno = others.name;
  const saleO = s.biz?.sales.find(x => x.team === t.id); if (saleO) v.comprador = saleO.name; const title = t.finance.deals.find(d => d.tier === 'title'); if (title && title.until <= s.year) v.principalVence = title.until;
  if (up) { const c = CIRCUIT_BY_ID[up.circuit]; v.fecha = up.round; if (up.sprint) v.sprint = 1; if (c) { v.sobrepaso = Math.round(c.overtaking); put('dificilPasar', c.overtaking < 32 && 1); put('callejero', c.street && 1); put('muchaCarga', c.downforce > 72 && 1); put('muchoMotor', c.powerSens > 72 && 1); put('muchoDesgaste', c.tyreWear > 68 && 1); put('scSeguro', c.scProb >= 0.6 && Math.round(c.scProb * 10)); put('altura', c.altitude > 1500 && c.altitude); put('primeraVez', c.firstGp >= s.year && 1); } const old = s.archive.at(-1)?.rounds.find(r => r.circuit === up.circuit); if (old) { put('ganadorAnterior', apellido(s, old.winner)); } }
  if (last) { const c = CIRCUIT_BY_ID[last.circuit]; if (c?.street) v.ultimoCallejero = 1; }
  const y = t.board.history.length; if (y) v._ = 0; delete v._;
  const m = s.manager; if (m.contractUntil <= s.year) v.jefeVence = m.contractUntil; 
  for (const k of ['title', 'equalStatus', 'legal', 'nextYear', 'staff', 'pu', 'promiseResult', 'sprints', 'costCap', 'win', 'rival', 'reliability']) { Object.assign(v, dicho(s, k)); }
  return v;
}
/** Lo que depende del piloto del que se habla. */
function delPiloto(s: GameState, id: DriverId): Vars {
  const d = s.drivers[id]!, v: Vars = {}, t = player(s), mate = teammate(s, id), row = s.season.drivers.find(r => r.id === id), last = ultima(s), R = race(last), c = R?.classification.find(x => x.driverId === id), Q = last?.results.Q?.classification, top = s.season.drivers[0], next = upcomingRound(s);
  const put = (k: string, x: string | number | undefined | null | false): void => { if (x !== undefined && x !== null && x !== false && x !== '') v[k] = x; };
  Object.assign(v, dicho(s, `driverSafe.${id}`, 'driverSafe')); v.edad = ageAt(d.birth, s.date); if (row && corridas(s)) { v.pPos = row.pos; v.pPuntos = row.points; if (top && top.id !== id) v.difLider = top.points - row.points; if (row.wins) v.pVictorias = row.wins; const best = row.positions.findIndex(x => x > 0); if (best >= 0) v.pMejor = best + 1; }
  if (c) {
    if (c.status === 'finished') { v.carrera = c.pos; if (c.pos === 1) { v.gano = 1; if (d.career.wins === 1) v.primerTriunfo = d.career.starts; } if (c.pos === 2 || c.pos === 3) { v.podio = c.pos; if (d.career.podiums === 1) v.primerPodio = 1; } if (c.points) v.pSumo = c.points; if (c.gridPos - c.pos >= 4) v.remonto = c.gridPos - c.pos; if (c.pos - c.gridPos >= 5) v.cayo = c.pos - c.gridPos; } v.largo = c.gridPos; if (c.status === 'dnf') { v.abandono = 1; v.vuelta = Math.max(1, c.laps); if (c.dnfKind === 'mechanical') put('rotura', ROTURA[c.dnfCause ?? ''] ?? 'una rotura'); if (c.dnfKind === 'crash') v.despiste = 1; if (c.dnfKind === 'collision') v.choque = 1; }
    if (c.penaltyS >= 5) v.sancion = c.penaltyS; if (c.overtakes >= 6) v.pasadas = c.overtakes; const slow = Math.max(0, ...c.pitTimes); if (slow > 4.5) v.parada = s1(slow); if (c.damageCost > 1) v.dano = dinero(c.damageCost); if (c.status === 'finished' && c.stops) v.paradas = c.stops; if (c.rating >= 8.5) v.brillante = 1;
    const other = R!.events.find(e => (e.type === 'contact') && (e.car === c.idx || e.other === c.idx)); if (other) { const oi = other.car === c.idx ? other.other : other.car, o = R!.classification.find(x => x.idx === oi); if (o && o.driverId !== id) { v.tocadoVuelta = Math.max(1, other.lap); if (o.teamId === t.id) v.toqueInterno = 1; else { put('tocado', apellido(s, o.driverId)); put('tocadoEquipo', s.teams[o.teamId]?.name); } } }
  }
  const q = Q?.find(x => x.driverId === id), qm = mate && Q?.find(x => x.driverId === mate.id); if (q) v.clasifico = q.pos; if (q && qm && q.bestLap > 20 && qm.bestLap > 20 && Math.abs(q.bestLap - qm.bestLap) < 3) { const g = q.bestLap - qm.bestLap; if (g > 0.25) v.detrasQ = s1(g, 3); else if (g < -0.25) v.delanteQ = s1(-g, 3); }
  if (mate) { let a = 0, b = 0; for (const r of s.season.rounds) { const x = r.results.Q?.classification, i = x?.find(y => y.driverId === id)?.pos, j = x?.find(y => y.driverId === mate.id)?.pos; if (i && j) { if (i < j) a++; else b++; } } if (a + b >= 4) { v.dueloG = a; v.dueloP = b; if (a >= b + 4) v.barre = 1; if (b >= a + 4) v.barrido = 1; } const m = s.season.drivers.find(r => r.id === mate.id); if (row && m && corridas(s) >= 4) { const g = row.points - m.points; if (g >= 15) v.masPuntos = g; if (g <= -15) v.menosPuntos = -g; if (Math.abs(g) <= 6) v.parejos = Math.abs(g); v.compPuntos = m.points; } if (d.relMate < -25) v.pelea = 1; }
  if (d.contract && d.contract.until <= s.year && !d.nextContract && t.drivers.includes(id)) v.contratoVence = d.contract.until; if (d.nextContract && d.nextContract.team !== t.id) put('seVa', s.teams[d.nextContract.team]?.name); if (d.contract && d.contract.until > s.year) v.contratoHasta = d.contract.until;
  const rum = s.market.rumors.find(r => r.about.includes(id) && r.about.some(x => x !== t.id && s.teams[x]) && diffDays(r.date, s.date) <= 40 && /driver(To|TwoTeams|In|Out)|talks/.test(r.key)); if (rum) put('pretendiente', s.teams[rum.about.find(x => x !== t.id && !!s.teams[x]) ?? '']?.name);
  const nth = d.career.starts + (next?.results.RACE ? 0 : 1); if (nth <= 6) v.debutante = nth; const cent = nth; if (cent >= 50 && cent % 50 === 0) v.hito = cent; if (next && next.nat === d.nat) v.enCasa = 1; const pp = d.penaltyPoints.filter(x => diffDays(x.date, s.date) < 365).reduce((a, x) => a + x.points, 0); if (pp >= 7) v.puntosCarnet = pp; if (d.injury && d.injury.until > s.date) v.lesion = 1; if (d.morale < 38) v.bajon = 1; if (d.career.wins === 0 && row && (row.positions[1] || row.positions[2])) v.sinGanar = d.career.starts; if (d.career.titles) v.titulos = d.career.titles; if (d.career.wins) v.triunfos = d.career.wins;
  const lastRes = s.season.rounds.filter(r => r.status === 'done').slice(-4).map(r => race(r)?.classification.find(x => x.driverId === id)).filter((x): x is SessionCarResult => !!x), zero = lastRes.length === 4 && lastRes.every(x => !x.points); if (zero) v.sinSumar = 4; const cr = s.season.rounds.flatMap(r => Object.values(r.results).map(x => x?.classification.find(y => y.driverId === id))).filter(x => x?.dnfKind === 'crash' || (x?.damageCost ?? 0) > 0.8).length; if (cr >= 3) v.choques = cr;
  return v;
}
function delRival(s: GameState, id: TeamId): Vars {
  const t = s.teams[id]; if (!t) return {}; const v: Vars = {}, me = teamPoints(s, s.playerTeam), it = teamPoints(s, id), last = race(ultima(s))?.classification.filter(c => c.teamId === id);
  if (corridas(s)) { v.rivalPos = teamPos(s, id); v.rivalPuntos = it; if (it > me) v.rivalArriba = it - me; else if (me > it) v.rivalAbajo = me - it; else v.empatados = me; if (last?.length) { const p = last.reduce((a, c) => a + c.points, 0); if (p) v.rivalSumo = p; const b = last.filter(c => c.status === 'finished').sort((a, b2) => a.pos - b2.pos)[0]; if (b) { v.rivalMejor = b.pos; const n = apellido(s, b.driverId); if (n) v.rivalPiloto = n; } } }
  const part = t.designs.filter(d => d.year === s.year && (d.introducedRound ?? 0) > 1 && corridas(s) - (d.introducedRound ?? 0) <= 2)[0]; if (part) v.rivalPieza = PART[part.type]; const rel = player(s).relTeams[id] ?? 0; if (rel < -25) v.malaRelacion = 1; if (t.pu.pu === player(s).pu.pu) v.mismoMotor = 1;
  return v;
}
let memo: { s: GameState; k: string; v: Map<string, Vars> } | null = null;
/** Todo lo citable hoy para esos actores. */
export function hechos(s: GameState, a: Actors): Vars {
  const k = `${s.date}|${s.nextId}|${corridas(s)}|${ultima(s)?.results.RACE ? 1 : 0}|${s.season.rounds.find(r => r.status === 'live')?.results.Q ? 1 : 0}`; if (!memo || memo.s !== s || memo.k !== k) memo = { s, k, v: new Map() };
  const get = (id: string, f: () => Vars): Vars => { let x = memo!.v.get(id); if (!x) { x = f(); memo!.v.set(id, x); } return x; };
  const live = s.season.rounds.find(r => r.status === 'live')?.results.Q, pole = live?.classification.find(c => c.pos === 1), pv: Vars = pole && pole.teamId === s.playerTeam ? { poleman: s.drivers[pole.driverId]!.last, poleDif: s1(Math.abs((live!.classification.find(c => c.pos === 2)?.bestLap ?? pole.bestLap) - pole.bestLap), 3), poleLugar: placeOf(live!.circuit), ...(s.drivers[pole.driverId]!.career.poles <= 1 ? { primeraPole: 1 } : {}) } : {};
  return { ...get('t', () => delEquipo(s)), ...pv, ...(a.driver && s.drivers[a.driver] ? get(`d${a.driver}`, () => delPiloto(s, a.driver!)) : {}), ...get(`r${a.team ?? ''}`, () => delRival(s, a.team ?? closestRival(s).id)) };
}
/** Quiénes pueden ser tema: el equipo solo, cada titular con su compañero y el rival más cercano. */
export function pressActors(s: GameState): Actors[] {
  const ds = teamDrivers(s, player(s)), r = closestRival(s).id, out: Actors[] = [{}];
  for (const d of ds) { const m = ds.find(x => x.id !== d.id); out.push({ driver: d.id, ...(m ? { driver2: m.id } : {}) }); }
  out.push({ team: r }); const w = ultima(s)?.results.RACE?.classification.find(c => c.pos === 1)?.teamId; if (w && w !== s.playerTeam && w !== r) out.push({ team: w }); const den = s.politics.investigations.find(i => i.status === 'open' && (i.accused === s.playerTeam || i.by === s.playerTeam)); const o = den && (den.accused === s.playerTeam ? den.by : den.accused); if (o && s.teams[o] && !out.some(x => x.team === o)) out.push({ team: o });
  return out;
}
