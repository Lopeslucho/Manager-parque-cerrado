/** Decisiones que llegan por correo (`biz:*`) y horas de agenda que dedica el jefe al negocio. */
import type { ActionResult, AgendaSlot, Choice, GameState, InboxItem } from '../../types';
import { addDays, diffDays, mesLargo, monthOf } from '../../util/dates';
import { clamp, round } from '../../util/math';
import { chance, normal } from '../../util/rng';
import { dinero, pct } from '../../util/format';
import { boardEvent, fail, ok, teamDrivers } from '../common';
import { biz } from './state';
import { T, planM, projectedCapM } from './flows';
import { answerGoals, isBoss, mainReason, relativeResult } from './board';
import { answerCap } from './cap';
import { answerContract, answerJob } from './career';
import { answerDemand } from './demands';
import { answerSale, saleOf } from './sale';
import { applyPlan, type PlanKey } from './crisis';
import { answerSpare } from './plan';
import { brandName, heat, sponsorSat } from './sponsors';
import { commit, openWith } from './commitments';
import { forecastFor } from './forecast';
import { staffEffect } from './neighbors';
import { REASON, mail } from './texts';

const TEXT: Record<string, string> = {
  'commit.made': 'Quedó anotado en el libro de compromisos.', 'job.rejected': 'Rechazaste la propuesta.', 'job.gone': 'Esa oferta ya no está.', 'job.raise': 'Mejoraron tu contrato.', 'job.raiseNo': 'No aceptaron el planteo.', 'job.pending': 'Asumís en enero.', 'job.accepted': 'Empezás mañana.',
  'job.renewed': 'Contrato renovado.', 'job.noRenew': 'Quedás libre a fin de año.', 'cap.closed': 'El caso quedó cerrado.', 'cap.gone': 'Ese caso ya se resolvió.', 'sale.noted': 'Tomaron nota.', 'sale.gone': 'La negociación terminó.',
};
/** Punto de entrada de los correos. `choice.action` = 'biz:<tema>:<acto>[:arg]'. */
export function handleBusinessAction(s: GameState, item: InboxItem, choice: Choice): ActionResult {
  const [, topic = '', act = '', a = '', b = ''] = (choice.action ?? '').split(':'), say = (k: string): ActionResult => ok(undefined, TEXT[k] ?? k);
  // con el jugador sin equipo sólo tienen sentido las ofertas de trabajo
  if (s.manager.unemployed && topic !== 'job') return ok(undefined, 'Ya no dirigís ese equipo.');
  switch (topic) {
    case 'goals': return say(answerGoals(s, act, a || undefined));
    case 'job': return say(answerJob(s, act, a));
    case 'contract': return say(answerContract(s, act));
    case 'cap': return say(answerCap(s, act, a, Number(b)));
    case 'sale': return say(answerSale(s, act));
    case 'budget': return ok(undefined, answerSpare(s, act));
    case 'demand': return say(answerDemand(s, act, a));
    case 'plan': return act === 'wait' ? say('Por ahora no se toca nada. El lunes volvemos a mirar la caja.') : say(applyPlan(s, s.playerTeam, act as PlanKey));
    case 'event': return say(answerEvent(s, act, a));
    default: return fail(`No sé qué hacer con «${item.subject}».`);
  }
}

