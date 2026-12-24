/**
 * Directorio: metas, confianza y continuidad del jefe. Rige para todos los equipos.
 * Tres reglas: la vara es el puesto que corresponde al auto (±1 según la ambición del dueño), el rendimiento se mide contra esa vara,
 * y nadie es despedido sin aviso con motivo y, después, un plazo con meta y fecha.
 */
import type { ActionResult, Explanation, GameState, TeamId } from '../../types';
import { addDays, diffDays } from '../../util/dates';
import { avg, clamp, round, sum } from '../../util/math';
import { chance, normal, rndInt } from '../../util/rng';
import { dinero, ordinal } from '../../util/format';
import { addLedger, addMoment, allTeams, boardEvent, boardMercy, fail, lastDoneRound, logDecision, ok, teamStanding, unflag } from '../common';
import { biz } from './state';
import { KINDS } from './owners';
import { T, annualCostsM, liveRounds, ownIncomeM, projectedCapM } from './flows';
import { carOrder, replaceBoss } from './neighbors';
import { commit, openWith } from './commitments';
import { REASON, bizNews, bossName, mail } from './texts';

const doneRounds = (s: GameState): number => s.season.rounds.filter(r => r.status === 'done').length;
export const isBoss = (s: GameState, team: TeamId): boolean => T(s, team).isPlayer && !s.manager.unemployed;

/** Paciencia del dueño; con el jugador al mando pesa también la dificultad. */
const patienceOf = (s: GameState, team: TeamId): number => clamp((biz(s).owners[team]?.patience ?? 50) + (isBoss(s, team) ? boardMercy(s) : 0), 0, 100);

// ───────────── Puesto esperado ─────────────
/** Puesto que corresponde al auto: sobre todo ritmo, algo de lo que el equipo venía haciendo. */
export function expectedPos(s: GameState, team: TeamId): number {
  const n = s.teamOrder.length, last = biz(s).lastPos[team] ?? n, o = carOrder(s), car = o ? o.indexOf(team) + 1 : last; return clamp(0.75 * car + 0.25 * last, 1, n);
}
/** Meta anual: lo esperado, un puesto más si el dueño es ambicioso, uno menos si tiene los pies en la tierra. */
export function targetFor(s: GameState, team: TeamId): number {
  const a = biz(s).owners[team]?.ambition ?? 60, e = expectedPos(s, team); return clamp(Math.round(e + (a >= 80 ? -0.7 : a < 52 ? 0.6 : 0)), 1, s.teamOrder.length);
}
export const isRookieTeam = (s: GameState, team: TeamId): boolean => { const t = T(s, team); return !!t.custom && !t.history.some(h => h.year >= 2026); };
/** Puntos por fecha que suele sumar cada puesto de constructores (101 por carrera más los sprints). */
const PPR = [30, 23, 19, 15, 6, 4.5, 3.5, 2.8, 2.1, 1.3, 0.6, 0.4, 0.3, 0.2];
export function pointsPerRound(pos: number): number { const i = clamp(pos, 1, PPR.length) - 1, a = Math.floor(i), f = i - a; return PPR[a]! * (1 - f) + (PPR[a + 1] ?? PPR[a]!) * f; }
const expectedBest = (pos: number): number => 1.3 + (pos - 1) * 1.7;

export function goalText(s: GameState, team: TeamId, pos = T(s, team).board.targetPos): string {
  const t = T(s, team); if (t.board.targetKey === 'goal.newTeam') { const r = s.flags[`biz.rival.${team}`]; return `llegar a la meta en 7 de cada 10 largadas y terminar adelante de ${typeof r === 'string' ? s.teams[r]?.name ?? 'tu rival' : 'tu rival'}`; }
  return pos === 1 ? 'ganar el título de constructores' : `terminar ${ordinal(pos)} o mejor en constructores`;
}
type LongTerm = GameState['teams'][string]['board']['longTerm'][number];
export const longText = (g: LongTerm): string => ({
  'lt.title': `ganar un título antes de que termine ${g.by}`, 'lt.win': `ganar una carrera antes de que termine ${g.by}`, 'lt.podium': `subir al podio antes de que termine ${g.by}`,
  'lt.pos': `terminar ${ordinal(g.target)} o mejor en ${g.by}`, 'lt.profit': `cerrar ${g.by} sin depender del aporte de los dueños`,
} as Record<string, string>)[g.key] ?? '';
function longTermGoals(s: GameState, team: TeamId): LongTerm[] {
  const o = biz(s).owners[team]!, e = expectedPos(s, team), by = s.year + (patienceOf(s, team) > 60 ? 4 : 3), out: LongTerm[] = [];
  if (e <= 2.5) out.push({ key: 'lt.title', by, target: 1 }); else if (e <= 5) out.push({ key: 'lt.win', by, target: 1 }); else if (e <= 8) out.push({ key: 'lt.podium', by, target: 1 });
  if (e > 3) out.push({ key: 'lt.pos', by, target: Math.max(1, Math.round(e - (o.ambition >= 75 ? 3 : 2))) }); if (o.frugality >= 65) out.push({ key: 'lt.profit', by, target: 0 });
  return out;
}

