/** Negocio: caja, tope de gastos, premios, patrocinadores, dueños, carrera del jefe y crisis. Reglas iguales para todos los equipos. */
import type { ActionResult, BusinessApi, Commitment, GameState, RawTeam, TeamId } from '../../types';
import type { InitContext, Subsystem } from '../hooks';
import { SPONSORS } from '../../data';
import { addDays, dayOf, diffDays, monthOf } from '../../util/dates';
import { clamp, round } from '../../util/math';
import { allTeams, fail, staffOf } from '../common';
import { biz, emptyBiz } from './state';
import { initialOwner, KINDS, spendProfile } from './owners';
import { closeMonth, closeYear, openYear } from './books';
import { bookPrizes, initHeritage, payInstalments, recordHeritage } from './prizes';
import { bills, clearArrears, entryFees, ownerInstalment, payroll, raceBonuses, roundCosts, seasonBonuses, shopAndLoans, sponsorQuarter } from './money';
import { brandName, counter, dropDeal, initialDeals, rejectOffer, renewals, settleObjectives, sign, sponsorSat, sponsorsAfterRound, sponsorsMonth, sponsorsNewYear, weeklyOffers } from './sponsors';
import { askOwner, boardAfterRound, boardMonth, boardSeasonEnd, boardView, goalsMail, initBoard, newBoss, reviewGoals, setGoals } from './board';
import { careerSeasonEnd, contractEnd, contractTalk, dueJob, jobMarket, settleIn } from './career';
import { capProjection, capRumors, capVerdicts, capWarning, fileReports, openCapYear, payFine } from './cap';
import { adjustPlan, budgetMail, dividends, ownerShock, planYear, profitTax, setBudget, spareMail, underfunding } from './plan';
import { fansAfterRound, fansMonth, reputationYear } from './fans';
import { forecastFor, prizeEstimate } from './forecast';
import { crisisWeek } from './crisis';
import { investorSeason, saleSeason, salesWeek } from './sale';
import { demandSettled, demandsMonth } from './demands';
import { resolveDecisions, reviewCommitments } from './commitments';
import { sponsorAsks } from './actions';
import { takeLoan } from './loans';
import { replaceBoss } from './neighbors';
import { bizNews, bossName, mail, type MailOpts } from './texts';
import { chance } from '../../util/rng';

// ───────────── Partida nueva ─────────────
/** Piezas que un equipo le compra a otro en 2026 (cajas y suspensiones). Montos estimados. */
/**
 * Compras de caja y suspensión trasera. El reglamento las computa a lo que costaría hacerlas en casa (componentes transferibles): son un reemplazo, no un
 * recargo. Montos EST; lo que cubre el contrato no se vuelve a pagar en fábrica (tech/factory.ts).
 */
const PARTS: { seller: TeamId; buyer: TeamId; annualM: number; until: number }[] = [
  { seller: 'mercedes', buyer: 'williams', annualM: 7, until: 2030 }, { seller: 'mercedes', buyer: 'alpine', annualM: 6, until: 2028 }, { seller: 'ferrari', buyer: 'haas', annualM: 8, until: 2028 }, { seller: 'ferrari', buyer: 'cadillac', annualM: 6, until: 2028 }, { seller: 'redbull', buyer: 'racingbulls', annualM: 8, until: 2030 },
];
function init(s: GameState, ctx: InitContext): void {
  const b = s.biz = emptyBiz(); initHeritage(s); for (const x of SPONSORS) s.flags[`biz.sponsorName.${x.id}`] = x.name;
  const raw = (id: TeamId): RawTeam => ctx.raw[id]!;
  for (const t of allTeams(s)) {
    const custom = t.id === ctx.customTeam, o = b.owners[t.id] = initialOwner(s, raw(t.id), custom, custom ? ctx.opts.newTeam?.budget : undefined); s.flags[`biz.owner.${t.id}`] = o.name;
    b.lastPos[t.id] = clamp(raw(t.id).results2025.position, 1, s.teamOrder.length); t.aiProfile.spend = spendProfile(o); t.aiProfile.patience = round(o.patience / 100, 2);
  }
  b.parts = PARTS.filter(p => s.teams[p.seller] && s.teams[p.buyer]).map(p => ({ ...p })); 
  bookPrizes(s, s.year, [...s.teamOrder].filter(id => raw(id).results2025.points > 0).sort((x, y) => b.lastPos[x]! - b.lastPos[y]!));
  for (const t of allTeams(s)) { const custom = t.id === ctx.customTeam; initialDeals(s, t.id, custom ? 0.35 : 0.72 + 0.24 * raw(t.id).sponsorsAppeal / 100); }
  openCapYear(s);
  for (const t of allTeams(s)) { planYear(s, t.id); b.openCash[t.id] = t.finance.cashM; }
  for (const t of allTeams(s)) initBoard(s, t.id, raw(t.id).boardExpectation);
  goalsMail(s, 'welcome'); budgetMail(s);
}

