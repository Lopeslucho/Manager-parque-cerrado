/**
 * Tope de gastos con los tiempos reales: cierre el 31/12, declaración el 31/3, preguntas en agosto-septiembre y certificados o sanciones en octubre.
 * Menos de 2 % de exceso: acuerdo con multa y menos túnel. De 2 % para arriba: quita obligatoria de puntos del año de la infracción.
 */
import type { GameState, TeamId } from '../../types';
import { addDays } from '../../util/dates';
import { clamp, round } from '../../util/math';
import { chance, rndRange } from '../../util/rng';
import { dinero, pct } from '../../util/format';
import { addLedger, addMoment, allTeams, boardEvent, logDecision, schedule } from '../common';
import { CAP } from './config';
import { biz, type CapCase } from './state';
import { T, projectedCapM } from './flows';
import { addReputation } from './fans';
import { bookPrizes, recordHeritage } from './prizes';
import { sponsorSat } from './sponsors';
import { staffEffect } from './neighbors';
import { isBoss } from './board';
import { bizNews, mail } from './texts';

/** Límite de cada equipo: base del año, integración del motor, fechas y sprints de más, arrastre y sanciones. */
export function capLimitM(s: GameState, team: TeamId): number {
  const rs = s.season.rounds, races = Math.max(0, rs.length - CAP.racesIncluded), sprints = Math.max(0, rs.filter(r => r.sprint).length - CAP.sprintsIncluded), b = biz(s);
  const motor = CAP.puIntegration.reduce((a, x) => a + (x.years.includes(s.year) ? x.totalM / x.years.length : 0), 0);
  return round(s.regs.costCapM + motor + races * CAP.perExtraRaceM + sprints * CAP.perExtraSprintM + (b.carryM[team] ?? 0) - (b.capCutM[team] ?? 0), 2);
}
/** 1 de enero: límites nuevos y arrastre de lo que sobró (hasta 2 M, desde 2027). */
export function openCapYear(s: GameState): void {
  const b = biz(s), y = s.year - 1;
  for (const t of allTeams(s)) { const k = b.books[t.id]?.find(x => x.year === y), left = k ? k.limitM - k.capM : 0; b.carryM[t.id] = s.year >= 2027 ? round(clamp(left, 0, CAP.carryOverM), 2) : 0; t.finance.capLimitM = capLimitM(s, t.id); }
  b.capCutM = {};
}
/** 31 de marzo: se presentan las cuentas del año anterior y la FIA abre los casos. Todavía no hay nada público. */
export function fileReports(s: GameState): void {
  const b = biz(s), y = s.year - 1;
  for (const t of allTeams(s)) {
    const k = b.books[t.id]?.find(x => x.year === y); if (!k || b.cases.some(c => c.team === t.id && c.year === y)) continue; const over = k.capM - k.limitM, p = over / k.limitM;
    // un área administrativa floja presenta mal los papeles
    if (over <= 0.05) { if (chance(s, clamp(0.045 - staffEffect(s, t.id, 'commercialDirector') / 2600, 0.005, 0.045))) b.cases.push({ team: t.id, year: y, overM: 0, pct: 0, verdict: 'procedural', stage: 'rumor', fineM: 0.45, atrPct: 0, pointsOff: 0, capCutM: 0 }); continue; }
    const minor = p < CAP.minorPct, m = round(over, 2);
    b.cases.push({
      team: t.id, year: y, overM: m, pct: p, verdict: minor ? 'minor' : 'material', stage: 'rumor',
      // referencia: Red Bull 2021, 1,6 % de exceso = 7 M y 10 % de túnel
      fineM: round(minor ? 2 + 3 * p * 100 : 10 + over * 1.5, 1), atrPct: Math.round(minor ? 3 + 4.5 * p * 100 : clamp(12 + 2 * p * 100, 15, 25)), pointsOff: minor ? 0 : Math.round(clamp(12 + 900 * (p - CAP.minorPct), 12, 120)), capCutM: minor ? 0 : round(clamp(over, 2, 12), 1),
    });
  }
}
const open = (s: GameState): CapCase[] => biz(s).cases.filter(c => c.stage !== 'closed');
/** Agosto-septiembre: el paddock se entera de que hay preguntas. */
export function capRumors(s: GameState): void {
  for (const c of open(s)) { if (c.verdict === 'procedural' || c.stage !== 'rumor') continue; bizNews(s, 'capRumor', c.team, { anio: c.year }, -0.4); if (isBoss(s, c.team)) mail(s, 'capRumor', { anio: c.year }, { kind: 'fia', link: { screen: 'finance' } }); }
}
/** Octubre: certificados y acuerdos. */
export function capVerdicts(s: GameState): void {
  const y = s.year - 1, list = open(s).filter(c => c.year === y);
  for (const t of allTeams(s)) {
    const k = biz(s).books[t.id]?.find(x => x.year === y), c = list.find(x => x.team === t.id); if (!k || c) continue; t.finance.capReports.push({ year: y, spentM: round(k.capM, 2), limitM: k.limitM, verdict: 'ok' });
    if (isBoss(s, t.id)) mail(s, 'capClean', { anio: y, gasto: dinero(k.capM), limite: dinero(k.limitM) }, { kind: 'fia' });
  }
  if (!list.length) { bizNews(s, 'capClean', null, { anio: y }, 0.2); return; }
  for (const c of list) {
    if (c.verdict === 'material') { panel(s, c, false); continue; } if (!isBoss(s, c.team)) { settle(s, c); continue; }
    c.stage = 'offer'; const id = `${c.team}:${c.year}`;
    mail(s, 'capDeal', { anio: c.year, tipo: c.verdict === 'procedural' ? 'una falta de procedimiento' : 'un exceso menor', detalle: c.verdict === 'procedural' ? 'documentación presentada fuera de término' : `${dinero(c.overM)} por encima del límite, un ${pct(c.pct, 1)}`, multa: dinero(c.fineM), tunel: c.atrPct ? ` y ${c.atrPct} % menos de túnel durante doce meses` : '' }, {
      kind: 'fia', urgent: true, expires: addDays(s.date, 14), defaultChoice: 'sign', link: { screen: 'finance' }, choices: [
        { id: 'sign', label: 'Firmar el acuerdo', hint: 'Cierra el caso hoy', action: `biz:cap:sign:${id}` }, { id: 'fight', label: 'Ir al Panel de Adjudicación', hint: 'Una de cada tres veces baja a la mitad. Si no, sube y puede sumar quita de puntos', action: `biz:cap:fight:${id}` }] });
  }
}
/** Se aplica la sanción: multa a 30 días, túnel por doce meses y, si corresponde, puntos y tope. */
function settle(s: GameState, c: CapCase): void {
  c.stage = 'closed'; const t = T(s, c.team), k = biz(s).books[c.team]?.find(x => x.year === c.year), keys: string[] = []; schedule(s, 30, 'business:capFine', { team: c.team, m: c.fineM });
  if (c.atrPct) { s.flags[`biz.atrPenalty.${c.team}`] = c.atrPct; s.flags[`biz.atrPenaltyUntil.${c.team}`] = addDays(s.date, 365); keys.push('atr'); }
  if (c.capCutM) { biz(s).capCutM[c.team] = c.capCutM; t.finance.capLimitM = round(t.finance.capLimitM - c.capCutM, 2); keys.push('cap'); } if (c.pointsOff) { deductPoints(s, c.team, c.year, c.pointsOff); keys.push('points'); }
  t.finance.capReports.push({ year: c.year, spentM: round(k?.capM ?? 0, 2), limitM: k?.limitM ?? 0, verdict: c.verdict, penaltyKey: `cap.${['fine', ...keys].join('+')}` });
  if (c.verdict === 'procedural') return; const big = c.verdict === 'material'; bizNews(s, big ? 'capMaterial' : 'capMinor', c.team, { monto: dinero(c.fineM), anio: c.year }, big ? -0.9 : -0.5);
  addReputation(s, c.team, big ? -6 : -2); sponsorSat(s, c.team, big ? -12 : -5, undefined, 'spo.scandal'); boardEvent(s, c.team, big ? -16 : -6, 'board.capBreach'); if (T(s, c.team).isPlayer) addMoment(s, big ? 9 : 6, 'mom.capBreach', { anio: c.year, monto: dinero(c.fineM) });
}
/** Panel: gana uno de cada tres casos menores. En los materiales no hay acuerdo posible. */
function panel(s: GameState, c: CapCase, contested: boolean): void {
  if (contested) { if (chance(s, 0.34)) { c.fineM = round(c.fineM * 0.5, 1); c.atrPct = Math.round(c.atrPct * 0.5); } else { c.fineM = round(c.fineM * 1.5, 1); c.atrPct = Math.min(25, Math.round(c.atrPct * 1.4) + (c.verdict === 'minor' ? 2 : 0)); if (c.verdict === 'minor' && chance(s, 0.5)) c.pointsOff = Math.round(rndRange(s, 5, 20)); } }
  settle(s, c); if (isBoss(s, c.team)) mail(s, 'capPanel', { anio: c.year, sancion: [`multa de ${dinero(c.fineM)}`, c.atrPct ? `${c.atrPct} % menos de túnel por un año` : '', c.pointsOff ? `quita de ${c.pointsOff} puntos en el campeonato ${c.year}` : '', c.capCutM ? `tope ${dinero(c.capCutM)} más bajo` : ''].filter(Boolean).join(', ') }, { kind: 'fia', urgent: true, link: { screen: 'finance' } });
}
export function answerCap(s: GameState, act: string, team: TeamId, year: number): string {
  const c = biz(s).cases.find(x => x.team === team && x.year === year && x.stage === 'offer'); if (!c) return 'cap.gone';
  logDecision(s, { kind: 'other', summaryKey: act === 'fight' ? 'dec.capPanel' : 'dec.capDeal', vars: { anio: year, multa: dinero(c.fineM) }, expected: { metric: 'biz:confidence', value: round(T(s, team).board.confidence), lo: 30, hi: 90 }, reviewOn: addDays(s.date, 90) }); if (act === 'fight') panel(s, c, true); else settle(s, c); return 'cap.closed';
}
export function payFine(s: GameState, team: TeamId, m: number): void { addLedger(s, team, 'fines', -m, { inCap: false, noteKey: 'led.capFine' }); }

