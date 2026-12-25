/**
 * Jefes de prueba para medir el balance. Sólo usan lo que el jugador tiene en pantalla: consultas y acciones de `api`, nada de datos ocultos.
 * - prolijo: agenda comercial, obras y plantel que la caja sostiene, foco en el auto siguiente según la época, filosofía, motor y pilotos a tiempo.
 * - dejado: no decide nada; el equipo vive de lo que resuelven las áreas delegadas.
 * - manirroto: paga de más por pilotos, hace obras sin mirar la caja y nunca piensa en el año que viene.
 */
import type { Driver, GameState, Negotiation } from '../../src/core/types';
import { api } from '../../src/core/mgmt/api';
import { onAgenda, salaryBudget, techBudget } from '../../src/core/mgmt/business';
import { crashLeftM, needs, techSpentM } from '../../src/core/mgmt/business/flows';
import { player } from '../../src/core/mgmt/common';
import { ageAt, diffDays } from '../../src/core/util/dates';

export type BossKind = 'prolijo' | 'dejado' | 'manirroto';
const ROTA = ['sponsorHunt', 'sponsorEvent', 'boardMeeting', 'techMeeting', 'financeReview', 'sponsorHunt', 'sponsorEvent', 'ownerCall'] as const;
const WORKS = ['designOffice', 'windTunnel', 'factory', 'cfd', 'simulator', 'hq'] as const;
/** Perillas del jefe prolijo, para comparar decisiones con la misma semilla. */
export const TUNE = { concept: 'balanced' as 'bold' | 'balanced' | 'safe', focusAdd: 0, worksCash: 1, devFirst: 58, idleMax: 0.22, idleCut: 0.38, talentEvery: 4, wait: 0, /** obras a la vez */ works: 3, /** M por año para desarrollo y piezas que tienen que entrar bajo el tope */ capTech: 58 };
const NEXT_M = 3.9; // M por mes que cuesta el auto siguiente con 300 ingenieros y todo el foco: cuenta para el tope
const month = (s: GameState): number => Number(s.date.slice(5, 7));
const flag = (s: GameState, k: string): number => Number(s.flags[`bot:${k}`] ?? 0);

/** Cuánto del equipo pasa al auto siguiente: poco hasta el receso, casi todo cuando el puesto ya está. Con reglamento nuevo, antes. */
function focusPct(s: GameState, m = month(s)): number {
  const early = (s.nextRegs.reset.aeroMid ?? 1) < 0.8 ? 14 : 0; return Math.min(92, TUNE.focusAdd + (m < 4 ? 8 : m < 6 ? 14 : m < 8 ? 28 : m < 9 ? 44 : m < 10 ? 58 : m < 12 ? 74 : 88) + (m >= 3 ? early : 0));
}
const mine = (s: GameState, d: Driver, year: number): boolean => { const c = d.nextContract && d.nextContract.from <= year ? d.nextContract : d.contract; return !!c && c.team === s.playerTeam && c.until >= year && c.from <= year && ['first', 'second', 'equal', 'loan'].includes(c.role); };
/** Lo que el jugador ve de un piloto, con algo de peso para el margen de crecimiento de los jóvenes. */
function rating(s: GameState, d: Driver): number { const v = api.visibleAttrs(s, d.id), mid = (x: [number, number]): number => (x[0] + x[1]) / 2, o = mid(v.overall), age = ageAt(d.birth, s.date); return o + (age < 25 ? Math.max(0, mid(v.potential) - o) * 0.3 : 0) - Math.max(0, age - 35) * 0.8; }

/**
 * De marzo a diciembre: completa las dos butacas del año siguiente dentro de lo que el equipo puede sostener. `over` multiplica el presupuesto.
 * Primero lo propio que se quiere conservar; después el mejor par que entra, a razón de unos 3 M por punto: es lo que rinde esa plata en el auto.
 */
