/** I9 Libro de compromisos con pilotos y staff: condición medible, plazo, aviso tres semanas antes y renegociación si la causa fue ajena. */
import type { ActionResult, Commitment, DriverId, GameState, StaffId } from '../../types';
import { addDays, diffDays, fechaLarga, yearOf } from '../../util/dates';
import { clamp } from '../../util/math';
import { chance } from '../../util/rng';
import { addInbox, addMoment, fail, flag, logDecision, moraleEvent, newId, numFlag, ok, teamStanding } from '../common';
import { contractIn, grudgeKey, isRaceRole, superLicenceOk } from './model';

/** Métricas de people. Prefijo 'people:' para que nadie más las toque. */
export type PromiseKind = 'seat' | 'fp1' | 'equalParts' | 'topCar' | 'firstDriver';
export type StaffPromise = 'raise' | 'promotion';
const M = (k: PromiseKind | StaffPromise): string => `people:${k}`;
export const isMine = (c: Commitment): boolean => c.metric.startsWith('people:');
export const openFor = (s: GameState, id: string): Commitment[] => s.commitments.filter(c => c.status === 'open' && isMine(c) && c.to.id === id);
const find = (s: GameState, id: string, k: PromiseKind | StaffPromise): Commitment | undefined => openFor(s, id).find(c => c.metric === M(k));
const nameOf = (s: GameState, c: Commitment): string => { const d = s.drivers[c.to.id]; return d ? `${d.first} ${d.last}` : s.staff[c.to.id]?.name ?? ''; };

/** Qué se prometió, en una línea que se puede medir. Lo ven las dos partes. */
export const PROMISE_TEXT: Record<PromiseKind | StaffPromise, (c: Commitment) => string> = {
  seat: c => `Butaca de titular en F1 antes de ${yearOf(c.due) + 1}`, fp1: c => `${c.target === 1 ? 'Una FP1' : `${c.target} FP1`} en ${yearOf(c.due)}`, equalParts: c => `Las mismas piezas que su compañero durante ${yearOf(c.due)} (se tolera ${c.target === 1 ? 'una fecha' : `${c.target} fechas`} de diferencia)`,
  topCar: c => `Terminar entre los ${c.target} primeros del campeonato de constructores ${yearOf(c.due)}`, firstDriver: c => `Estatus de primer piloto hasta fines de ${yearOf(c.due)}`, raise: c => `Un aumento antes del ${fechaLarga(c.due)}`, promotion: c => `Un ascenso antes del ${fechaLarga(c.due)}`,
};
export const promiseText = (c: Commitment): string => PROMISE_TEXT[c.metric.slice(7) as PromiseKind]?.(c) ?? '';

function push(s: GameState, to: Commitment['to'], k: PromiseKind | StaffPromise, target: number, due: string, name: string): Commitment {
  const c: Commitment = { id: newId(s, 'k'), to, madeOn: s.date, textKey: `com.${k}`, vars: { nombre: name, n: target, anio: yearOf(due), fecha: fechaLarga(due) }, metric: M(k), target, progress: 0, due, status: 'open' };
  s.commitments.push(c); if (s.commitments.length > 140) { const i = s.commitments.findIndex(x => x.status !== 'open'); if (i >= 0) s.commitments.splice(i, 1); }
  logDecision(s, { kind: 'promise', summaryKey: 'dec.promise', vars: { piloto: name, promesa: promiseText(c) }, expected: { metric: `people:commit:${c.id}`, value: 1 }, reviewOn: addDays(due, 1) });
  return c;
}
/** Promesa del jefe del jugador a un piloto. `target` sólo hace falta para 'fp1' (sesiones) y 'topCar' (puesto). */
export function makePromise(s: GameState, id: DriverId, k: PromiseKind, byYear: number, target?: number): Commitment | null {
  const d = s.drivers[id]; if (!d || find(s, id, k)) return null; const def = { seat: 1, fp1: 1, equalParts: 1, topCar: 4, firstDriver: 1 }[k];
  return push(s, { kind: 'driver', id }, k, target ?? def, `${byYear}-${k === 'seat' ? '12-20' : '12-31'}`, `${d.first} ${d.last}`);
}
export function promiseStaff(s: GameState, id: StaffId, k: StaffPromise, days = 180): Commitment | null { const p = s.staff[id]; return !p || find(s, id, k) ? null : push(s, { kind: 'staff', id }, k, 1, addDays(s.date, days), p.name); }

