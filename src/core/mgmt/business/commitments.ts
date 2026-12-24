/** Libro de compromisos con dueños y patrocinadores (I9) y seguimiento de decisiones propias (I1). */
import type { ActionResult, Commitment, GameState, Id, ISODate, TeamId } from '../../types';
import { addDays, diffDays } from '../../util/dates';
import { clamp, round } from '../../util/math';
import { boardEvent, fail, newId, ok, teamStanding } from '../common';
import { biz } from './state';
import { sponsorSat } from './sponsors';
import { annualCostsM } from './flows';

export type BizMetric = 'biz:constructorsPos' | 'biz:finishRate' | 'biz:beatTeam' | 'biz:pointsSince' | 'biz:spendCut' | 'biz:seat' | 'biz:staffOut' | 'biz:sponsorEvent' | 'biz:cash';
/** Métricas en las que cumplir es quedar en el objetivo o por debajo. */
const LOWER = new Set<string>(['biz:constructorsPos']);
export interface NewCommitment { kind: 'board' | 'sponsor'; id: string; textKey: string; vars?: Commitment['vars']; metric: BizMetric; target: number; due: ISODate }
export function commit(s: GameState, c: NewCommitment): Commitment {
  const x: Commitment = { id: newId(s, 'c'), to: { kind: c.kind, id: c.id }, madeOn: s.date, textKey: c.textKey, vars: c.vars ?? {}, metric: c.metric, target: c.target, progress: 0, due: c.due, status: 'open' };
  s.commitments.push(x); if (s.commitments.length > 120) { const i = s.commitments.findIndex(y => y.status !== 'open'); if (i >= 0) s.commitments.splice(i, 1); }
  measure(s, x); return x;
}
export const mine = (c: Commitment): boolean => c.metric.startsWith('biz:');
export const openWith = (s: GameState, metric: string): Commitment | undefined => s.commitments.find(c => c.status === 'open' && c.metric === metric);
export function voidAll(s: GameState): void { for (const c of s.commitments) if (mine(c) && c.status === 'open') c.status = 'void'; }

/** Lee el avance real. Todo lo que se mide es visible en otra pantalla: ninguna condición oculta. */
export function measure(s: GameState, c: Commitment): void {
  const team = s.playerTeam, row = teamStanding(s, team), done = s.season.rounds.filter(r => r.status === 'done');
  switch (c.metric as BizMetric) {
    case 'biz:constructorsPos': c.progress = row?.pos ?? s.teamOrder.length; break;
    case 'biz:pointsSince': c.progress = (row?.points ?? 0) - Number(c.vars.desde ?? 0); break;
    case 'biz:beatTeam': c.progress = (row?.pos ?? 99) < (teamStanding(s, String(c.vars.rivalId))?.pos ?? 99) ? 1 : 0; break;
    case 'biz:finishRate': { let n = 0, f = 0; for (const r of done) for (const x of r.results.RACE?.classification ?? []) if (x.teamId === team) { n++; if (x.status === 'finished') f++; } c.progress = n ? round(100 * f / n) : 0; break; }
    case 'biz:seat': { const d = s.drivers[String(c.vars.driverId)], y = Number(c.vars.anio); c.progress = d && ((d.nextContract?.team === team && d.nextContract.from <= y) || (d.contract?.team === team && d.contract.until >= y)) ? 1 : 0; break; }
    case 'biz:cash': c.progress = round(s.teams[team]!.finance.cashM, 1); break;
    case 'biz:staffOut': c.progress = s.staff[String(c.vars.staffId)]?.team === team ? 0 : 1; break;
    case 'biz:spendCut': c.progress = round(Math.max(0, Number(c.vars.base ?? 0) - annualCostsM(s, team)), 1); break;
    default: break; // sponsorEvent lo suma la agenda
  }
}
export const met = (c: Commitment): boolean => (LOWER.has(c.metric) ? c.progress <= c.target : c.progress >= c.target);
/** Lunes: actualiza, avisa tres semanas antes y cierra los vencidos. Devuelve los que se resolvieron. */
export function reviewCommitments(s: GameState, warn: (c: Commitment) => void): Commitment[] {
  const out: Commitment[] = [];
  for (const c of s.commitments) {
    if (!mine(c) || c.status !== 'open') continue; measure(s, c);
    if (s.date >= c.due) { c.status = met(c) ? 'kept' : 'broken'; out.push(c); continue; }
    if (!c.warned && diffDays(s.date, c.due) <= 21 && !met(c)) { c.warned = true; warn(c); }
  }
  return out;
}
/** Renegociar: una sola vez, y con causa ajena (piloto lesionado, sanción a un tercero, equipo en administración) no cuesta confianza. */
export function renegotiateCommitment(s: GameState, id: Id): ActionResult {
  const c = s.commitments.find(x => x.id === id); if (!c || !mine(c)) return fail('Ese compromiso no se puede renegociar desde acá.'); if (c.status !== 'open') return fail('Ese compromiso ya está cerrado.');
  if (c.vars.renegociado) return fail('Ya lo renegociaste una vez. No hay otra.');
  if (c.metric === 'biz:pointsSince') return fail('Un ultimátum no se renegocia.');
  const t = s.teams[s.playerTeam]!, excuse = t.drivers.some(d => !!d && !!s.drivers[d]?.injury) || !!biz(s).crisis[t.id]; c.vars.renegociado = 1;
  if (c.metric === 'biz:constructorsPos') { c.target = Math.min(s.teamOrder.length, c.target + 1); t.board.targetPos = c.target; } else if (c.metric === 'biz:finishRate') c.target = Math.max(40, c.target - 10); else c.due = addDays(c.due, 60);
  if (!excuse) { if (c.to.kind === 'board') boardEvent(s, t.id, -4, 'board.meeting'); else sponsorSat(s, t.id, -5, c.to.id, 'spo.objectiveMissed'); }
  return ok(undefined, excuse ? 'commit.renegotiated.excused' : 'commit.renegotiated.cost');
}
/** Decisiones con métrica propia: se carga lo que pasó el día anterior a la revisión. */
export function resolveDecisions(s: GameState): void {
  const tomorrow = addDays(s.date, 1);
  for (const d of s.decisions) {
    if (d.actual !== undefined || d.reviewOn > tomorrow || !d.expected.metric.startsWith('biz:')) continue; const [, k, ref] = d.expected.metric.split(':'), t = s.teams[s.playerTeam]!;
    if (k === 'sponsorSat') { const x = t.finance.deals.find(y => y.id === ref); d.actual = x ? round(x.satisfaction) : 0; d.causeKey = x ? biz(s).deals[x.id]?.satLog[0]?.key ?? 'spo.resultGood' : 'board.sponsorLost'; }
    else if (k === 'cash') { d.actual = round(t.finance.cashM, 1); d.causeKey = t.finance.cashM >= d.expected.value ? 'board.profit' : 'board.loss'; }
    else if (k === 'confidence') { d.actual = round(t.board.confidence); d.causeKey = t.board.history[0]?.reasonKey ?? 'board.patience'; }
    else if (k === 'pos') { d.actual = biz(s).lastPos[ref ?? t.id] ?? 0; d.causeKey = 'board.standingsAbove'; }
  }
}