// ───────────── Metas del año ─────────────
/** Enero (o al asumir): metas nuevas. Las de largo plazo se conservan hasta que vencen. */
export function setGoals(s: GameState, team: TeamId, o: { fresh?: boolean } = {}): void {
  const t = T(s, team), b = t.board; b.targetPos = targetFor(s, team); b.targetKey = 'goal.pos';
  if (isRookieTeam(s, team)) { b.targetKey = 'goal.newTeam'; b.targetPos = Math.max(1, s.teamOrder.length - 1); s.flags[`biz.rival.${team}`] ??= rivals(s, team)[0] ?? ''; } else delete s.flags[`biz.rival.${team}`];
  if (o.fresh || !b.longTerm.length) b.longTerm = longTermGoals(s, team);
  if (isBoss(s, team)) goalCommitments(s);
}
/** Los tres equipos más accesibles: últimos en ritmo. */
export const rivals = (s: GameState, team: TeamId): TeamId[] => (carOrder(s) ?? [...s.teamOrder].sort((a, b) => (biz(s).lastPos[a] ?? 99) - (biz(s).lastPos[b] ?? 99))).filter(x => x !== team).slice(-3).reverse();
function goalCommitments(s: GameState): void {
  const id = s.playerTeam, t = T(s, id), due = `${s.year}-12-31`; const goal = (c: (typeof s.commitments)[number]): boolean => ['biz:constructorsPos', 'biz:finishRate', 'biz:beatTeam'].includes(c.metric);
  s.commitments = s.commitments.filter(c => !(goal(c) && c.status === 'open' && c.madeOn === s.date)); for (const c of s.commitments) if (goal(c) && c.status === 'open') c.status = 'void';
  if (t.board.targetKey === 'goal.newTeam') {
    const r = String(s.flags[`biz.rival.${id}`] ?? ''); commit(s, { kind: 'board', id, textKey: 'com.finishRate', vars: { n: 70, anio: s.year }, metric: 'biz:finishRate', target: 70, due });
    if (r) commit(s, { kind: 'board', id, textKey: 'com.beatTeam', vars: { rivalId: r, rival: s.teams[r]?.name ?? r, anio: s.year }, metric: 'biz:beatTeam', target: 1, due });
  } else commit(s, { kind: 'board', id, textKey: 'com.constructorsPos', vars: { pos: t.board.targetPos, anio: s.year }, metric: 'biz:constructorsPos', target: t.board.targetPos, due });
}
const contribution = (s: GameState, team: TeamId): string => { const m = T(s, team).finance.ownerBudgetM; return m >= 1 ? `Los dueños ponen ${dinero(m)} este año` : 'Este año los dueños no ponen plata: el equipo se paga solo'; };
export function goalsMail(s: GameState, key: 'welcome' | 'goals' = 'goals'): void {
  const id = s.playerTeam, t = T(s, id), o = biz(s).owners[id]!, k = KINDS[o.kind];
  if (t.board.targetKey === 'goal.newTeam') {
    mail(s, 'goalsNew', { anio: s.year, fin: 7, rival: s.teams[String(s.flags[`biz.rival.${id}`])]?.name ?? '' }, { kind: 'board', from: k.from, urgent: true, expires: addDays(s.date, 14), defaultChoice: 'ok', link: { screen: 'board' },
      choices: rivals(s, id).map((r, i) => ({ id: i === 0 ? 'ok' : `r${i}`, label: `Medirnos contra ${s.teams[r]!.name}`, hint: s.teams[r]!.history.some(h => h.year === s.year - 1 && (h.points > 0 || h.year > 2025)) ? `Terminó ${ordinal(biz(s).lastPos[r] ?? s.teamOrder.length)} el año pasado` : 'No corrió el año pasado', action: `biz:goals:rival:${r}` })) }); return;
  }
  const extra = extraForHigher(s, id);
  mail(s, key, { equipo: t.name, anio: s.year, objetivo: goalText(s, id), largo: t.board.longTerm.map(longText).join('; '), aporte: contribution(s, id) }, {
    kind: 'board', from: k.from, urgent: true, expires: addDays(s.date, 14), defaultChoice: 'ok', link: { screen: 'board' },
    choices: [
      { id: 'ok', label: 'Aceptar las metas', hint: 'Queda en el libro de compromisos', action: 'biz:goals:ok' },
      ...(t.board.targetPos < s.teamOrder.length ? [{ id: 'low', label: 'Pedir un puesto menos', hint: `Probabilidad cercana a ${Math.round(lowerP(s, id) * 10) * 10} %. Si lo rechazan, baja un poco la confianza`, action: 'biz:goals:lower' }] : []),
      ...(t.board.targetPos > 1 && extra >= 2 ? [{ id: 'high', label: 'Ofrecer un puesto más a cambio de presupuesto', hint: `Suma ${dinero(extra)} este año. La meta sube a ${ordinal(t.board.targetPos - 1)}`, action: 'biz:goals:higher' }] : []),
    ],
  });
}
const lowerP = (s: GameState, team: TeamId): number => { const o = biz(s).owners[team]!, gap = expectedPos(s, team) - T(s, team).board.targetPos; return clamp(0.25 + gap * 0.3 + (patienceOf(s, team) - 50) / 130 + (s.manager.skills.negotiation - 50) / 160, 0.1, 0.9); };
const extraForHigher = (s: GameState, team: TeamId): number => { const o = biz(s).owners[team]!; return round(clamp(o.commitM * 0.18 * (o.wealth / 80) * (1.2 - o.frugality / 160), 0, 18), 1); };
export function answerGoals(s: GameState, act: string, arg?: string): string {
  const id = s.playerTeam, t = T(s, id), b = t.board, o = biz(s).owners[id]!; if (b.targetKey === 'goal.newTeam') { if (arg && s.teams[arg]) s.flags[`biz.rival.${id}`] = arg; goalCommitments(s); return 'commit.made'; }
  const review = (): void => { logDecision(s, { kind: 'promise', summaryKey: 'dec.boardGoal', vars: { objetivo: goalText(s, id), anio: s.year }, expected: { metric: `biz:pos:${id}`, value: b.targetPos, lo: Math.max(1, b.targetPos - 1), hi: Math.min(s.teamOrder.length, b.targetPos + 1) }, reviewOn: `${s.year}-12-20` }); };
  if (act === 'lower') { if (chance(s, lowerP(s, id))) { b.targetPos = Math.min(s.teamOrder.length, b.targetPos + 1); mail(s, 'goalsLowerOk', { objetivo: goalText(s, id) }, { kind: 'board', from: KINDS[o.kind].from }); } else { boardEvent(s, id, -3, 'board.meeting'); mail(s, 'goalsLowerNo', {}, { kind: 'board', from: KINDS[o.kind].from }); } }
  if (act === 'higher') { const m = extraForHigher(s, id); b.targetPos = Math.max(1, b.targetPos - 1); t.finance.ownerBudgetM += m; t.finance.budgetPlan.development = round((t.finance.budgetPlan.development ?? 0) + m * 0.7, 1); s.flags[`biz.goalFixed.${id}`] = s.year; boardEvent(s, id, 4, 'board.meeting'); mail(s, 'goalsHigherOk', { monto: dinero(m), objetivo: goalText(s, id) }, { kind: 'board', from: KINDS[o.kind].from }); }
  goalCommitments(s); review(); return 'commit.made';
}
/** Después de los ensayos: si el auto resultó otro, la vara se corrige. No se corrige si el jugador vendió un puesto por presupuesto. */
export function reviewGoals(s: GameState): void {
  for (const t of allTeams(s)) {
    if (t.board.targetKey === 'goal.newTeam' || s.flags[`biz.goalFixed.${t.id}`] === s.year) continue; const was = t.board.targetPos, now = targetFor(s, t.id), to = clamp(now, was - 2, was + 2); if (to === was) continue;
    t.board.targetPos = to; if (!isBoss(s, t.id)) continue; const c = openWith(s, 'biz:constructorsPos'); if (c) { c.target = to; c.vars.pos = to; }
    mail(s, 'goalsReview', { puesto: Math.round(expectedPos(s, t.id)), objetivo: goalText(s, t.id) }, { kind: 'board', from: KINDS[biz(s).owners[t.id]!.kind].from, link: { screen: 'board' } });
  }
}

