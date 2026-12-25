/** Carrera del jefe de equipo: contrato, ofertas, salida, desempleo y regreso. */
import type { GameState, TeamId } from '../../types';
import { addDays, diffDays, monthOf } from '../../util/dates';
import { clamp, round } from '../../util/math';
import { chance, rndInt, rndRange, weighted } from '../../util/rng';
import { dinero } from '../../util/format';
import { addMoment, aiTeams, boardEvent, logDecision, numFlag, requestStop, schedule, teamStanding, unflag } from '../common';
import { infl } from './config';
import { biz } from './state';
import { KINDS } from './owners';
import { T, annualCostsM } from './flows';
import { expectedPos, goalsMail, newBoss, setGoals, setOnFired } from './board';
import { voidAll } from './commitments';
import { replaceBoss } from './neighbors';
import { REASON, bizNews, mail } from './texts';

/** Sueldo anual de un jefe de equipo. Referencias 2025: 5-10 M en los grandes, 1-2,5 M en los chicos. */
export const bossSalaryM = (s: GameState, team: TeamId, rep = s.manager.reputation): number => round((0.5 + 8 * (T(s, team).reputation / 100) ** 3.2 * (0.45 + 0.75 * rep / 100)) * infl(s.year), 1);
/** Reputación personal que pide cada equipo. */
export const jobNeed = (s: GameState, team: TeamId): number => 0.95 * T(s, team).reputation - 27;
/** Diferencia entre la reputación del jefe y lo que pide el equipo. */
export const jobFit = (s: GameState, team: TeamId): number => s.manager.reputation - jobNeed(s, team);
const terms = (s: GameState, team: TeamId, from: 'now' | 'nextYear', bonus = 1): { salaryM: number; until: number; targetPos: number; from: 'now' | 'nextYear' } => {
  const start = from === 'now' ? s.year : s.year + 1; return { salaryM: round(bossSalaryM(s, team) * bonus * rndRange(s, 0.92, 1.12), 1), until: start + rndInt(s, 1, 2) + (monthOf(s.date) > 8 && from === 'now' ? 1 : 0), targetPos: clamp(Math.round(expectedPos(s, team)), 1, s.teamOrder.length), from };
};
const cashWords = (s: GameState, team: TeamId): string => { const m = T(s, team).finance.cashM, c = annualCostsM(s, team); return biz(s).crisis[team] ? 'La caja está en rojo y hay pagos atrasados. No te lo vamos a esconder.' : m > c * 0.2 ? 'La caja está sana y hay margen para invertir.' : m > c * 0.06 ? 'La caja alcanza para el año, sin lujos.' : 'La caja está justa.'; };
function project(s: GameState, team: TeamId): string {
  const t = T(s, team), young = t.drivers.map(d => (d ? s.drivers[d] : undefined)).filter(d => d && d.potential >= 86).length, up = Object.values(t.facilities).filter(f => f.upgrading).length;
  return young ? 'Hay un piloto joven con mucho futuro.' : up ? `Hay ${up} ${up === 1 ? 'obra en marcha' : 'obras en marcha'} en la fábrica.` : KINDS[biz(s).owners[team]!.kind].patience >= 60 ? 'Los dueños prometen tiempo para trabajar.' : 'Los dueños quieren resultados pronto.';
}

