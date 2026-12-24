/**
 * Jefes de prueba para medir el balance. Sólo usan lo que el jugador tiene en pantalla: consultas y acciones de `api`, nada de datos ocultos.
 * - prolijo: agenda comercial, obras y plantel que la caja sostiene, foco en el auto siguiente según la época, filosofía, motor y pilotos a tiempo.
 * - dejado: no decide nada; el equipo vive de lo que resuelven las áreas delegadas.
 * - manirroto: paga de más por pilotos, hace obras sin mirar la caja y nunca piensa en el año que viene.
 */
import type { Driver, GameState, Negotiation } from '../../src/core/types';
import { api } from '../../src/core/mgmt/api';
import { onAgenda, salaryBudget, techBudget } from '../../src/core/mgmt/business';
import { spareTechM } from '../../src/core/mgmt/business/plan';
import { player } from '../../src/core/mgmt/common';
import { ageAt } from '../../src/core/util/dates';

export type BossKind = 'prolijo' | 'dejado' | 'manirroto';
const ROTA = ['sponsorHunt', 'sponsorEvent', 'boardMeeting', 'techMeeting', 'financeReview', 'sponsorHunt', 'sponsorEvent', 'ownerCall'] as const;
const WORKS = ['designOffice', 'windTunnel', 'factory', 'cfd', 'simulator', 'hq'] as const;
const month = (s: GameState): number => Number(s.date.slice(5, 7));
const flag = (s: GameState, k: string): number => Number(s.flags[`bot:${k}`] ?? 0);

/** Cuánto del equipo pasa al auto siguiente: poco hasta el receso, casi todo cuando el puesto ya está. Con reglamento nuevo, antes. */
function focusPct(s: GameState): number {
  const m = month(s), early = (s.nextRegs.reset.aeroMid ?? 1) < 0.8 ? 14 : 0; return Math.min(92, (m < 4 ? 8 : m < 6 ? 14 : m < 8 ? 28 : m < 9 ? 44 : m < 10 ? 58 : m < 12 ? 74 : 88) + (m >= 3 ? early : 0));
}
const mine = (s: GameState, d: Driver, year: number): boolean => { const c = d.nextContract && d.nextContract.from <= year ? d.nextContract : d.contract; return !!c && c.team === s.playerTeam && c.until >= year && c.from <= year && ['first', 'second', 'equal', 'loan'].includes(c.role); };
/** Lo que el jugador ve de un piloto, con algo de peso para el margen de crecimiento de los jóvenes. */
function rating(s: GameState, d: Driver): number { const v = api.visibleAttrs(s, d.id), mid = (x: [number, number]): number => (x[0] + x[1]) / 2, o = mid(v.overall), age = ageAt(d.birth, s.date); return o + (age < 25 ? Math.max(0, mid(v.potential) - o) * 0.3 : 0) - Math.max(0, age - 35) * 0.8; }

/** De mayo a diciembre: completa las dos butacas del año siguiente dentro de lo que el equipo puede sostener. `over` multiplica el presupuesto. */
function seats(s: GameState, over: number): void {
  const year = s.year + 1, live = s.market.negotiations.filter(n => n.kind === 'driver' && n.team === s.playerTeam && (n.status === 'open' || n.status === 'agreed'));
  for (const n of live) talk(s, n, over); if (month(s) < 5) return;
  const have = Object.values(s.drivers).filter(d => d.series !== 'RETIRED' && mine(s, d, year)), open = 2 - have.length; if (open <= 0) return;
  const pending = live.filter(n => n.status === 'open' || n.status === 'agreed').length; if (pending >= open) return;
  const room = roomM(s, over), per = room / open * (open > 1 ? 1.25 : 1), busy = new Set(live.map(n => n.target)), late = month(s) >= 10;
  const list = api.marketDrivers(s, { maxSalaryM: Math.max(per, 0.8) }).filter(x => !x.driver.nextContract && !busy.has(x.driver.id) && !have.includes(x.driver) && x.interest > (late ? 28 : 42) && !(x.driver.contract && x.driver.contract.team !== s.playerTeam && x.driver.contract.until >= year)
    && !(typeof s.flags[`people:cool:${x.driver.id}`] === 'string' && String(s.flags[`people:cool:${x.driver.id}`]) > s.date) && (x.driver.series === 'F1' || api.superLicenceOk(x.driver, year).ok));
  const best = list.map(x => ({ x, v: rating(s, x.driver) - 4 * x.askSalaryM / Math.max(6, per) + (x.driver.contract?.team === s.playerTeam ? 0.8 : 0) })).sort((a, b) => b.v - a.v);
  for (const { x } of best.slice(0, 4)) if (api.openNegotiation(s, 'driver', x.driver.id, year, 'equal').ok) break;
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
/** Una pasada por semana (los lunes). */
export function boss(s: GameState, kind: BossKind = 'prolijo'): void {
  if (s.manager.unemployed || kind === 'dejado' || s.weekend || new Date(`${s.date}T00:00:00Z`).getUTCDay() !== 1) return; const t = player(s), turn = flag(s, 'turn'); s.flags['bot:turn'] = turn + 1;
  const act = ROTA[turn % ROTA.length]!; onAgenda(s, { id: 'bot', activity: act, week: s.date, done: false }); s.flags[`world:ag.${act}`] = s.date;
  if (kind === 'manirroto') { if (t.nextCar.focusPct) api.setNextCarFocus(s, 0); seats(s, 2.2); engine(s); if (!(turn % 4)) for (const k of WORKS) if (api.upgradeFacility(s, k).ok) break; if (!(turn % 4)) api.hireEngineers(s, 8); return; }
  const f = focusPct(s); if (Math.abs(f - t.nextCar.focusPct) >= 3) api.setNextCarFocus(s, f);
  if (month(s) >= 8 && !(t.nextCar.concept && !t.nextCar.concept.revealed)) api.chooseConcept(s, 'balanced');
  engine(s); seats(s, 1); if (turn % 4) return;
  const b = techBudget(s, t.id), free = b.cashRoomM - b.planM;
  if (!WORKS.some(k => t.facilities[k].upgrading)) { const k = [...WORKS].sort((x, y) => t.facilities[x].level - t.facilities[y].level)[0]!, c = api.facilityInfo(s, k).next?.costM ?? 99; if (free > c * 1.1 && t.finance.cashM > c + 6) api.upgradeFacility(s, k); }
  const x = spareTechM(s, t.id) * 0.8, p = t.finance.budgetPlan; if (x > 2) api.setBudget(s, { development: (p.development ?? 0) + x * 0.55, manufacture: (p.manufacture ?? 0) + x * 0.45 });
  if (free > 6 && b.capRoomM > b.planM + 8) api.hireEngineers(s, 4);
}