// ───────────── Confianza ─────────────
function delta(s: GameState, team: TeamId, d: number, key: string): void {
  const p = patienceOf(s, team), v = d < 0 ? d * (1.35 - 0.7 * p / 100) : d * clamp(1.65 - (T(s, team).board.confidence) / 70, 0.2, 1); if (Math.abs(v) >= 0.05) boardEvent(s, team, round(v, 2), key);
}
/** Resultado contra lo esperado, en puestos: positivo = mejor. Lo comparten directorio, patrocinadores y afición. */
export function relativeResult(s: GameState, team: TeamId): number | null {
  const r = lastDoneRound(s)?.results.RACE; if (!r) return null; const mine = r.classification.filter(c => c.teamId === team); if (!mine.length) return null;
  return expectedBest(0.5 * expectedPos(s, team) + 0.5 * T(s, team).board.targetPos) - Math.min(...mine.map(c => c.pos));
}
export function boardAfterRound(s: GameState): void {
  const n = doneRounds(s), r = lastDoneRound(s)?.results.RACE; if (!r) return;
  for (const t of allTeams(s)) {
    const mine = r.classification.filter(c => c.teamId === t.id); if (!mine.length) continue; const best = Math.min(...mine.map(c => c.pos)), rel = relativeResult(s, t.id) ?? 0, target = t.board.targetPos;
    if (best === 1) delta(s, t.id, target > 3 ? 7 : target > 1 ? 2.6 : 1.4, 'board.win'); else if (best <= 3 && target > 3) delta(s, t.id, target > 6 ? 5 : 2.4, 'board.podium');
    else delta(s, t.id, clamp(rel * 0.34, -1.9, 2.2), rel >= 0 ? 'board.resultAbove' : 'board.resultBelow');
    if (mine.length > 1 && mine.every(c => c.status !== 'finished')) delta(s, t.id, -1.2, 'board.dnf');
    const pos = teamStanding(s, t.id)?.pos; if (pos && n >= 4) { const gap = target - pos; if (gap) delta(s, t.id, clamp(gap * 0.4, -1.5, 1), gap > 0 ? 'board.standingsAbove' : 'board.standingsBelow'); }
    // el tiempo cura: vuelve despacio hacia un punto medio
    const c = t.board.confidence; t.board.confidence = clamp(c + (56 - c) * 0.025, 0, 100);
    if (biz(s).ultimatums[t.id]) judgeUltimatum(s, t.id); else checkTrust(s, t.id);
  }
}
export function boardMonth(s: GameState): void {
  for (const t of allTeams(s)) {
    if (t.finance.cashM < 0 && !s.flags[`biz.freeze.${t.id}`]) delta(s, t.id, -2.6, 'board.loss');
    if (s.date.slice(5, 7) >= '05' && projectedCapM(s, t.id) > t.finance.capLimitM * 1.004) delta(s, t.id, -1.4, 'board.capRisk');
  }
}
/** Motivo que más restó en los últimos 120 días. */
export function mainReason(s: GameState, team: TeamId): string {
  const m = new Map<string, number>(), from = addDays(s.date, -120); for (const h of T(s, team).board.history) if (h.date >= from && h.delta < 0) m.set(h.reasonKey, (m.get(h.reasonKey) ?? 0) + h.delta);
  return [...m.entries()].sort((a, b) => a[1] - b[1])[0]?.[0] ?? 'board.standingsBelow';
}
const reasonWords = (k: string): string => REASON[k] ?? REASON['board.standingsBelow']!;
const mood = (s: GameState, team: TeamId): { warnAt: number; lastAt: number } => { const p = patienceOf(s, team); return { warnAt: 47 - 0.12 * p, lastAt: 37 - 0.14 * p }; };
/** Escalera: primero aviso con motivo; al menos cuatro semanas y dos carreras después, plazo con meta y fecha. */
export function checkTrust(s: GameState, team: TeamId): void {
  const b = biz(s), t = T(s, team), c = t.board.confidence, lim = mood(s, team); if (b.crisis[team]?.stage === 'admin' || (t.isPlayer && s.manager.unemployed)) return;
  const w = b.warnings[team]; if (w && c > lim.warnAt + 14) { delete b.warnings[team]; return; }
  if (diffDays(b.bossSince[team] ?? s.date, s.date) < 170) return;
  if (!w) {
    if (c >= lim.warnAt) return; const reason = mainReason(s, team); b.warnings[team] = { on: s.date, reason };
    if (isBoss(s, team)) mail(s, 'warning', { motivo: reasonWords(reason) }, { kind: 'board', from: KINDS[b.owners[team]!.kind].from, urgent: true, link: { screen: 'board' } }); else if (chance(s, 0.6)) bizNews(s, 'bossPressure', team, {}, -0.4); return;
  }
  if (c >= lim.lastAt || diffDays(w.on, s.date) < 28) return;
  const left = liveRounds(s).filter(r => r.status === 'future'); if (left.length < 3) return; // a fin de año no hay plazo que valga: se retoma con la temporada nueva
  const n = Math.min(left.length, rndInt(s, 4, 5)), end = left[n - 1]!, from = teamStanding(s, team)?.points ?? 0, need = Math.max(1, Math.round(pointsPerRound(Math.max(expectedPos(s, team), t.board.targetPos)) * n * 0.7)), reason = mainReason(s, team);
  b.ultimatums[team] = { from, needPoints: need, by: end.dates[1], reason, rounds: n }; t.board.ultimatum = end.dates[1];
  if (!isBoss(s, team)) { bizNews(s, 'bossPressure', team, {}, -0.5); return; }
  s.flags['board.ultimatum'] = end.dates[1]; commit(s, { kind: 'board', id: team, textKey: 'com.ultimatum', vars: { desde: from, n: need, gp: end.gpName }, metric: 'biz:pointsSince', target: need, due: addDays(end.dates[1], 1) }); addMoment(s, 6, 'mom.ultimatum', { n: need, gp: end.gpName });
  mail(s, 'ultimatum', { aviso: `${Number(w.on.slice(8))}/${Number(w.on.slice(5, 7))}`, motivo: reasonWords(reason), n: need, carreras: n, gp: end.gpName }, { kind: 'board', from: KINDS[b.owners[team]!.kind].from, urgent: true, link: { screen: 'board' } });
}
function clearTrust(s: GameState, team: TeamId, keepWarning = false): void { const b = biz(s); delete b.ultimatums[team]; delete T(s, team).board.ultimatum; if (!keepWarning) delete b.warnings[team]; if (T(s, team).isPlayer) unflag(s, 'board.ultimatum'); }
function judgeUltimatum(s: GameState, team: TeamId): void {
  const b = biz(s), u = b.ultimatums[team]!, t = T(s, team), got = (teamStanding(s, team)?.points ?? 0) - u.from, made = got >= u.needPoints; if (!made && s.date < u.by) return;
  const from = KINDS[b.owners[team]!.kind].from, c = openWith(s, 'biz:pointsSince'); if (c && t.isPlayer) { c.progress = got; c.status = made ? 'kept' : 'broken'; }
  if (made) { clearTrust(s, team); t.board.confidence = Math.max(t.board.confidence, 44); delta(s, team, 6, 'board.standingsAbove'); if (isBoss(s, team)) mail(s, 'ultimatumOk', {}, { kind: 'board', from, urgent: true }); return; }
  // sólo se perdona si se quedó cerca y la confianza se recuperó
  if (got >= u.needPoints * 0.65 && t.board.confidence > mood(s, team).lastAt + 4) { clearTrust(s, team, true); if (isBoss(s, team)) mail(s, 'ultimatumMiss', {}, { kind: 'board', from, urgent: true }); return; }
  fire(s, team, u.reason);
}
/** Fin del contrato del jefe. Del equipo del jugador se encarga career.ts a través de `onFired`. */
let onFired: ((s: GameState, team: TeamId, reason: string) => void) | null = null;
export const setOnFired = (f: typeof onFired): void => { onFired = f; };
export function fire(s: GameState, team: TeamId, reason: string): void {
  const t = T(s, team), b = biz(s), sev = isBoss(s, team) ? s.manager.salaryM * 0.8 : 1.5; clearTrust(s, team); addLedger(s, team, 'salStaff', -sev, { inCap: false, noteKey: 'led.severance' });
  bizNews(s, 'bossSacked', team, { jefe: bossName(s, team) }, -0.3); if (isBoss(s, team)) { onFired?.(s, team, reason); return; }
  replaceBoss(s, team); newBoss(s, team);
}
/** Arranca un ciclo nuevo: la mochila del anterior no cuenta. */
export function newBoss(s: GameState, team: TeamId): void { const t = T(s, team); clearTrust(s, team); biz(s).bossSince[team] = s.date; t.board.confidence = 60; t.board.history = []; }