// ───────────── Ofertas ─────────────
function offerJob(s: GameState, team: TeamId, from: 'now' | 'nextYear', days = 21): void {
  const m = s.manager; if (m.jobOffers.some(o => o.team === team)) return; const x = terms(s, team, from), expires = addDays(s.date, days), k = KINDS[biz(s).owners[team]!.kind];
  biz(s).jobTerms[team] = x; m.jobOffers.push({ team, salaryM: x.salaryM, until: x.until, expires });
  const idle = from === 'now'; mail(s, idle ? 'jobOfferIdle' : 'jobOffer', { equipo: T(s, team).name, sueldo: dinero(x.salaryM), hasta: x.until, pos: x.targetPos, caja: cashWords(s, team), proyecto: project(s, team) }, {
    kind: 'offer', from: `${k.from} de ${T(s, team).name}`, urgent: true, expires, defaultChoice: 'no', link: { screen: 'career' },
    choices: idle ? [{ id: 'yes', label: 'Aceptar el puesto', hint: 'Empezás esta semana', action: `biz:job:accept:${team}` }, { id: 'no', label: 'Rechazar', hint: 'Van a llegar otras propuestas', action: `biz:job:reject:${team}` }]
      : [{ id: 'yes', label: 'Aceptar para el año que viene', hint: 'Tu equipo actual se entera hoy', action: `biz:job:accept:${team}` }, { id: 'use', label: 'Usarla para pedir un aumento', hint: 'Funciona si el directorio está conforme', action: `biz:job:leverage:${team}` }, { id: 'no', label: 'Rechazar', action: `biz:job:reject:${team}` }],
  });
}
/** Lunes: ofertas nuevas y vencidas. Sin equipo, la primera llega entre dos y seis semanas después de la salida. */
export function jobMarket(s: GameState): void {
  const m = s.manager, b = biz(s); m.jobOffers = m.jobOffers.filter(o => o.expires >= s.date); const old = String(s.flags['biz.firedBy'] ?? ''), oldOn = String(s.flags['business:fired'] ?? '');
  const barred = (id: TeamId): boolean => id === old && !!oldOn && diffDays(oldOn, s.date) < 730, open = aiTeams(s).filter(t => !barred(t.id) && !m.jobOffers.some(o => o.team === t.id) && b.crisis[t.id]?.stage !== 'admin' && !(s.flags[`biz.jobNo.${t.id}`] && diffDays(String(s.flags[`biz.jobNo.${t.id}`]), s.date) < 200));
  if (m.unemployed) {
    if (m.jobOffers.length >= 2 || !open.length) return; const since = oldOn ? diffDays(oldOn, s.date) : 99, first = numFlag(s, 'biz.jobFirst') || 28; if (since < first && !m.jobOffers.length && !s.flags['biz.jobSeen']) return;
    if (s.flags['biz.jobSeen'] && m.jobOffers.length && !chance(s, 0.25)) return;
    // el que más cerca está de su perfil y el que más necesita un cambio
    const pickTeam = (from: typeof open): TeamId => weighted(s, from, t => { const f = jobFit(s, t.id); return Math.exp(-((f - 4) ** 2) / 220) * (1.4 - t.board.confidence / 100) + 0.002; }).id;
    const a = pickTeam(open); offerJob(s, a, 'now'); s.flags['biz.jobSeen'] = true; const rest = open.filter(t => t.id !== a); if (rest.length && chance(s, 0.6)) offerJob(s, pickTeam(rest), 'now'); return;
  }
  if (b.pendingJob || m.jobOffers.length || monthOf(s.date) < 8 || monthOf(s.date) > 11) return; const conf = T(s, s.playerTeam).board.confidence, rel = T(s, s.playerTeam).board.targetPos - (teamStanding(s, s.playerTeam)?.pos ?? 99);
  const better = open.filter(t => jobFit(s, t.id) > 0 && t.reputation > T(s, s.playerTeam).reputation - 6 && (t.board.confidence < 50 || t.board.targetPos < (teamStanding(s, t.id)?.pos ?? 0)));
  if (better.length && chance(s, clamp(0.012 + rel * 0.012 + (conf - 60) / 1200, 0.004, 0.06))) offerJob(s, weighted(s, better, t => 1 + jobFit(s, t.id) / 20).id, 'nextYear');
}
export function answerJob(s: GameState, act: string, team: TeamId): string {
  const m = s.manager, b = biz(s), o = m.jobOffers.find(x => x.team === team); if (!o || !s.teams[team]) return 'job.gone';
  if (act === 'reject') { m.jobOffers = m.jobOffers.filter(x => x !== o); s.flags[`biz.jobNo.${team}`] = s.date; return 'job.rejected'; }
  if (act === 'leverage') {
    m.jobOffers = m.jobOffers.filter(x => x !== o); const me = T(s, s.playerTeam), k = KINDS[b.owners[me.id]!.kind].from;
    if (chance(s, clamp((me.board.confidence - 38) / 45, 0.05, 0.92))) { m.salaryM = round(Math.max(m.salaryM * 1.15, Math.min(o.salaryM, m.salaryM * 1.6)), 1); m.contractUntil = Math.max(m.contractUntil, s.year + 2); mail(s, 'jobRaise', { sueldo: dinero(m.salaryM), hasta: m.contractUntil }, { kind: 'board', from: k }); return 'job.raise'; }
    boardEvent(s, me.id, -7, 'board.meeting'); mail(s, 'jobRaiseNo', {}, { kind: 'board', from: k }); return 'job.raiseNo';
  }
  if (b.jobTerms[team]?.from === 'nextYear' && !m.unemployed) {
    b.pendingJob = { team, on: `${s.year + 1}-01-02` }; m.jobOffers = m.jobOffers.filter(x => x === o).map(x => ({ ...x, expires: `${s.year + 1}-01-20` })); boardEvent(s, s.playerTeam, -10, 'board.meeting');
    mail(s, 'jobPending', { equipo: T(s, team).name, anio: s.year }, { kind: 'info' }); logJob(s, team); return 'job.pending';
  }
  logJob(s, team); schedule(s, 1, 'core:acceptJob', { team }); return 'job.accepted';
}
const logJob = (s: GameState, team: TeamId): void => { const p = biz(s).jobTerms[team]?.targetPos ?? 8; logDecision(s, { kind: 'signing', summaryKey: 'dec.jobAccepted', vars: { equipo: T(s, team).name }, expected: { metric: `biz:pos:${team}`, value: p, lo: Math.max(1, p - 1), hi: Math.min(s.teamOrder.length, p + 1) }, reviewOn: `${s.year + 1}-12-20` }); };
/** 2 de enero: se concreta el pase firmado el año anterior. */
export function dueJob(s: GameState): void { const p = biz(s).pendingJob; if (!p || s.date < p.on) return; delete biz(s).pendingJob; schedule(s, 1, 'core:acceptJob', { team: p.team }); }

