/**
 * Libro de compromisos (I9): promesas con condición medible, plazo y avance a la vista. Este archivo crea las de prensa y de política, avisa
 * tres semanas antes de que venza cualquiera, mide las métricas comunes y permite renegociar. Las métricas propias de otro módulo las cierra ese módulo.
 */
import type { ActionResult, Commitment, GameState, Id, ISODate } from '../../types';
import { clamp } from '../../util/math';
import { addDays, diffDays, fechaLarga } from '../../util/dates';
import { rnd } from '../../util/rng';
import * as business from '../business/commitments';
import * as people from '../people/commitments';
import { addInbox, addMoment, boardEvent, fail, lastDoneRound, newId, numFlag, ok, player } from '../common';
import { doneRounds, managerSkill, roundsLeft, teamPos } from './ctx';
import { applyEffects } from './effects';
import { practice } from './manager';
import { remember } from './rivals';

/** Texto propio de respaldo por clave; el guion puede pisarlo. */
export const COMMIT_TEXT: Record<string, string> = {
  'com.press.result': 'Terminar {n}.º o mejor en constructores ({anio})', 'com.press.title': 'Terminar a {n} puntos o menos del campeón ({anio})', 'com.press.seat': 'Mantener a {piloto} hasta fin de {anio}',
  'com.vote': 'Votar {voto} en «{tema}», como le dijiste a {equipo}',
};
export const commitText = (c: Commitment): string => (COMMIT_TEXT[c.textKey] ?? c.textKey).replace(/\{(\w+)\}/g, (_, k: string) => String(c.vars[k] ?? '—'));
export function addCommitment(s: GameState, c: Omit<Commitment, 'id' | 'madeOn' | 'progress' | 'status'> & { progress?: number }): Commitment {
  const old = s.commitments.find(x => x.status === 'open' && x.metric === c.metric && x.to.kind === c.to.kind && x.to.id === c.to.id && x.vars.driverId === c.vars.driverId && x.vars.proposalId === c.vars.proposalId); if (old?.target === c.target && old.due === c.due) return old; if (old) old.status = 'void';
  const n: Commitment = { progress: 0, ...c, id: newId(s, 'c'), madeOn: s.date, status: 'open' }; s.commitments.push(n);
  if (s.commitments.length > 90) s.commitments = s.commitments.filter((x, i) => x.status === 'open' || i > s.commitments.length - 70); return n;
}
/** Palabra de voto dada a otro jefe: queda en el libro, medible y con fecha. */
export function promiseVote(s: GameState, proposalId: Id, team: Id, side: string): void {
  const p = s.politics.proposals.find(x => x.id === proposalId), t = s.teams[team]; if (!p || !t) return; s.flags[`world:prom.${proposalId}`] = `${team}:${side}`;
  addCommitment(s, { to: { kind: 'team', id: team }, textKey: 'com.vote', vars: { voto: side === 'yes' ? 'a favor' : 'en contra', tema: p.title, equipo: t.name, proposalId, side }, metric: 'world.vote', target: 1, due: p.votesOn });
}
const seasonEnd = (s: GameState): ISODate => { const l = s.season.rounds.filter(r => r.status !== 'cancelled'); return l.length ? addDays(l[l.length - 1]!.dates[1], 1) : `${s.year}-12-10`; };
export const seasonDue = seasonEnd;