// ───────────── Pedido puntual de un patrocinador ─────────────
/** Lunes: cada tanto una marca grande pide un acto fuera del plan. */
export function sponsorAsks(s: GameState): void {
  const id = s.playerTeam; if (!isBoss(s, id) || openWith(s, 'biz:sponsorEvent') || biz(s).crisis[id]) return; const last = s.flags['biz.lastAsk']; if (typeof last === 'string' && diffDays(last, s.date) < 40) return;
  const deals = T(s, id).finance.deals.filter(d => (d.tier === 'title' || d.tier === 'major') && d.from <= s.year && d.until >= s.year), next = s.season.rounds.find(r => r.status === 'future'); if (!deals.length || !next || diffDays(s.date, next.dates[0]) > 30 || !chance(s, 0.14)) return;
  const d = [...deals].sort((x, y) => x.satisfaction - y.satisfaction)[Math.floor(Math.abs(normal(s, 0, 1.2))) % deals.length]!; s.flags['biz.lastAsk'] = s.date;
  mail(s, 'sponsorEvent', { patrocinador: brandName(d.sponsorId), cuando: 'en las próximas tres semanas', gp: next.gpName }, { kind: 'sponsor', from: brandName(d.sponsorId), fromRole: 'Patrocinador', expires: addDays(s.date, 7), defaultChoice: 'no', link: { screen: 'sponsors', id: d.id }, choices: [
    { id: 'yes', label: 'Prometer el acto', hint: 'Reservá un «Evento de patrocinador» en tu agenda antes de 21 días', action: `biz:event:yes:${d.id}` }, { id: 'no', label: 'Decir que no', hint: 'Cuidás a los pilotos. La marca se molesta un poco', action: `biz:event:no:${d.id}` }] });
}
function answerEvent(s: GameState, act: string, dealId: string): string {
  const d = T(s, s.playerTeam).finance.deals.find(x => x.id === dealId); if (!d) return 'Ese contrato ya no está vigente.'; if (act === 'no') { sponsorSat(s, s.playerTeam, -4, d.id, 'spo.eventSkipped'); return `${brandName(d.sponsorId)} lo entendió, a medias.`; }
  commit(s, { kind: 'sponsor', id: d.id, textKey: 'com.sponsorEvent', vars: { patrocinador: brandName(d.sponsorId) }, metric: 'biz:sponsorEvent', target: 1, due: addDays(s.date, 21) }); return 'Quedó prometido. Falta ponerlo en tu agenda.';
}