/** Llega a un equipo. Lo llama el núcleo desde acceptJob; después corre onPlayerTeamChange. */
export function takeJob(s: GameState, team: TeamId): void {
  // las demás propuestas quedan contestadas: si no, siguen pidiendo respuesta en el escritorio del equipo nuevo
  for (const m of s.inbox) if (!m.chosen && m.choices?.some(c => c.action?.startsWith('biz:job:')) && !m.choices.some(c => c.action === `biz:job:accept:${team}`)) m.chosen = (m.choices.find(c => c.action?.startsWith('biz:job:reject:')) ?? m.choices[0]!).id;
  const m = s.manager, b = biz(s), o = m.jobOffers.find(x => x.team === team), x = b.jobTerms[team] ?? terms(s, team, 'now');
  m.salaryM = o?.salaryM ?? x.salaryM; m.contractUntil = o?.until ?? x.until; m.jobOffers = []; m.unemployed = false; delete b.pendingJob; b.jobTerms = {}; for (const k of ['biz.jobSeen', 'biz.jobFirst', 'board.ultimatum']) unflag(s, k); voidAll(s);
}
/** Ya con s.playerTeam nuevo: metas, período de gracia y bienvenida. */
export function settleIn(s: GameState, team: TeamId): void {
  const t = T(s, team), m = s.manager; newBoss(s, team); setGoals(s, team, { fresh: true });
  mail(s, 'jobStart', { equipo: t.name, sueldo: dinero(m.salaryM), hasta: m.contractUntil, pos: t.board.targetPos }, { kind: 'board', from: KINDS[biz(s).owners[team]!.kind].from, link: { screen: 'board' } }); goalsMail(s, 'welcome');
}
/** Deja el equipo: renuncia o fin de contrato. El equipo queda con otro jefe y el calendario sigue. */
export function leaveJob(s: GameState, reason: string): void {
  const m = s.manager, id = s.playerTeam, last = m.career[m.career.length - 1]; if (m.unemployed) return;
  if (last && last.team === id) last.reason = reason; else m.career.push({ year: s.year, team: id, pos: teamStanding(s, id)?.pos ?? 0, wins: teamStanding(s, id)?.wins ?? 0, podiums: teamStanding(s, id)?.podiums ?? 0, reason });
  T(s, id).isPlayer = false; m.unemployed = true; m.jobOffers = []; m.salaryM = 0; delete biz(s).pendingJob; voidAll(s); m.reputation = clamp(m.reputation - (reason === 'sacked' ? 6 : reason === 'resigned' ? 3 : 1), 5, 100);
  s.flags['business:fired'] = s.date; s.flags['biz.firedBy'] = id; s.flags['biz.jobFirst'] = rndInt(s, 14, 40); unflag(s, 'biz.jobSeen'); replaceBoss(s, id); newBoss(s, id); setGoals(s, id, { fresh: true });
}
setOnFired((s, team, reason) => {
  mail(s, 'fired', { equipo: T(s, team).name, motivo: REASON[reason] ?? 'los resultados' }, { kind: 'board', from: KINDS[biz(s).owners[team]!.kind].from, urgent: true, link: { screen: 'career' } });
  addMoment(s, 10, 'mom.fired', { equipo: T(s, team).name, motivo: REASON[reason] ?? '' }); leaveJob(s, 'sacked'); requestStop(s, 'fired');
});