/** Avance medible hoy, o null si la métrica es de otro módulo. */
function measure(s: GameState, c: Commitment): { progress: number; ok: boolean; settled?: boolean } | null {
  const t = player(s), row = s.season.teams.find(r => r.id === t.id);
  switch (c.metric) {
    case 'world.constructorsPos': { const p = teamPos(s, t.id); return { progress: p, ok: p <= c.target }; }
    case 'world.points': return { progress: row?.points ?? 0, ok: (row?.points ?? 0) >= c.target };
    case 'world.podiums': return { progress: row?.podiums ?? 0, ok: (row?.podiums ?? 0) >= c.target };
    case 'world.wins': return { progress: row?.wins ?? 0, ok: (row?.wins ?? 0) >= c.target };
    case 'world.titleGap': { const best = s.season.drivers.find(r => t.drivers.includes(r.id)), gap = best ? (s.season.drivers[0]?.points ?? 0) - best.points : 999; return { progress: gap, ok: gap <= c.target }; }
    case 'world.keepDriver': { const here = t.drivers.includes(String(c.vars.driverId)); return { progress: here ? 1 : 0, ok: here, ...(here ? {} : { settled: true }) }; }
    case 'world.vote': { const p = s.politics.proposals.find(x => x.id === c.vars.proposalId); return { progress: p?.playerVote ? 1 : 0, ok: p?.playerVote === c.vars.side, ...(p && p.status !== 'open' ? { settled: true } : {}) }; }
    default: return null;
  }
}
function settle(s: GameState, c: Commitment, kept: boolean): void {
  c.status = kept ? 'kept' : 'broken'; s.flags['world:n.keptRun'] = kept ? numFlag(s, 'world:n.keptRun') + 1 : 0; if (kept) s.flags['world:n.kept'] = numFlag(s, 'world:n.kept') + 1; const text = commitText(c), team = c.to.kind === 'team' ? c.to.id : null;
  if (c.metric === 'world.vote') return; // la relación y el favor los mueve politics.ts al contar los votos
  if (team) remember(s, team, kept ? 6 : -15, kept ? `Cumpliste: ${text}` : `No cumpliste: ${text}`);
  if (c.to.kind === 'press') { applyEffects(s, kept ? [{ type: 'reputation', value: 2 }, { type: 'fanbase', value: 1.5 }] : [{ type: 'reputation', value: -2 }, { type: 'flag', target: 'climate.pressure', value: 4 }], { text }); boardEvent(s, s.playerTeam, kept ? 1.5 : -2, kept ? 'board.promiseKept' : 'board.promiseBroken'); }
  if (c.to.kind === 'driver' && s.drivers[c.to.id]) applyEffects(s, [{ type: 'relDriver', target: c.to.id, value: kept ? 8 : -14 }, { type: 'morale', target: c.to.id, value: kept ? 6 : -9, reasonKey: kept ? 'mor.promiseKept' : 'mor.promiseBroken' }], { text });
  if (c.to.kind === 'staff') applyEffects(s, [{ type: 'staffMorale', target: c.to.id, value: kept ? 8 : -12 }], { text });
  if (c.to.kind === 'sponsor') applyEffects(s, [{ type: 'sponsorSat', target: c.to.id, value: kept ? 8 : -12 }], { text });
  if (c.to.kind === 'board') boardEvent(s, s.playerTeam, kept ? 4 : -6, kept ? 'board.promiseKept' : 'board.promiseBroken');
  addMoment(s, kept ? 5 : 6, kept ? 'mom.promiseKept' : 'mom.promiseBroken', { texto: text });
  addInbox(s, { kind: c.to.kind === 'press' ? 'press' : 'info', from: 'Tu cuaderno', fromRole: player(s).name, subject: `${kept ? 'Cumpliste' : 'No cumpliste'}: ${text.charAt(0).toLowerCase()}${text.slice(1)}`, body: `Lo prometiste el ${fechaLarga(c.madeOn)}. ${kept ? 'La otra parte lo sabe y lo valora.' : 'La otra parte también llevaba la cuenta.'}`, link: { screen: 'commitments', id: c.id } });
}
export function dailyCommitments(s: GameState): void {
  for (const c of s.commitments) {
    if (c.status !== 'open' || !c.metric.startsWith('world.')) continue; // 'people:' y 'biz:' los miden y cierran sus dueños
    const left = diffDays(s.date, c.due), m = measure(s, c); if (m) c.progress = m.progress;
    if (m && (m.settled || left < 0)) { settle(s, c, m.ok); continue; }
    if (left <= 21 && left > 0 && !c.warned && diffDays(c.madeOn, s.date) > 10 && (!m || !m.ok)) {
      c.warned = true; addInbox(s, { kind: 'info', from: 'Tu cuaderno', fromRole: player(s).name, subject: `Vence en ${left} días: ${commitText(c).charAt(0).toLowerCase()}${commitText(c).slice(1)}`, body: `Lo prometiste el ${fechaLarga(c.madeOn)} y vence el ${fechaLarga(c.due)}. Hoy no se estaría cumpliendo${m && c.metric !== 'world.vote' ? ` (vas ${m.progress}, el compromiso es ${c.target})` : ''}. Todavía podés cumplirlo o renegociar desde el libro de compromisos.`, link: { screen: 'commitments', id: c.id } });
    }
  }
}
/** Motivo ajeno que hace razonable renegociar: piloto lesionado, auto descalificado, protesta en curso. */
export function outsideCause(s: GameState): string | null {
  const t = player(s), hurt = t.drivers.map(d => (d ? s.drivers[d] : undefined)).find(d => d?.injury && d.injury.severity >= 2); if (hurt) return `la lesión de ${hurt.last}`;
  const v = s.politics.investigations.find(x => x.accused === t.id && x.status === 'guilty' && diffDays(x.date, s.date) < 90); if (v) return 'la sanción de los comisarios';
  const r = lastDoneRound(s); if (r?.results.RACE?.classification.filter(c => c.teamId === t.id).every(c => c.status === 'dsq')) return 'la descalificación'; return null;
}
export function renegotiate(s: GameState, id: Id): ActionResult {
  const c = s.commitments.find(x => x.id === id); if (!c) return fail('Ese compromiso no existe.'); if (c.status !== 'open') return fail('Ese compromiso ya está cerrado.');
  if (c.metric.startsWith('people:')) return people.renegotiateCommitment(s, id); if (c.metric.startsWith('biz:')) return business.renegotiateCommitment(s, id);
  if (c.metric === 'world.vote') return fail('Una palabra de voto se cumple o se rompe.'); if (s.flags[`world:reneg.${id}`]) return fail('Ya lo renegociaste una vez.');
  s.flags[`world:reneg.${id}`] = true; const cause = outsideCause(s), late = diffDays(s.date, c.due) < 21; practice(s, 'negotiation', 0.6);
  const p = clamp(0.25 + managerSkill(s, 'negotiation') / 220 + (cause ? 0.35 : 0) - (late ? 0.12 : 0), 0.1, 0.95);
  if (rnd(s) > p) { const cost = c.to.kind === 'board' ? -1.5 : 0; if (cost) boardEvent(s, s.playerTeam, cost, 'board.promiseBroken'); return ok(undefined, 'No aceptaron cambiar nada: el compromiso sigue como estaba.'); }
  const lower = /Pos$|Gap$/.test(c.metric), next = lower ? c.target + (c.metric.endsWith('Gap') ? 25 : 1) : Math.max(0, Math.floor(c.target * 0.8)); c.status = 'renegotiated';
  s.commitments.push({ ...c, id: newId(s, 'c'), madeOn: s.date, target: next, vars: { ...c.vars, ...(c.vars.n !== undefined ? { n: next } : {}) }, due: addDays(c.due, roundsLeft(s) > 3 && doneRounds(s) ? 0 : 14), status: 'open', warned: false });
  return ok(undefined, `Aceptaron${cause ? ` por ${cause}` : ''}: ${commitText(s.commitments.at(-1)!).toLowerCase()}.`);
}