// ───────────── Cumplir o romper ─────────────
function settle(s: GameState, c: Commitment, kept: boolean): void {
  c.status = kept ? 'kept' : 'broken'; const name = nameOf(s, c), rec = [...s.decisions].reverse().find(r => r.expected.metric === `people:commit:${c.id}`); if (rec) { rec.actual = kept ? 1 : 0; rec.causeKey = kept ? 'dec.promiseKept' : 'dec.promiseBroken'; }
  const word = numFlag(s, 'people:wordBroken'); flag(s, 'people:wordBroken', clamp(word + (kept ? -5 : 10), 0, 40));
  if (c.to.kind === 'driver') {
    const d = s.drivers[c.to.id]; if (!d) return; moraleEvent(s, d.id, kept ? 9 : -16, kept ? 'mor.promiseKept' : 'mor.promiseBroken'); d.relTeam = clamp(d.relTeam + (kept ? 14 : -28), -100, 100);
    if (!kept && d.contract) { const k = grudgeKey(d.id, d.contract.team); flag(s, k, numFlag(s, k) + 12); }
  } else { const p = s.staff[c.to.id]; if (!p) return; p.morale = clamp(p.morale + (kept ? 10 : -22), 0, 100); }
  if (!kept) { addMoment(s, 5, 'mom.promiseBroken', { piloto: name }); addInbox(s, { kind: c.to.kind === 'driver' ? 'driver' : 'staff', from: name, fromRole: c.to.kind === 'driver' ? 'Piloto' : 'Equipo técnico', subject: 'Me habías dado tu palabra', link: { screen: 'commitments', id: c.id }, body: `Lo que acordamos fue claro: ${lower(promiseText(c))}. El plazo venció y no pasó.\n\nVoy a seguir haciendo mi trabajo, pero no esperes que me olvide.` }); }
}
const lower = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
export function keepPromise(s: GameState, id: string, k: PromiseKind | StaffPromise): void { const c = find(s, id, k); if (c) { c.progress = c.target; settle(s, c, true); } }
export function breakPromise(s: GameState, id: string, k: PromiseKind | StaffPromise): void { const c = find(s, id, k); if (c) settle(s, c, false); }
/** El vínculo terminó: lo pendiente queda sin efecto. */
export function voidPromises(s: GameState, id: string): void { for (const c of openFor(s, id)) c.status = 'void'; }