// ───────────── Balance del año ─────────────
export function boardSeasonEnd(s: GameState): void {
  const b = biz(s);
  for (const t of allTeams(s)) {
    const pos = teamStanding(s, t.id)?.pos ?? s.teamOrder.length, before = t.board.confidence, o = b.owners[t.id]!; let met = pos <= t.board.targetPos;
    if (t.board.targetKey === 'goal.newTeam') { const rv = String(s.flags[`biz.rival.${t.id}`] ?? ''); let n = 0, f = 0; for (const r of s.season.rounds) for (const c of r.results.RACE?.classification ?? []) if (c.teamId === t.id) { n++; if (c.status === 'finished') f++; } met = (n ? f / n >= 0.7 : true) && pos < (teamStanding(s, rv)?.pos ?? 99); }
    const gap = t.board.targetPos - pos; delta(s, t.id, met ? 6 + clamp(gap, 0, 4) * 2.5 : clamp(-6 + gap * 3, -18, -6), met ? 'board.standingsAbove' : 'board.standingsBelow'); o.missedYears = met ? 0 : o.missedYears + 1;
    t.board.longTerm = t.board.longTerm.filter(g => {
      const hit = reached(s, t.id, g); if (hit) { delta(s, t.id, 10, 'board.longTermMet'); return false; } if (g.by <= s.year) { delta(s, t.id, -9, 'board.longTermMissed'); return false; } return true;
    });
    if (!isBoss(s, t.id)) continue; for (const c of s.commitments) if (c.status === 'open' && ['biz:constructorsPos', 'biz:finishRate', 'biz:beatTeam'].includes(c.metric)) c.due = s.date;
    mail(s, 'seasonReview', { pos, objetivo: goalText(s, t.id), veredicto: met ? (gap >= 2 ? 'muy por encima de lo pedido' : 'cumplida') : 'no alcanzó', confianza: Math.round(t.board.confidence), antes: Math.round(before) }, { kind: 'board', from: KINDS[o.kind].from, urgent: true, link: { screen: 'board' } });
  }
}
function reached(s: GameState, team: TeamId, g: LongTerm): boolean {
  const r = teamStanding(s, team); if (!r) return false;
  if (g.key === 'lt.title') return r.pos === 1 || s.season.drivers[0]?.id === T(s, team).drivers.find(d => d === s.season.drivers[0]?.id); if (g.key === 'lt.win') return r.wins > 0; if (g.key === 'lt.podium') return r.podiums > 0;
  if (g.key === 'lt.pos') return s.year >= g.by && r.pos <= g.target; return s.year >= g.by && ownIncomeM(s, team) >= annualCostsM(s, team) * 0.98;
}