// ───────────── Calendario ─────────────
function onDay(s: GameState): void {
  const d = dayOf(s.date), m = monthOf(s.date);
  if (d === 3) ownerInstalment(s); if (d === 5) shopAndLoans(s); if (d === 10) bills(s); if (d === 15 && [1, 4, 7, 10].includes(m)) sponsorQuarter(s); if (d === 20) payInstalments(s, m); if (d === 25) payroll(s);
  for (const id of Object.keys(biz(s).crisis)) clearArrears(s, id);
  if (m === 3 && d === 31) fileReports(s); if (m === 8 && d === 25) capRumors(s); if (m === 10 && d === 5) capVerdicts(s); if (m === 9 && d === 1) renewals(s); if (m === 9 && d === 15) contractTalk(s);
  if (m === 12) { if (d === 15) entryFees(s); if (d === 20) contractEnd(s); if (d === 31) { profitTax(s); dividends(s); closeYear(s); } } if (m === 6 && d === 30) dividends(s, true);
  const tests = s.season.testing.days, end = tests[tests.length - 1]?.date; if (end && s.date === addDays(end, 1)) reviewGoals(s);
  dueJob(s); resolveDecisions(s);
}
const themeOf = (c: Commitment): string => String(c.vars.piloto ? `la butaca de ${c.vars.piloto}` : c.vars.staff ? `el reemplazo de ${c.vars.staff}` : c.vars.monto ? `el recorte de ${c.vars.monto}` : 'lo que habíamos hablado');
const COM_TEXT: Record<string, (c: Commitment) => string> = {
  'biz:seat': c => `Prometiste una butaca para ${c.vars.piloto} en ${c.vars.anio}.`, 'biz:staffOut': c => `Prometiste reemplazar a ${c.vars.staff}.`, 'biz:spendCut': c => `Prometiste bajar el gasto anual ${c.vars.monto}. Hasta ahora bajó ${String(round(c.progress, 1)).replace('.', ',')} M.`,
  'biz:sponsorEvent': c => `Prometiste un acto para ${c.vars.patrocinador}. Falta reservarlo en tu agenda.`, 'biz:constructorsPos': c => `La meta del directorio es terminar ${c.vars.pos}.º o mejor. Hoy vas ${c.progress}.º.`, 'biz:finishRate': c => `La meta es llegar en 7 de cada 10 largadas. Vas en ${c.progress} %.`, 'biz:beatTeam': c => `La meta es terminar adelante de ${c.vars.rival}.`, 'biz:pointsSince': c => `El plazo pide ${c.target} puntos. Sumaste ${c.progress}.`,
};
function onWeek(s: GameState): void {
  weeklyOffers(s); crisisWeek(s); salesWeek(s); jobMarket(s); sponsorAsks(s); if (s.manager.unemployed) return;
  for (const c of reviewCommitments(s, x => { mail(s, 'commitWarn', { texto: COM_TEXT[x.metric]?.(x) ?? '', dias: Math.max(1, diffDays(s.date, x.due)) }, { kind: x.to.kind === 'sponsor' ? 'sponsor' : 'board', link: { screen: 'commitments', id: x.id } }); })) {
    const kept = c.status === 'kept'; if (c.metric === 'biz:sponsorEvent') sponsorSat(s, s.playerTeam, kept ? 4 : -9, c.to.id, kept ? 'spo.eventDone' : 'spo.eventSkipped'); else if (['biz:seat', 'biz:staffOut', 'biz:spendCut'].includes(c.metric)) demandSettled(s, c.to.id, kept, themeOf(c));
  }
}
function onMonth(s: GameState): void { closeMonth(s); boardMonth(s); sponsorsMonth(s); fansMonth(s); for (const t of allTeams(s)) adjustPlan(s, t.id); spareMail(s); underfunding(s); ownerShock(s); capWarning(s); demandsMonth(s); }
function onSeasonEnd(s: GameState): void {
  seasonBonuses(s); settleObjectives(s); boardSeasonEnd(s); careerSeasonEnd(s); reputationYear(s); const order = s.season.teams.map(r => r.id); recordHeritage(s, s.year, order); order.forEach((id, i) => { biz(s).lastPos[id] = i + 1; }); bossMoves(s); investorSeason(s); saleSeason(s);
}
/** Jefes que se van por voluntad propia: ciclos largos, retiros, cansancio. */
function bossMoves(s: GameState): void {
  for (const t of allTeams(s)) { if (t.isPlayer && !s.manager.unemployed) continue; const yrs = diffDays(biz(s).bossSince[t.id] ?? s.date, s.date) / 365; if (!chance(s, clamp(0.02 + 0.012 * yrs + (60 - t.board.confidence) / 500, 0.01, 0.16))) continue; bizNews(s, 'bossLeft', t.id, { jefe: bossName(s, t.id) }, 0); replaceBoss(s, t.id); newBoss(s, t.id); }
}
function onSeasonStart(s: GameState): void {
  openYear(s); const a = s.archive.find(x => x.year === s.year - 1); bookPrizes(s, s.year, a ? a.teams.map(r => r.id) : [...s.teamOrder].sort((x, y) => (biz(s).lastPos[x] ?? 99) - (biz(s).lastPos[y] ?? 99)));
  biz(s).parts = biz(s).parts.filter(p => p.until >= s.year || KINDS[biz(s).owners[p.seller]!.kind].extract > 0).map(p => (p.until < s.year ? { ...p, until: s.year + 2, annualM: round(p.annualM * 1.08, 1) } : p)); sponsorsNewYear(s); openCapYear(s);
  for (const t of allTeams(s)) planYear(s, t.id); for (const t of allTeams(s)) setGoals(s, t.id); if (!s.manager.unemployed && !biz(s).pendingJob) { goalsMail(s); budgetMail(s); }
}
export const subsystem: Subsystem = {
  init, onDay, onWeek, onMonth, onSeasonEnd, onSeasonStart,
  onRoundDone(s) { roundCosts(s); raceBonuses(s); sponsorsAfterRound(s); boardAfterRound(s); fansAfterRound(s); },
  onEvent(s, e) {
    const d = e.data ?? {}; if (e.type === 'business:mail' && !s.manager.unemployed) mail(s, String(d.key), (d.vars ?? {}) as Record<string, string | number>, (d.o ?? { kind: 'info' }) as MailOpts); else if (e.type === 'business:capFine') payFine(s, String(d.team), Number(d.m) || 0);
  },
  onPlayerTeamChange(s, from, to) {
    // el cargo que dejás y el que tomás no pueden quedar duplicados
    if (from && from !== to) { if (!staffOf(s, from, 'teamPrincipal')) replaceBoss(s, from); newBoss(s, from); setGoals(s, from); } const tp = staffOf(s, to, 'teamPrincipal'); if (tp) { s.teams[to]!.staff = s.teams[to]!.staff.filter(x => x !== tp.id); delete tp.team; delete tp.contract; } settleIn(s, to);
  },
};