/** Quita puntos de una temporada cerrada: reordena la tabla, los títulos, el historial y los premios que faltan cobrar. */
export function deductPoints(s: GameState, team: TeamId, year: number, pts: number): void {
  const a = s.archive.find(x => x.year === year); if (!a) return; const before = a.teams.map(r => r.id), row = a.teams.find(r => r.id === team); if (!row) return; row.points = Math.max(0, row.points - pts);
  // a igualdad de puntos manda el orden previo
  a.teams.sort((x, y) => y.points - x.points || before.indexOf(x.id) - before.indexOf(y.id)); a.teams.forEach((r, i) => { r.pos = i + 1; const h = s.teams[r.id]?.history.find(x => x.year === year); if (h) { h.pos = i + 1; h.points = r.points; } if (year === s.year - 1) biz(s).lastPos[r.id] = i + 1; });
  const order = a.teams.map(r => r.id); if (order.join() === before.join()) return; recordHeritage(s, year, order); if (year === s.year - 1) bookPrizes(s, s.year, order);
  if (order[0] !== before[0]) { const w = s.teams[order[0]!], l = s.teams[before[0]!]; if (l) l.titles.constructors = Math.max(0, l.titles.constructors - 1); if (w) w.titles.constructors++; a.awards.constructors = order[0]!; }
}
export function capProjection(s: GameState, team: TeamId): { spentM: number; projectedM: number; limitM: number; risk: 'ok' | 'minor' | 'material' } {
  const f = T(s, team).finance, p = projectedCapM(s, team), over = p / f.capLimitM - 1; return { spentM: round(f.capSpentM, 2), projectedM: round(p, 2), limitM: f.capLimitM, risk: over <= 0 ? 'ok' : over < CAP.minorPct ? 'minor' : 'material' };
}
/** Primero de cada mes desde mayo: avisa una vez por trimestre si el cierre se pasa. */
export function capWarning(s: GameState): void {
  const id = s.playerTeam; if (!isBoss(s, id) || Number(s.date.slice(5, 7)) < 5) return; const p = capProjection(s, id), last = s.flags['biz.capWarned']; if (p.risk === 'ok' || (typeof last === 'string' && addDays(last, 80) > s.date)) return; s.flags['biz.capWarned'] = s.date;
  mail(s, 'capWarn', { proyeccion: dinero(p.projectedM), limite: dinero(p.limitM) }, { kind: 'report', urgent: true, link: { screen: 'finance' } });
}