// ───────────── Aportes extra ─────────────
export function askOwner(s: GameState, team: TeamId, amountM: number): ActionResult {
  const o = biz(s).owners[team], t = T(s, team); if (!o) return fail('No hay a quién pedirle.'); if (!Number.isFinite(amountM) || amountM < 1) return fail('Pedí al menos 1 M.');
  if (biz(s).crisis[team]?.stage === 'admin') return fail('El equipo está en administración: decide el administrador.'); if (o.askedYear !== s.year) { o.askedYear = s.year; o.askedM = 0; }
  const max = o.commitM * 0.55 * (o.wealth / 80); if (o.askedM > 0 && s.flags[`biz.askedOn.${team}`] && diffDays(String(s.flags[`biz.askedOn.${team}`]), s.date) < 60) return fail('Ya pediste hace poco. Esperá al menos dos meses.');
  s.flags[`biz.askedOn.${team}`] = s.date; const stretch = (o.askedM + amountM) / Math.max(1, max), p = clamp(1.15 - stretch * 0.75 + (t.board.confidence - 50) / 110 - (o.frugality - 50) / 160, 0.03, 0.95);
  if (stretch > 1.6 || !chance(s, p)) { boardEvent(s, team, -3, 'board.moneyAsked'); return fail(stretch > 1.6 ? 'Es más de lo que están dispuestos a poner este año.' : 'Dijeron que no. Creen que el equipo tiene que arreglarse con lo que tiene.'); }
  o.askedM += amountM; addLedger(s, team, 'owner', amountM, { inCap: false, noteKey: 'led.ownerExtra' }); boardEvent(s, team, -clamp(1 + stretch * 6, 1, 9), 'board.moneyAsked');
  if (isBoss(s, team)) logDecision(s, { kind: 'other', summaryKey: 'dec.ownerMoney', vars: { monto: dinero(amountM) }, expected: { metric: 'biz:confidence', value: round(t.board.confidence), lo: 40, hi: 90 }, reviewOn: addDays(s.date, 120) });
  return ok();
}