// ───────────── API de pantalla ─────────────
const guard = (s: GameState): ActionResult | null => (s.manager.unemployed ? fail('No tenés equipo a cargo.') : null);
export const businessApi: BusinessApi = {
  forecast: s => forecastFor(s, s.playerTeam), capProjection: s => capProjection(s, s.playerTeam), prizeEstimate, sponsorOffers: s => s.teams[s.playerTeam]!.finance.offers,
  counterSponsor: (s, id, ask) => { const g = guard(s); return g && !g.ok ? g : counter(s, s.playerTeam, id, ask); }, signSponsor: (s, id) => guard(s) ?? sign(s, s.playerTeam, id), rejectSponsor: (s, id) => guard(s) ?? rejectOffer(s, s.playerTeam, id), dropSponsor: (s, id) => guard(s) ?? dropDeal(s, s.playerTeam, id),
  takeLoan: (s, m, y) => guard(s) ?? takeLoan(s, s.playerTeam, m, y), askOwner: (s, m) => guard(s) ?? askOwner(s, s.playerTeam, m), setBudget: (s, p) => guard(s) ?? setBudget(s, s.playerTeam, p), boardView,
};

// ───────────── Para los otros subsistemas ─────────────
export { takeJob, leaveJob } from './career';
export { handleBusinessAction, onAgenda } from './actions';
export { sponsorSat, brandName } from './sponsors';
export const ownerName = (s: GameState, team: TeamId): string => biz(s).owners[team]?.name ?? '';
export { addReputation, addFanbase } from './fans';
export { projectedCapM, headcount } from './flows';
export { techBudget, canSpend, salaryBudget } from './plan';
export { renegotiateCommitment } from './commitments';
export { relativeResult, expectedPos } from './board';
export { planOptions } from './crisis';
export { dropCostM } from './sponsors';
export { loanCapacityM, loanRate, repayLoan } from './loans';
export type { BizState, OwnerState } from './state';