// ───────────── Avance semanal y aviso ─────────────
export function commitmentsWeek(s: GameState): void {
  for (const c of s.commitments) {
    if (c.status !== 'open' || !isMine(c)) continue; const k = c.metric.slice(7) as PromiseKind | StaffPromise, d = c.to.kind === 'driver' ? s.drivers[c.to.id] : undefined;
    if (c.to.kind === 'driver' ? !d || d.series === 'RETIRED' || !d.contract || d.contract.team !== s.playerTeam : s.staff[c.to.id]?.team !== s.playerTeam) { c.status = 'void'; continue; }
    if (k === 'topCar') c.progress = yearOf(c.due) === s.year ? teamStanding(s, s.playerTeam)?.pos ?? 0 : 0;
    else if (k === 'firstDriver') { c.progress = d!.contract!.role === 'first' ? 1 : 0; const n = contractIn(d!, s.year); if (n && n.role !== 'first' && diffDays(c.madeOn, s.date) > 45) { settle(s, c, false); continue; } }
    else if (k === 'seat') { const n = contractIn(d!, s.year + 1); if ((d!.contract && isRaceRole(d!.contract.role)) || (n && n.team === s.playerTeam && isRaceRole(n.role))) { c.progress = 1; settle(s, c, true); continue; } }
    if (c.due <= s.date) { const good = k === 'topCar' ? c.progress > 0 && c.progress <= c.target : k === 'equalParts' ? c.progress <= c.target : k === 'firstDriver' ? c.progress >= 1 : c.progress >= c.target; settle(s, c, good); continue; }
    // se mira los lunes: con 27 días de margen el aviso siempre llega al menos tres semanas antes
    if (!c.warned && diffDays(s.date, c.due) <= 27) { if (onTrack(c, k)) c.warned = true; else warn(s, c); }
  }
}
const onTrack = (c: Commitment, k: string): boolean => (k === 'topCar' ? c.progress > 0 && c.progress <= c.target : k === 'equalParts' ? c.progress <= c.target : c.progress >= c.target);
function warn(s: GameState, c: Commitment): void {
  c.warned = true; const cause = outsideCause(s, c);
  addInbox(s, {
    kind: 'decision', from: 'Jefatura de gabinete', fromRole: 'Agenda del jefe', subject: `Vence tu compromiso con ${nameOf(s, c)}`, link: { screen: 'commitments', id: c.id }, expires: addDays(c.due, -1), defaultChoice: 'wait',
    body: `En ${diffDays(s.date, c.due)} días vence lo que prometiste: ${lower(promiseText(c))}. Hoy no se está cumpliendo.${cause ? `\n\nHay un motivo que no depende de vos: ${cause}. Con eso se puede sentar a renegociar sin quedar mal.` : '\n\nTodavía estás a tiempo de cumplir, o de dar la cara antes de que venza.'}`,
    choices: [{ id: 'talk', label: 'Hablarlo y pedir más plazo', hint: cause ? 'La causa fue ajena: debería entenderlo' : 'Molesta, pero menos que romperlo en silencio', action: `people:renegotiate:${c.id}` }, { id: 'wait', label: 'Sigo adelante', hint: 'Si no llegás a la fecha, queda como promesa rota' }],
  });
}
/** ¿Hay una causa ajena al jefe? Lesión, suspensión, falta de superlicencia o sanción deportiva. */
export function outsideCause(s: GameState, c: Commitment): string | null {
  const d = c.to.kind === 'driver' ? s.drivers[c.to.id] : undefined, k = c.metric.slice(7); if (!d) return null;
  if (d.injury && diffDays(s.date, d.injury.until) > 14) return `${d.last} tiene una lesión`; if (d.banned) return `${d.last} cumple una suspensión`;
  if (k === 'seat' && !superLicenceOk(d, s.year + 1).ok) return 'todavía no llega a los puntos de superlicencia'; if (k === 'topCar' && s.politics.investigations.some(i => i.accused === s.playerTeam && i.status === 'guilty' && yearOf(i.date) === s.year)) return 'hubo una sanción de la FIA'; return null;
}
/** Renegociar un compromiso con piloto o staff. La llama world.renegotiate cuando la métrica empieza con 'people:'. */
export function renegotiateCommitment(s: GameState, id: string): ActionResult {
  const c = s.commitments.find(x => x.id === id); if (!c || !isMine(c)) return fail('Ese compromiso no existe'); if (c.status !== 'open') return fail('Ese compromiso ya está cerrado');
  const cause = outsideCause(s, c), d = c.to.kind === 'driver' ? s.drivers[c.to.id] : undefined, p = c.to.kind === 'staff' ? s.staff[c.to.id] : undefined, rel = d ? d.relTeam : (p?.morale ?? 50) - 50, times = Number(c.vars.veces ?? 0);
  if (!cause && !chance(s, clamp(0.6 + rel / 160 - times * 0.35, 0.05, 0.95))) { if (d) { moraleEvent(s, d.id, -6, 'mor.talkBad'); d.relTeam = clamp(d.relTeam - 6, -100, 100); } else if (p) p.morale = clamp(p.morale - 6, 0, 100); c.vars.veces = 2; return fail(`${nameOf(s, c)} no acepta otro plazo: quiere que cumplas lo que dijiste`); }
  c.status = 'renegotiated'; const k = c.metric.slice(7) as PromiseKind, due = k === 'raise' as string || k === 'promotion' as string ? addDays(c.due, 120) : `${yearOf(c.due) + 1}${c.due.slice(4)}`, n = push(s, c.to, k, c.target, due, nameOf(s, c)); n.vars.veces = times + 1;
  if (d) { moraleEvent(s, d.id, cause ? -1.5 : -6, 'mor.contractStalled'); d.relTeam = clamp(d.relTeam - (cause ? 1 : 7), -100, 100); } else if (p) p.morale = clamp(p.morale - (cause ? 1 : 6), 0, 100); return ok();
}
/** Suma avance a un compromiso contado (FP1 corridas, fechas con piezas distintas). */
export function bumpPromise(s: GameState, id: string, k: PromiseKind, n = 1): void { const c = find(s, id, k); if (!c) return; c.progress += n; if (k === 'fp1' && c.progress >= c.target) settle(s, c, true); else if (k === 'equalParts' && c.progress > c.target) settle(s, c, false); }
