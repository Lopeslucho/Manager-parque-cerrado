/** Pedidos del dueño: llegan según cuánto se mete, se pueden aceptar, negociar o rechazar, y lo prometido queda en el libro de compromisos. */
import type { Choice, GameState, TeamId } from '../../types';
import { addDays, diffDays, monthOf } from '../../util/dates';
import { clamp, round } from '../../util/math';
import { chance, pick, rndRange, weighted } from '../../util/rng';
import { dinero } from '../../util/format';
import { addLedger, boardEvent, driverName, newId, relTeamsDelta, teamDrivers } from '../common';
import { SLOTS, infl } from './config';
import { biz, type Demand, type DemandKey } from './state';
import { KINDS } from './owners';
import { T, annualCostsM, reserveM } from './flows';
import { commit } from './commitments';
import { superOk } from './neighbors';
import { isBoss } from './board';
import { addFanbase } from './fans';
import { brandName, makeOffer, sign, slotFree, slotValueM, sponsorSat } from './sponsors';
import { mail } from './texts';

type Vars = Record<string, string | number>;
interface Kind { key: DemandKey; weight: (s: GameState, team: TeamId) => number; build: (s: GameState, team: TeamId) => Vars | null; mail: string; accept: string; hint: (v: Vars) => string }
const ROLE_NAME: Record<string, string> = { technicalDirector: 'dirección técnica', headAero: 'aerodinámica', chiefDesigner: 'diseño', headPerformance: 'rendimiento', headStrategy: 'estrategia', sportingDirector: 'dirección deportiva', raceEngineer: 'ingeniería de pista', pitCrewChief: 'boxes', commercialDirector: 'área comercial', academyDirector: 'academia', scout: 'ojeo' };
const o = (s: GameState, t: TeamId): ReturnType<typeof biz>['owners'][string] => biz(s).owners[t]!;
const LIST: Kind[] = [
  {
    key: 'seat', mail: 'dSeat', accept: 'Prometer la butaca', hint: v => `Vence el 15 de diciembre de ${Number(v.anio) - 1}`, weight: (s, t) => (monthOf(s.date) >= 4 && monthOf(s.date) <= 9 ? 0.6 + o(s, t).interference / 60 : 0),
    build(s, team) {
      const t = T(s, team), free = teamDrivers(s, t).some(d => (d.contract?.until ?? 0) <= s.year && !d.nextContract); if (!free) return null; const nat = t.nat;
      const pool = Object.values(s.drivers).filter(d => !t.drivers.includes(d.id) && d.series !== 'RETIRED' && !d.nextContract && (d.contract?.until ?? s.year) <= s.year && (d.marketability >= 62 || d.academy === team || d.nat === nat) && superOk(d, s.year + 1));
      if (!pool.length) return null; const d = weighted(s, pool, x => (x.nat === nat ? 2 : 1) * (x.marketability / 60) ** 2 * (x.academy === team ? 2 : 1)); return { piloto: driverName(s, d.id), driverId: d.id, anio: s.year + 1 };
    },
  },
  { key: 'cut', mail: 'dCut', accept: 'Aceptar el recorte', hint: () => 'Se mide con el presupuesto por áreas en Finanzas', weight: (s, t) => (monthOf(s.date) >= 3 && monthOf(s.date) <= 9 ? o(s, t).frugality / 45 : 0), build: (s, team) => { const m = round(annualCostsM(s, team) * rndRange(s, 0.015, 0.035)); return { monto: dinero(m), m, base: round(annualCostsM(s, team), 2), anio: s.year }; } },
  {
    key: 'sellParts', mail: 'dSellParts', accept: 'Vender las piezas', hint: v => `Entran ${v.neto} por año después de costos`, weight: (s, t) => (T(s, t).pu.works ? 0.5 + o(s, t).frugality / 80 : 0),
    build(s, team) { const c = s.teamOrder.filter(x => x !== team && T(s, x).pu.pu === T(s, team).pu.pu && !biz(s).parts.some(p => p.buyer === x && p.until >= s.year)); if (!c.length) return null; const r = pick(s, c), m = round(rndRange(s, 9, 15) * infl(s.year), 1); return { rival: T(s, r).name, rivalId: r, m, monto: dinero(m), neto: dinero(m * 0.4), hasta: s.year + 2 }; },
  },
  {
    key: 'ownSponsor', mail: 'dOwnSponsor', accept: 'Darles el lugar', hint: () => 'Ocupa un espacio que podrías vender mejor', weight: (s, t) => o(s, t).interference / 70,
    build(s, team) { const slot = SLOTS.findIndex((x, i) => x.tier !== 'title' && x.tier !== 'supplier' && slotFree(T(s, team), i, s.year, s.year + 1)); if (slot < 0) return null; const of = makeOffer(s, team, slot, { from: s.year, days: 15, valueK: 0.62 }); return of ? { patrocinador: brandName(of.sponsorId), lugar: SLOTS[slot]!.name.toLowerCase(), monto: dinero(of.annualM), offerId: of.id, vale: dinero(slotValueM(s, team, slot)) } : null; },
  },
  {
    key: 'fireStaff', mail: 'dFireStaff', accept: 'Prometer el cambio', hint: () => 'Tenés 60 días', weight: (s, t) => (T(s, t).board.confidence < 52 ? o(s, t).interference / 45 : 0.1),
    build(s, team) { const a = T(s, team).staff.map(id => s.staff[id]).filter(p => !!p && p.role !== 'scout' && p.role !== 'raceEngineer' && (p.contract?.until ?? 0) > s.year); if (a.length < 3) return null; const v = (p: (typeof a)[number]): number => { const x = Object.values(p!.attrs); return x.reduce((q, w) => q + w, 0) / x.length; }, p = [...a].sort((x, y) => v(x) - v(y))[0]!; return { staff: p.name, staffId: p.id, rol: ROLE_NAME[p.role] ?? 'plantel técnico' }; },
  },
  {
    key: 'showRun', mail: 'dShowRun', accept: 'Hacer la exhibición', hint: v => `Cuesta ${v.monto}. Suma afición y contenta a los patrocinadores`, weight: (s, t) => (T(s, t).fanbase > 40 ? 1 : 0.6),
    build(s, team) { const next = s.season.rounds.find(r => r.status === 'future'); if (next && diffDays(s.date, next.dates[0]) < 9) return null; const m = round(rndRange(s, 0.6, 1.4) * infl(s.year), 1); return { ciudad: pick(s, ['Buenos Aires', 'Madrid', 'Milán', 'Londres', 'San Pablo', 'Ciudad de México', 'Chicago', 'Tokio', 'Estambul', T(s, team).base.city]), monto: dinero(m), m }; },
  },
  { key: 'dividend', mail: 'dDividend', accept: 'Autorizar el retiro', hint: () => 'Sale hoy de la caja', weight: (s, t) => (T(s, t).finance.cashM > reserveM(s, t) * 1.5 && monthOf(s.date) >= 7 ? KINDS[o(s, t).kind].extract * 2.5 : 0), build: (s, team) => { const m = round((T(s, team).finance.cashM - reserveM(s, team)) * rndRange(s, 0.25, 0.5), 1); return m >= 4 ? { monto: dinero(m), m } : null; } },
];
/** Día 1 de cada mes. Un pedido por vez, con al menos dos meses entre uno y otro. */
export function demandsMonth(s: GameState): void {
  const id = s.playerTeam, own = biz(s).owners[id]; if (!isBoss(s, id) || !own || biz(s).crisis[id] || monthOf(s.date) === 1) return; const gap = diffDays(own.lastDemand, s.date);
  if (gap < 60 || !chance(s, clamp(0.08 + own.interference / 260 + (gap > 150 ? 0.12 : 0), 0, 0.6))) return; const used = new Set(biz(s).demands.filter(d => d.date.slice(0, 4) === String(s.year)).map(d => d.key));
  const opts = LIST.map(k => ({ k, w: used.has(k.key) ? 0 : k.weight(s, id) })).filter(x => x.w > 0); if (!opts.length) return; const k = weighted(s, opts, x => x.w).k, v = k.build(s, id); if (!v) return;
  own.lastDemand = s.date; const d: Demand = { id: newId(s, 'dm'), team: id, key: k.key, date: s.date, vars: v, status: 'asked' }; biz(s).demands.push(d); if (biz(s).demands.length > 40) biz(s).demands.shift();
  const no = round(1.5 + own.interference / 30, 1), choices: Choice[] = [{ id: 'yes', label: k.accept, hint: k.hint(v), action: `biz:demand:yes:${d.id}` }, ...(k.key === 'cut' ? [{ id: 'half', label: 'Ofrecer la mitad', hint: 'Suelen aceptarlo si confían en vos', action: `biz:demand:half:${d.id}` }] : []), { id: 'no', label: 'Decir que no', hint: `La confianza baja alrededor de ${Math.round(no)} puntos`, action: `biz:demand:no:${d.id}` }];
  mail(s, k.mail, v, { kind: 'board', from: KINDS[own.kind].from, expires: addDays(s.date, 14), defaultChoice: 'no', choices, link: { screen: 'board' } });
}
export function answerDemand(s: GameState, act: string, id: string): string {
  const d = biz(s).demands.find(x => x.id === id); if (!d || d.status !== 'asked') return 'Ese pedido ya no está vigente.'; const team = d.team, own = o(s, team), v = d.vars, t = T(s, team), yes = act !== 'no';
  if (!yes) { d.status = 'refused'; boardEvent(s, team, -round(1.5 + own.interference / 30, 1), 'board.demandRefused'); if (d.key === 'ownSponsor') t.finance.offers = t.finance.offers.filter(x => x.id !== v.offerId); return 'Les dijiste que no.'; }
  const done = (delta: number, text: string): string => { d.status = 'kept'; boardEvent(s, team, delta, 'board.demandMet'); return text; };
  switch (d.key) {
    case 'seat': d.status = 'promised'; commit(s, { kind: 'board', id: d.id, textKey: 'com.ownerSeat', vars: v, metric: 'biz:seat', target: 1, due: `${s.year}-12-15` }); return `Queda prometida la butaca de ${v.piloto} para ${v.anio}.`;
    case 'fireStaff': d.status = 'promised'; commit(s, { kind: 'board', id: d.id, textKey: 'com.ownerStaff', vars: v, metric: 'biz:staffOut', target: 1, due: addDays(s.date, 60) }); return `Tenés 60 días para reemplazar a ${v.staff}.`;
    case 'cut': { let m = Number(v.m); if (act === 'half') { if (!chance(s, clamp(0.35 + (t.board.confidence - 50) / 80 + s.manager.skills.negotiation / 300, 0.1, 0.95))) { boardEvent(s, team, -2, 'board.demandRefused'); } else m = round(m / 2); } d.status = 'promised'; commit(s, { kind: 'board', id: d.id, textKey: 'com.ownerCut', vars: { ...v, monto: dinero(m) }, metric: 'biz:spendCut', target: m, due: `${s.year}-11-30` }); return `El compromiso es bajar ${dinero(m)} del gasto anual antes de diciembre.`; }
    case 'sellParts': biz(s).parts.push({ seller: team, buyer: String(v.rivalId), annualM: Number(v.m), until: Number(v.hasta) }); relTeamsDelta(s, team, String(v.rivalId), 10); return done(4, `${v.rival} va a usar tu caja y tu suspensión trasera hasta ${v.hasta}.`);
    case 'ownSponsor': { const r = sign(s, team, String(v.offerId)); return r.ok ? done(5, `${v.patrocinador} entra al auto.`) : r.reason; }
    case 'showRun': addLedger(s, team, 'marketing', -Number(v.m), { inCap: false, noteKey: 'led.showRun' }); addFanbase(s, team, 1.4); sponsorSat(s, team, 1.8, undefined, 'spo.eventDone'); for (const x of teamDrivers(s, t)) x.fatigue = clamp(x.fatigue + 4, 0, 100); t.pit.fatigue = clamp(t.pit.fatigue + 5, 0, 100); return done(3, `Exhibición confirmada en ${v.ciudad}.`);
    case 'dividend': addLedger(s, team, 'other_out', -Number(v.m), { inCap: false, noteKey: 'led.dividend' }); return done(4, `Los accionistas retiraron ${v.monto}.`);
    default: return '';
  }
}
/** Se cerró un compromiso con el dueño: efecto y aviso. */
export function demandSettled(s: GameState, demandId: string, kept: boolean, theme: string): void {
  const d = biz(s).demands.find(x => x.id === demandId); if (!d) return; d.status = kept ? 'kept' : 'broken'; const from = KINDS[o(s, d.team).kind].from;
  boardEvent(s, d.team, kept ? 6 : -9, kept ? 'board.promiseKept' : 'board.promiseBroken'); mail(s, kept ? 'demandKept' : 'demandBroken', { tema: theme }, { kind: 'board', from });
}