// ───────────── Contrato ─────────────
/** 15 de septiembre del último año: propuesta o aviso de que no sigue, con tres meses de anticipación. */
export function contractTalk(s: GameState): void {
  const m = s.manager, id = s.playerTeam; if (m.unemployed || m.contractUntil > s.year || biz(s).pendingJob) return; const c = T(s, id).board.confidence, k = KINDS[biz(s).owners[id]!.kind].from;
  if (c < 42) { s.flags['biz.noRenew'] = s.year; mail(s, 'contractNo', { anio: s.year }, { kind: 'board', from: k, urgent: true, link: { screen: 'career' } }); return; }
  const pay = round(Math.max(m.salaryM * (1 + (c - 50) / 160), bossSalaryM(s, id) * 0.9), 1), until = s.year + (c > 65 ? 3 : 2); biz(s).jobTerms[id] = { salaryM: pay, until, targetPos: T(s, id).board.targetPos, from: 'nextYear' };
  mail(s, 'contractYes', { sueldo: dinero(pay), hasta: until }, { kind: 'board', from: k, urgent: true, expires: addDays(s.date, 45), defaultChoice: 'yes', link: { screen: 'career' }, choices: [
    { id: 'yes', label: 'Firmar', action: 'biz:contract:yes' }, { id: 'more', label: 'Pedir un 20 % más', hint: 'Si dicen que no, la oferta original sigue en pie', action: 'biz:contract:more' }, { id: 'no', label: 'No renovar', hint: `Quedás libre en diciembre de ${s.year}`, action: 'biz:contract:no' }] });
}
export function answerContract(s: GameState, act: string): string {
  const m = s.manager, id = s.playerTeam, x = biz(s).jobTerms[id]; if (!x) return 'job.gone'; delete biz(s).jobTerms[id]; if (act === 'no') { s.flags['biz.noRenew'] = s.year; return 'job.noRenew'; }
  const k = KINDS[biz(s).owners[id]!.kind].from; let pay = x.salaryM; if (act === 'more') { const yes = chance(s, clamp((T(s, id).board.confidence - 40) / 50, 0.05, 0.9)); if (yes) pay = round(pay * 1.2, 1); mail(s, yes ? 'contractMoreOk' : 'contractMoreNo', { sueldo: dinero(pay) }, { kind: 'board', from: k }); }
  m.salaryM = pay; m.contractUntil = x.until; return 'job.renewed';
}
/** 20 de diciembre: contrato vencido sin renovación. */
export function contractEnd(s: GameState): void {
  const m = s.manager; if (m.unemployed || m.contractUntil > s.year || biz(s).pendingJob) return; if (s.flags['biz.noRenew'] !== s.year) { m.contractUntil = s.year + 1; return; } // sin propuesta registrada: prórroga automática
  unflag(s, 'biz.noRenew'); addMoment(s, 8, 'mom.contractEnd', { equipo: T(s, s.playerTeam).name }); bizNews(s, 'bossSacked', s.playerTeam, { jefe: m.name }, 0); leaveJob(s, 'contractEnd'); requestStop(s, 'fired');
}
/** Reputación personal al cierre del año, contra lo esperado. */
export function careerSeasonEnd(s: GameState): void {
  const m = s.manager; if (m.unemployed) return; const t = T(s, s.playerTeam), r = teamStanding(s, t.id); if (!r) return; const gap = t.board.targetPos - r.pos; m.reputation = clamp(m.reputation + clamp(gap * 1.6 + 0.8, -5, 7) + (r.pos === 1 ? 5 : 0) + Math.min(3, r.wins * 0.4), 5, 100);
}