// ───────────── Vista ─────────────
export function boardView(s: GameState): { confidence: number; mood: string; target: string; sackRisk: number; reasons: Explanation[] } {
  const id = s.playerTeam, t = T(s, id), b = biz(s), c = t.board.confidence, from = addDays(s.date, -120), m = new Map<string, number>(); for (const h of t.board.history) if (h.date >= from) m.set(h.reasonKey, (m.get(h.reasonKey) ?? 0) + h.delta);
  const lim = mood(s, id), u = b.ultimatums[id], w = b.warnings[id], text = u ? `Te pusieron un plazo: ${u.needPoints} puntos hasta el ${Number(u.by.slice(8))}/${Number(u.by.slice(5, 7))}.` : w ? 'Preocupados. Ya te lo dijeron y esperan una reacción.' : c >= 75 ? 'Muy conformes con tu trabajo.' : c >= 58 ? 'Conformes.' : c >= lim.warnAt ? 'Atentos, sin alarma.' : 'Impacientes.';
  // sin aviso y plazo previos no hay despido posible: el riesgo inmediato es cero
  const got = (teamStanding(s, id)?.points ?? 0) - (u?.from ?? 0), risk = u ? clamp(1 - got / Math.max(1, u.needPoints), 0.05, 0.95) : w ? clamp((lim.lastAt + 12 - c) / 60, 0.03, 0.35) : 0;
  return { confidence: round(c), mood: text, target: goalText(s, id), sackRisk: round(risk, 2), reasons: [...m.entries()].filter(x => Math.abs(x[1]) >= 0.4).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 6).map(([key, weight]) => ({ key, weight: round(weight, 1), link: { screen: key.includes('cap') || key.includes('loss') ? 'finance' : key.includes('sponsor') ? 'sponsors' : 'season' } })) };
}
export function initBoard(s: GameState, team: TeamId, expectation: number): void {
  const t = T(s, team); t.board.confidence = clamp(normal(s, 62, 5), 50, 75); t.board.history = []; setGoals(s, team, { fresh: true });
  if (t.board.targetKey !== 'goal.newTeam') t.board.targetPos = clamp(Math.round((t.board.targetPos + expectation) / 2), 1, s.teamOrder.length);
  biz(s).bossSince[team] = t.isPlayer ? s.date : addDays(s.date, -rndInt(s, 200, 900)); if (isBoss(s, team)) goalCommitments(s);
}
export const meanConfidence = (s: GameState): number => avg(allTeams(s).map(t => t.board.confidence));
export const totalOwnerM = (s: GameState): number => sum(allTeams(s).map(t => t.finance.ownerBudgetM));