// ───────────── Agenda ─────────────
export type Tier = 'bad' | 'ok' | 'good' | 'great';
const PERIOD: Record<string, number> = { boardMeeting: 35, ownerCall: 28, sponsorEvent: 14, sponsorHunt: 28, financeReview: 60 };
const tierOf = (v: number): Tier => (v >= 82 ? 'great' : v >= 56 ? 'good' : v >= 32 ? 'ok' : 'bad');
/** `data`: el dato concreto. Si viene, la escena la pone el guion (`content/agenda.ts`, varias por resultado) y `text` queda de respaldo. */
interface Outcome { outcomeKey: string; vars: { text: string; tier: Tier; data?: string } }
/** Resuelve una hora de agenda dedicada al negocio. Repetir enseguida rinde poco. */
export function onAgenda(s: GameState, slot: AgendaSlot): Outcome | null {
  const act = slot.activity, period = PERIOD[act], id = s.playerTeam; if (!period || !isBoss(s, id)) return null; const t = T(s, id), sk = s.manager.skills, last = s.flags[`world:ag.${act}`], days = typeof last === 'string' ? diffDays(last, s.date) : 999, fresh = clamp(0.25 + 0.75 * days / period, 0.25, 1);
  const roll = (skill: number, sit = 0): Tier => tierOf(52 + (skill - 50) * 0.45 + sit - (1 - fresh) * 24 + normal(s, 0, 15)), out = (tier: Tier, text: string, data?: string): Outcome => ({ outcomeKey: `ag.${act}.${tier}`, vars: { text, tier, ...(data !== undefined ? { data } : {}) } });
  const own = biz(s).owners[id]!, c = t.board.confidence;
  if (act === 'boardMeeting' || act === 'ownerCall') {
    const rel = relativeResult(s, id) ?? 0, call = act === 'ownerCall', tier = roll(call ? sk.negotiation * 0.5 + sk.politics * 0.5 : sk.politics * 0.4 + sk.negotiation * 0.6, clamp(rel * 2, -10, 10) + (c - 55) * 0.12), v = ({ bad: -2, ok: 0.8, good: 2.6, great: 4.4 })[tier] * (tier === 'bad' ? 1 : fresh) * (call ? 0.8 : 1);
    boardEvent(s, id, round(v, 1), 'board.meeting'); if (call && tier === 'great') own.patience = clamp(own.patience + 2, 5, 98);
    const sale = saleOf(s, id), worry = REASON[mainReason(s, id)] ?? 'los resultados', w = biz(s).warnings[id]; if (w && tier === 'great' && !biz(s).ultimatums[id]) { delete biz(s).warnings[id]; return out(tier, 'Hablaste con datos y sin excusas. Retiraron el aviso y te dan más tiempo.'); }
    if (call && sale && tier !== 'bad') return out(tier, `Te lo dijo sin vueltas: hay conversaciones con ${sale.name}.`);
    return out(tier, tier === 'bad' ? `La charla se puso tensa. Lo que les pesa: ${worry}.` : tier === 'ok' ? `Escucharon, sin entusiasmo. Les sigue preocupando un tema: ${worry}.` : tier === 'good' ? 'Presentaste el plan con números y salieron conformes.' : call ? 'Una charla larga y franca. Ahora entiende mejor el proyecto.' : 'Se fueron convencidos. El plan tiene respaldo.', tier === 'bad' ? `Lo que ${call ? 'le pesa' : 'les pesa'}: ${worry}.` : tier === 'ok' ? `${call ? 'Le' : 'Les'} sigue preocupando un tema: ${worry}.` : '');
  }
  if (act === 'sponsorEvent') {
    const deals = t.finance.deals.filter(d => d.from <= s.year && d.until >= s.year); if (!deals.length) return out('bad', 'No hay patrocinadores vigentes a quienes invitar.');
    const promised = openWith(s, 'biz:sponsorEvent'), d = deals.find(x => x.id === (slot.target ?? promised?.to.id)) ?? [...deals].sort((x, y) => x.satisfaction * (4 - (x.tier === 'title' ? 2 : 0)) - y.satisfaction * (4 - (y.tier === 'title' ? 2 : 0)))[0]!, tier = roll(sk.media, (staffEffect(s, id, 'commercialDirector') - 50) * 0.2), v = ({ bad: -1, ok: 2.5, good: 5, great: 8 })[tier] * (tier === 'bad' ? 1 : fresh);
    sponsorSat(s, id, round(v, 1), d.id, 'spo.eventDone'); const m = biz(s).deals[d.id]; if (m) m.eventsDone++; for (const x of teamDrivers(s, t)) x.fatigue = clamp(x.fatigue + (x.traits.includes('mediaShy') ? 3.5 : 2), 0, 100); if (promised && promised.to.id === d.id) promised.progress = 1;
    const n = brandName(d.sponsorId); return out(tier, tier === 'bad' ? `El acto con ${n} salió frío y los pilotos miraban el reloj.` : tier === 'ok' ? `${n} tuvo su foto y su nota. Cumplido.` : tier === 'good' ? `Los invitados de ${n} se fueron contentos.` : `El acto de ${n} fue tapa. Ya preguntan por la renovación.`);
  }
  if (act === 'sponsorHunt') {
    const tier = roll(sk.negotiation * 0.6 + sk.media * 0.4, (heat(s, id) - 50) * 0.2), v = ({ bad: 0.1, ok: 0.5, good: 1, great: 1.6 })[tier] * fresh; s.flags[`biz.hunt.${id}`] = round(Math.max(Number(s.flags[`biz.hunt.${id}`] ?? 0), v), 2);
    return out(tier, tier === 'bad' ? 'Muchas reuniones y pocas respuestas. El momento del equipo no ayuda.' : tier === 'ok' ? 'Quedaron dos contactos que pueden terminar en una oferta.' : tier === 'good' ? 'Volvés con interesados concretos. Las ofertas deberían llegar en estas semanas.' : 'Varias marcas quieren sentarse a negociar esta misma semana.', { bad: '', ok: 'Quedaron dos contactos que pueden terminar en una oferta.', good: 'Las ofertas deberían llegar en estas semanas.', great: 'Varias marcas quieren negociar esta misma semana.' }[tier]);
  }
  // revisión de cuentas: renegociar viáticos, proveedores y eventos
  const tier = roll(sk.negotiation * 0.5 + sk.technical * 0.2 + sk.strategy * 0.3), k = ({ bad: 0, ok: 0.006, good: 0.014, great: 0.024 })[tier] * fresh; let saved = 0; for (const x of ['logistics', 'hospitality', 'salStaff', 'marketing'] as const) { const p = planM(s, id, x), v = p * k; if (v <= 0) continue; t.finance.budgetPlan[x] = round(p - v, 2); saved += v; }
  const f = forecastFor(s, id, 12), low = f.reduce((q, x) => (x.cashM < q.cashM ? x : q), f[0]!), cap = projectedCapM(s, id) / t.finance.capLimitM;
  const data = `${saved > 0.05 ? `Encontraste ${dinero(round(saved, 2))} de ahorro anual sin tocar el auto.` : 'No apareció ningún ahorro nuevo.'} El punto más bajo de la caja es ${mesLargo(monthOf(`${low.month}-01`))}, con ${dinero(low.cashM)}. El cierre va por el ${pct(cap, 1)} del tope.`; return out(tier, data, data);
}