function seats(s: GameState, over: number): void {
  const year = s.year + 1, live = s.market.negotiations.filter(n => n.kind === 'driver' && n.team === s.playerTeam && (n.status === 'open' || n.status === 'agreed')), m = month(s);
  for (const n of live) talk(s, n, over); if (m < 3) return;
  const have = Object.values(s.drivers).filter(d => d.series !== 'RETIRED' && mine(s, d, year)), open = 2 - have.length; if (open <= 0) return;
  const pending = live.filter(n => n.status === 'open' || n.status === 'agreed').length; if (pending >= open) return;
  const room = roomM(s, over) - (open > 1 ? 1.2 : 0), busy = new Set(live.map(n => n.target)), late = m >= 10;
  const list = api.marketDrivers(s, { maxSalaryM: Math.max(room, 0.8) }).filter(x => !x.driver.nextContract && !busy.has(x.driver.id) && !have.includes(x.driver) && x.interest > (late ? 28 : 40) && !(x.driver.contract && x.driver.contract.team !== s.playerTeam && x.driver.contract.until >= year)
    && !(typeof s.flags[`people:cool:${x.driver.id}`] === 'string' && String(s.flags[`people:cool:${x.driver.id}`]) > s.date) && (x.driver.series === 'F1' || api.superLicenceOk(x.driver, year).ok));
  const best = list.map(x => ({ x, own: x.driver.contract?.team === s.playerTeam, v: rating(s, x.driver) - 0.33 * x.askSalaryM / over + (x.driver.contract?.team === s.playerTeam ? 1 : 0) })).sort((a, b) => b.v - a.v);
  // hasta mayo sólo se asegura al propio que está entre los mejores del mercado
  for (const { x, own } of best.slice(0, 5)) if ((own || m >= (TUNE.wait || 5)) && api.openNegotiation(s, 'driver', x.driver.id, year, 'equal').ok) break;
}
function roomM(s: GameState, over: number): number { const year = s.year + 1; return salaryBudget(s, s.playerTeam).driversM * over - Object.values(s.drivers).filter(d => mine(s, d, year)).reduce((a, d) => a + (d.nextContract && d.nextContract.from <= year ? d.nextContract : d.contract!).salaryM, 0); }
function talk(s: GameState, n: Negotiation, over: number): void {
  if (n.status === 'agreed') { api.closeNegotiation(s, n.id, true); return; } if (n.replyOn) return;
  const ask = { ...n.ask }, want = Number(ask.salaryM ?? 1), top = Math.max(0.6, roomM(s, over)); if (want > top * 1.25) { api.closeNegotiation(s, n.id, false); return; }
  const terms: Record<string, number | string | boolean> = { ...ask, salaryM: Math.min(top, want * (n.round === 0 ? 0.92 : 0.98)) }; delete terms.forYear; if (n.round > 5) { api.closeNegotiation(s, n.id, want <= top); return; } api.offer(s, n.id, terms);
}
/** Motor: si el contrato vence, firma en marzo-mayo la mejor opción disponible. */
function engine(s: GameState): void {
  const t = player(s), m = month(s); if (m < 3 || m > 5 || t.pu.works || t.nextPu || t.pu.until > s.year) return;
  const o = api.puOptions(s).filter(x => x.available).sort((a, b) => a.costM - b.costM); const keep = o.find(x => x.pu === t.pu.pu) ?? o[0]; if (keep) api.signPu(s, keep.pu, 3);
}
/** Patrocinio en persona: pide 15 % más, después 6 %, y firma lo mejor de cada lugar antes de que venza. */
function deals(s: GameState): void {
  s.settings.delegate.sponsors = { mode: 'yo' }; const l = [...api.sponsorOffers(s)].sort((a, b) => b.annualM - a.annualM), seen = new Set<number>();
  for (const o of l) {
    const top = !seen.has(o.slot); seen.add(o.slot); if (o.rounds > 1) { api.counterSponsor(s, o.id, o.annualM * (o.rounds > 2 ? 1.15 : 1.06)); continue; }
    if (top || diffDays(s.date, o.expires) <= 7) { if (!api.signSponsor(s, o.id).ok && diffDays(s.date, o.expires) > 7) api.rejectSponsor(s, o.id); }
  }
}
/** Con el directorio conforme se pide una vez por año un aporte para la fábrica: menos de la mitad de lo que suelen poner. */
function ownerHelp(s: GameState): void {
  const t = player(s), o = s.biz!.owners[t.id]!; if (flag(s, `own${s.year}`) || month(s) < 2 || t.board.confidence < 62) return; s.flags[`bot:own${s.year}`] = 1; api.askOwner(s, Math.round(o.commitM * 0.3));
}
/** Una pasada por semana (los lunes). */
export function boss(s: GameState, kind: BossKind = 'prolijo'): void {
  if (s.manager.unemployed || kind === 'dejado' || s.weekend || new Date(`${s.date}T00:00:00Z`).getUTCDay() !== 1) return; const t = player(s), turn = flag(s, 'turn'); s.flags['bot:turn'] = turn + 1;
  for (const n of s.market.negotiations) if (n.kind === 'staff' && n.team === s.playerTeam && !n.replyOn && (n.status === 'open' || n.status === 'agreed')) { if (n.status === 'agreed') api.closeNegotiation(s, n.id, true); else if (n.round > 3) api.closeNegotiation(s, n.id, true); else api.offer(s, n.id, { ...n.ask }); }
  const act = ROTA[turn % ROTA.length]!; onAgenda(s, { id: 'bot', activity: act, week: s.date, done: false }); s.flags[`world:ag.${act}`] = s.date;
  if (kind === 'manirroto') { if (t.nextCar.focusPct) api.setNextCarFocus(s, 0); seats(s, 2.2); engine(s); if (!(turn % 4)) for (const k of WORKS) if (api.upgradeFacility(s, k).ok) break; if (!(turn % 4)) api.hireEngineers(s, 8); return; }
  // boxes: velocidad y prolijidad parejas, y descanso cuando están cansados (sin esto quedaban últimos los seis años)
  api.setPitTraining(s, t.pit.fatigue > 55 ? 'rest' : t.pit.consistency < t.pit.skill - 3 ? 'consistency' : 'speed');
  // si lo que queda bajo el tope no alcanza para el auto siguiente, se le baja el ritmo
  const mLeft = 12.5 - month(s), need = NEXT_M * mLeft * t.engineers / 300, has = Math.max(0, techBudget(s, t.id).capRoomM - 1.25 * crashLeftM(s, t.id) - 1);
  const f = Math.round(Math.min(focusPct(s), Math.max(8, 100 * has / need))); if (Math.abs(f - t.nextCar.focusPct) >= 3) api.setNextCarFocus(s, f);
  if (month(s) >= 8 && !(t.nextCar.concept && !t.nextCar.concept.revealed)) api.chooseConcept(s, TUNE.concept);
  deals(s); ownerHelp(s); engine(s); seats(s, 1); if (turn % TUNE.talentEvery === 2 % TUNE.talentEvery && techBudget(s, t.id).capRoomM > 12) hireTalent(s); if (turn % 4) return;
  // una vez por mes mira la caja de acá a doce meses: lo que sobra de la reserva va al auto, a gente y a obras; si falta, frena
  // el pronóstico cuenta sólo contratos firmados: a los que vencen este año se les supone dos tercios, que es lo que suele renovarse o reemplazarse
  const fc = api.forecast(s), renew = t.finance.deals.filter(d => d.until === s.year && !t.finance.deals.some(x => x.slot === d.slot && x.from > s.year)).reduce((a, d) => a + d.annualM, 0) * 0.66 * (month(s) - 1) / 12;
  const last = fc[fc.length - 1]!.cashM + renew, low = Math.min(...fc.slice(0, 13 - month(s)).map(x => x.cashM)), safe = fc.reduce((a, x) => a + x.outM, 0) * 0.06, yearly = last - t.finance.cashM, b = techBudget(s, t.id), p = t.finance.budgetPlan;
  if (month(s) <= 2 && !flag(s, `com${s.year}`)) { const n = needs(s, t.id); api.setBudget(s, { marketing: n.marketing * 1.3, hospitality: n.hospitality * 1.1 }); s.flags[`bot:com${s.year}`] = 1; }
  // el auto siguiente también come tope: se guarda lo que va a costar de acá a diciembre
  let ahead = 0; for (let m = month(s); m <= 12; m++) ahead += NEXT_M * (m === month(s) ? 0.5 : 1) * focusPct(s, m) / 100 * t.engineers / 300;
  if (month(s) >= 2) {
    const room = Math.min(b.capRoomM - 1.25 * crashLeftM(s, t.id) - 7 - ahead, b.cashRoomM - safe * 0.5), gap = room - b.planM; if (Math.abs(gap) > 1.5) api.setBudget(s, { development: Math.max(0, (p.development ?? 0) + gap * 0.5), manufacture: Math.max(0, (p.manufacture ?? 0) + gap * 0.5) });
  }
  // primero un desarrollo digno, después gente (con su apoyo cuesta un tercio de millón por año cada uno) y, con la caja que sobra de la reserva, obras
  // (el plan técnico de este año puede venir inflado por la caja que sobraba: eso no se repite)
  const k = 1.03 ** (s.year - 2026), tech = (p.development ?? 0) + (p.manufacture ?? 0), steady = yearly + Math.max(0, tech - TUNE.devFirst * k), after = t.finance.cashM + Math.min(0, steady), full = t.engineers + 8 > 170 + 22 * t.facilities.hq.level;
  // lugar para el auto bajo el tope en un año entero, con la gente y las obras de hoy: si queda chico, ni un sueldo ni un edificio más
  const capTech = b.capRoomM + techSpentM(s, t.id) - crashLeftM(s, t.id), tight = capTech < TUNE.capTech * k;
  // gente sin proyecto es plata quieta: se contrata cuando falta mano de obra y se achica cuando sobran ingenieros y falta plata para darles trabajo
  const idle = s.flags['bot:idle'] = 0.75 * flag(s, 'idle') + 0.25 * api.workforce(s).free / t.engineers, busyMonths = month(s) >= 3 && month(s) <= 10;
  if (idle < TUNE.idleMax && tech > 45 * k && steady > 2 && low > 2 && !full && !tight && b.capRoomM - ahead > 8) api.hireEngineers(s, Math.min(8, Math.ceil(steady)));
  else if (t.engineers > 140 && (capTech < TUNE.capTech * k * 0.8 || (busyMonths && idle > TUNE.idleCut && tech < 62 * k) || (low < -5 && steady < -5))) api.hireEngineers(s, -5);
  // obras: hasta `works` a la vez, de la que más atrasada está a la que menos, mientras quede la reserva; mejorar oficina, túnel y cálculo es lo que más rinde a la larga
  let left = after, dip = low, room = capTech; const going = WORKS.filter(x => t.facilities[x].upgrading).length;
  const list = [...WORKS, 'pitTraining' as const].filter(x => !t.facilities[x].upgrading && (x !== 'hq' || full)).sort((x, y) => (full && x === 'hq' ? -1 : full && y === 'hq' ? 1 : t.facilities[x].level / WANT[x] - t.facilities[y].level / WANT[y])).slice(0, Math.max(0, TUNE.works - going));
  for (const w of list) {
    const next = api.facilityInfo(s, w).next; if (!next || left < next.costM + safe * TUNE.worksCash || dip < next.costM * 0.38 * TUNE.worksCash || room - (next.capYearM ?? 0) < TUNE.capTech * k) continue;
    if (api.upgradeFacility(s, w).ok) { left -= next.costM; dip -= next.costM; room -= next.capYearM ?? 0; }
  }
}
/** Lo que más mueve el ritmo primero; la sede sólo cuando ya no entra gente. */
const WANT = { designOffice: 1.15, windTunnel: 1.15, factory: 0.85, cfd: 0.95, simulator: 0.9, hq: 1, pitTraining: 0.8 } as const;
const KEY_ROLES = ['headAero', 'technicalDirector', 'chiefDesigner', 'headPerformance'] as const;
/** Un técnico mejor cuesta uno o dos millones por año y rinde como una obra: se sale a buscar de a uno. */
function hireTalent(s: GameState): void {
  const t = player(s), live = s.market.negotiations.filter(n => n.kind === 'staff' && n.team === s.playerTeam && (n.status === 'open' || n.status === 'agreed'));
  if (live.length || Object.values(s.staff).some(p => p.next?.team === t.id)) return; const pay = t.staff.reduce((a, id) => a + (s.staff[id]?.contract?.salaryM ?? 0), 0), room = salaryBudget(s, t.id).staffM * 1.15 - pay;
  for (const role of [...KEY_ROLES].filter(r => s.year - flag(s, `hired:${r}`) >= 1).sort((a, b) => api.staffEffect(s, t.id, a) - api.staffEffect(s, t.id, b))) {
    const own = t.staff.map(id => s.staff[id]!).find(p => p?.role === role), now = own ? api.personEffect(s, own, role) : 40, saves = own?.contract?.salaryM ?? 0, bye = own ? api.staffReleaseCost(s, own) : 0;
    const best = api.marketStaff(s, role).filter(x => x.staff.team !== t.id && !x.staff.next && ageAt(x.staff.birth, s.date) < 59 && x.interest > 42 && x.askSalaryM - saves < room && api.staffBuyout(s, x.staff) + bye < Math.max(3, t.finance.cashM * 0.35)).map(x => ({ x, v: api.personEffect(s, x.staff, role) })).sort((a, b) => b.v - a.v)[0];
    if (best && best.v > now + 4) { if (api.openNegotiation(s, 'staff', best.x.staff.id, s.year, role).ok) { s.flags[`bot:hired:${role}`] = s.year; return; } }
  }
}
