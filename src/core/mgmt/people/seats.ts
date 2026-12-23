/** Butacas y contratos: firmar, rescindir, permutar, suplentes, promesas y el cambio de año. Único lugar que toca team.drivers / reserve / academy. */
import type { ActionResult, Contract, Driver, DriverId, GameState, Team, TeamId } from '../../types';
import { ageAt, diffDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { rndInt } from '../../util/rng';
import { addInbox, addLedger, allTeams, boardEvent, fail, flag, log, moraleEvent, numFlag, ok, player, relTeamsDelta, unflag } from '../common';
import { notifySeatChange } from '../subsystems';
import { contractIn, grudgeKey, has, hasSeat, isRaceRole, marketSalary, overall, priceIndex, roundSalary, superLicenceOk } from './model';
import { bestAvailable } from './market';

export const fullName = (d: Driver): string => `${d.first} ${d.last}`;
export type MoveKind = 'sign' | 'renew' | 'release' | 'retire' | 'comeback' | 'promote' | 'academy' | 'loan' | 'swap' | 'staffSign' | 'staffLeave' | 'staffRelease';
export function logMove(s: GameState, who: string, kind: MoveKind, o: { from?: TeamId; to?: TeamId; salaryM?: number } = {}): void {
  s.market.transferLog.unshift({ date: s.date, who, kind, ...o }); if (s.market.transferLog.length > 500) s.market.transferLog.length = 500;
  log(s, 'people', `${kind} ${who} ${o.from ?? ''}→${o.to ?? ''} ${o.salaryM ?? ''}`);
}

// ───────────── Asientos ─────────────
/** Número permanente: el suyo si está libre, o uno nuevo (2-99, sin 17). */
function numberFor(s: GameState, d: Driver): number {
  const used = new Set(Object.values(s.drivers).filter(x => x.id !== d.id && x.number !== undefined && (hasSeat(s, x.id) || x.series === 'F1')).map(x => x.number));
  if (d.number !== undefined && !used.has(d.number)) return d.number;
  for (let i = 0; i < 200; i++) { const n = rndInt(s, 2, 99); if (n !== 17 && !used.has(n)) { d.number = n; return n; } }
  return d.number ?? 99;
}
/** Quién maneja el auto hoy, sin tocar al titular (lesión, suspensión). */
export function setCarDriver(s: GameState, t: Team, car: 0 | 1, id: DriverId | null): void {
  const c = t.cars[car], out = c.driverId; if (out === id) return;
  c.driverId = id; if (id) c.number = numberFor(s, s.drivers[id]!);
  notifySeatChange(s, t.id, car, out, id);
}
function detach(s: GameState, id: DriverId, except?: { team: TeamId; slot: 0 | 1 | 'reserve' }): void {
  for (const t of allTeams(s)) {
    for (const c of [0, 1] as const) if (t.drivers[c] === id && !(except?.team === t.id && except.slot === c)) { t.drivers[c] = null; if (t.cars[c].driverId === id) setCarDriver(s, t, c, null); }
    if (t.reserve === id && !(except?.team === t.id && except.slot === 'reserve')) t.reserve = null;
  }
}
/** Asigna un titular o reserva y mantiene en sincronía autos, número y serie. */
export function setSeat(s: GameState, team: TeamId, slot: 0 | 1 | 'reserve', id: DriverId | null): void {
  const t = s.teams[team]!, d = id ? s.drivers[id] : undefined;
  if (id) detach(s, id, { team, slot });
  if (slot === 'reserve') { t.reserve = id; if (d && d.series !== 'F2' && d.series !== 'F3') d.series = 'F1'; return; }
  t.drivers[slot] = id;
  if (d) { leaveJuniorSeat(s, d.id); d.series = 'F1'; delete d.seriesTeam; if (t.academy.includes(d.id)) t.academy = t.academy.filter(x => x !== d.id); }
  setCarDriver(s, t, slot, id);
}
/** Lo saca de su equipo de F2/F3 si sube a mitad de año. El asiento lo cubre juniors.ts en la próxima fecha. */
function leaveJuniorSeat(s: GameState, id: DriverId): void { for (const js of [s.juniors?.f2, s.juniors?.f3]) for (const tm of js?.teams ?? []) if (tm.drivers.includes(id)) tm.drivers = tm.drivers.filter(x => x !== id); }

export const unavailable = (d: Driver): boolean => !!d.injury || (d.banned ?? 0) > 0 || d.series === 'RETIRED';
/** Suplente para un auto: reserva, academia con superlicencia, y si no hay, el mejor piloto libre. */
export function substituteFor(s: GameState, team: TeamId, car: 0 | 1): DriverId | null {
  const t = s.teams[team]!, other = t.cars[car === 0 ? 1 : 0].driverId;
  const can = (id: DriverId | null): boolean => { const d = id ? s.drivers[id] : undefined; return !!d && id !== other && !unavailable(d) && superLicenceOk(d, s.year, s.date).ok; };
  if (can(t.drivers[car])) return t.drivers[car];
  if (can(t.reserve)) return t.reserve;
  const ac = t.academy.filter(can).sort((a, b) => overall(s.drivers[b]!) - overall(s.drivers[a]!))[0]; if (ac) return ac;
  const free = Object.values(s.drivers).filter(d => can(d.id) && !hasSeat(s, d.id) && (!d.contract || d.contract.team === team)).sort((a, b) => overall(b) - overall(a))[0]; if (free) return free.id;
  const lent = Object.values(s.drivers).filter(d => can(d.id) && !hasSeat(s, d.id)).sort((a, b) => overall(b) - overall(a))[0];
  return lent?.id ?? t.reserve ?? t.drivers[car];
}
/** Revisa todos los autos: pone suplentes donde hace falta y devuelve el auto al titular apenas puede. */
export function refreshCars(s: GameState): void {
  for (const t of allTeams(s)) for (const c of [0, 1] as const) {
    const id = t.drivers[c]; if (!id) continue;
    const d = s.drivers[id]!, now = t.cars[c].driverId;
    if (!unavailable(d)) { if (now !== id) { setCarDriver(s, t, c, id); if (t.isPlayer && now) moraleEvent(s, id, 2, 'mor.rest'); } }
    else if (now === id || !now || unavailable(s.drivers[now]!)) { const sub = substituteFor(s, t.id, c); if (sub && sub !== id) setCarDriver(s, t, c, sub); }
  }
}

// ───────────── Promesas ─────────────
export type PromiseKind = 'seat' | 'fp1' | 'equalParts' | 'topCar' | 'firstDriver';
const PK = (id: DriverId, k: PromiseKind): string => `people:prom:${id}:${k}`;
/** Promesa del jefe a un piloto. Vale hasta `byYear`; si no se cumple, cuesta moral, relación y fama en el mercado. */
export function makePromise(s: GameState, id: DriverId, kind: PromiseKind, byYear: number): void { flag(s, PK(id, kind), byYear); }
export const promises = (s: GameState, id: DriverId): { kind: PromiseKind; by: number }[] =>
  (['seat', 'fp1', 'equalParts', 'topCar', 'firstDriver'] as const).flatMap(kind => { const by = numFlag(s, PK(id, kind)); return by ? [{ kind, by }] : []; });
export function breakPromise(s: GameState, id: DriverId, kind: PromiseKind): void {
  if (!numFlag(s, PK(id, kind))) return; unflag(s, PK(id, kind));
  const d = s.drivers[id]; if (!d) return;
  moraleEvent(s, id, -16, 'mor.promiseBroken', { promesa: kind }); d.relTeam = clamp(d.relTeam - 28, -100, 100);
  const team = d.contract?.team; if (team) { const k = grudgeKey(id, team); flag(s, k, numFlag(s, k) + 12); if (team === s.playerTeam) flag(s, 'people:wordBroken', Math.min(40, numFlag(s, 'people:wordBroken') + 10)); }
}
export function keepPromise(s: GameState, id: DriverId, kind: PromiseKind): void {
  if (!numFlag(s, PK(id, kind))) return; unflag(s, PK(id, kind)); const d = s.drivers[id]; if (!d) return;
  moraleEvent(s, id, 9, 'mor.promiseKept', { promesa: kind }); d.relTeam = clamp(d.relTeam + 14, -100, 100); if (d.contract?.team === s.playerTeam) flag(s, 'people:wordBroken', Math.max(0, numFlag(s, 'people:wordBroken') - 5));
}
export const dropPromises = (s: GameState, id: DriverId): void => { for (const p of promises(s, id)) unflag(s, PK(id, p.kind)); };

// ───────────── Firmar y rescindir ─────────────
export interface DealTerms {
  salaryM: number; years: number; role: Contract['role']; forYear: number; bonusWinM?: number; bonusPodiumM?: number; bonusPointM?: number; bonusTitleM?: number;
  releaseClauseM?: number; exitBelowPos?: number; optionYear?: boolean; signOnM?: number; buyoutM?: number; sponsorM?: number; loanFrom?: TeamId;
}
const PAY = (id: DriverId): string => `biz.payDriver.${id}`;
/** Ejecuta un acuerdo de piloto (jugador o IA). El que llega para este año ocupa su lugar en el acto. */
export function signDriver(s: GameState, team: TeamId, id: DriverId, x: DealTerms): Contract {
  const d = s.drivers[id]!, t = s.teams[team]!, prev = d.contract, renew = prev?.team === team;
  const c: Contract = {
    team, from: x.forYear, until: x.forYear + Math.max(1, x.years) - 1, salaryM: x.salaryM, role: x.role, signedOn: s.date,
    ...(x.bonusWinM ? { bonusWinM: x.bonusWinM } : {}), ...(x.bonusPodiumM ? { bonusPodiumM: x.bonusPodiumM } : {}), ...(x.bonusPointM ? { bonusPointM: x.bonusPointM } : {}), ...(x.bonusTitleM ? { bonusTitleM: x.bonusTitleM } : {}),
    ...(x.releaseClauseM ? { releaseClauseM: x.releaseClauseM } : {}), ...(x.exitBelowPos ? { exitBelowPos: x.exitBelowPos } : {}), ...(x.optionYear ? { optionYear: true } : {}), ...(x.loanFrom ? { loanFrom: x.loanFrom } : {}),
  };
  if (x.signOnM) addLedger(s, team, 'salDrivers', -x.signOnM, { inCap: false, noteKey: 'led.signOn', vars: { piloto: fullName(d) } });
  if (x.buyoutM && prev && !renew) { addLedger(s, team, 'salDrivers', -x.buyoutM, { inCap: false, noteKey: 'led.buyout', vars: { piloto: fullName(d) } }); addLedger(s, prev.team, 'driverSales', x.buyoutM, { noteKey: 'led.buyoutIn', vars: { piloto: fullName(d) } }); }
  if (x.sponsorM) flag(s, `people:payNext:${id}`, x.sponsorM); else unflag(s, `people:payNext:${id}`);
  if (x.forYear > s.year) d.nextContract = c; else activate(s, d, c);
  if (d.series === 'RETIRED') { d.series = 'FREE'; d.retireIntent = Math.min(d.retireIntent, 45); logMove(s, id, 'comeback', { to: team, salaryM: x.salaryM }); }
  else if (x.role !== 'academy') logMove(s, id, renew ? 'renew' : x.loanFrom ? 'loan' : 'sign', { ...(prev ? { from: prev.team } : {}), to: team, salaryM: x.salaryM });
  if (renew) { moraleEvent(s, id, 6, 'mor.contractSigned'); d.relTeam = clamp(d.relTeam + 8, -100, 100); }
  else if (prev && isRaceRole(prev.role) && x.forYear > s.year) { d.relTeam = clamp(d.relTeam - 10, -100, 100); if (isRaceRole(c.role)) relTeamsDelta(s, team, prev.team, prev.until >= x.forYear ? -6 : -1); }
  unflag(s, `people:exit:${id}`);
  // el resto de los pilotos del equipo toma nota
  if (!renew && isRaceRole(c.role)) for (const m of t.drivers) if (m && m !== id) {
    const md = s.drivers[m]!, keeps = !!contractIn(md, x.forYear), gap = overall(d) - overall(md);
    if (!keeps && signedCount(s, team, x.forYear) >= 2) moraleEvent(s, m, -9, 'mor.rumorReplace'); else if (keeps && gap > 3 && (has(md, 'egoist') || md.wants.roleFirst)) moraleEvent(s, m, -6, 'mor.teammateSigned', { companero: d.last });
    if (keeps && x.salaryM > (contractIn(md, x.forYear)?.salaryM ?? 0) * 1.35 && gap < 1) moraleEvent(s, m, -5, 'mor.salaryGap', { companero: d.last });
  }
  return c;
}
export const signedCount = (s: GameState, team: TeamId, year: number): number => Object.values(s.drivers).filter(d => { const c = contractIn(d, year); return c?.team === team && isRaceRole(c.role) && d.series !== 'RETIRED'; }).length;

function activate(s: GameState, d: Driver, c: Contract): void {
  const old = d.contract; if (old && old.team !== c.team) { dropPromises(s, d.id); d.relTeam = clamp(d.academy === c.team ? 25 : 12, -100, 100); }
  if (d.nextContract === c || (d.nextContract && d.nextContract.from <= c.from)) delete d.nextContract;
  d.contract = c; const t = s.teams[c.team]!, pay = numFlag(s, `people:payNext:${d.id}`);
  if (pay) { flag(s, PAY(d.id), pay); unflag(s, `people:payNext:${d.id}`); } else if (!old || old.team !== c.team) unflag(s, PAY(d.id));
  if (c.role === 'academy') { if (!t.academy.includes(d.id)) t.academy.push(d.id); d.academy = c.team; return; }
  if (c.role === 'reserve') { if (t.reserve !== d.id) setSeat(s, c.team, 'reserve', d.id); return; }
  if (t.drivers.includes(d.id)) return;
  const free = t.drivers[0] === null ? 0 : t.drivers[1] === null ? 1 : null; if (free !== null) setSeat(s, c.team, free, d.id);
}

/** Indemnización: lo que falta del año más la mitad de los años siguientes, con piso. */
export function releaseCost(s: GameState, d: Driver): number {
  const c = d.contract; if (!c) return 0;
  const rest = clamp(diffDays(s.date, `${s.year}-12-31`) / 365, 0, 1);
  return Math.max(0.05, Math.round((c.salaryM * rest + c.salaryM * 0.5 * Math.max(0, c.until - s.year)) * 100) / 100);
}
/** Rescisión. Sirve para el jugador y para la IA. */
export function releaseDriverCore(s: GameState, id: DriverId, o: { cost?: number; quiet?: boolean } = {}): number {
  const d = s.drivers[id]!, c = d.contract; if (!c) return 0;
  const t = s.teams[c.team]!, cost = o.cost ?? releaseCost(s, d), wasRacing = t.drivers.includes(id), slot = t.drivers.indexOf(id) as 0 | 1 | -1;
  if (cost) addLedger(s, t.id, 'salDrivers', -cost, { inCap: false, noteKey: 'led.release', vars: { piloto: fullName(d) } });
  delete d.contract; unflag(s, PAY(id)); dropPromises(s, id); unflag(s, `people:exit:${id}`);
  t.academy = t.academy.filter(x => x !== id); if (d.academy === t.id) delete d.academy;
  if (t.reserve === id) t.reserve = null;
  if (d.series === 'F1') d.series = 'FREE';
  flag(s, grudgeKey(id, t.id), 30); d.relTeam = -30; d.morale = clamp(d.morale - 18, 0, 100); d.confidence = clamp(d.confidence - 12, 0, 100);
  logMove(s, id, 'release', { from: t.id });
  if (wasRacing && slot >= 0) {
    // sube el suplente natural; nunca queda un auto sin piloto
    const car = slot as 0 | 1; t.drivers[car] = null; if (t.cars[car].driverId === id) t.cars[car].driverId = null;
    const sub = substituteFor(s, t.id, car); if (sub) promoteTo(s, t.id, car, sub);
    for (const m of t.drivers) if (m && m !== sub) moraleEvent(s, m, has(s.drivers[m]!, 'teamPlayer') ? -5 : s.drivers[m]!.relMate < -30 ? 3 : -2, 'mor.staffLeft', { companero: d.last });
    boardEvent(s, t.id, cost > 10 ? -4 : -1.5, 'board.crashCosts'); t.fanbase = clamp(t.fanbase - d.marketability / 60, 0, 100);
  }
  return cost;
}
/** Sube un piloto a titular ya mismo, con contrato de este año si no lo tenía. */
export function promoteTo(s: GameState, team: TeamId, car: 0 | 1, id: DriverId): void {
  const d = s.drivers[id]!, idx = priceIndex(s.year), base = roundSalary(Math.max(0.5 * idx, Math.min(marketSalary(s, d), 6 * idx)));
  if (d.contract && d.contract.team === team) { d.contract.role = 'equal'; d.contract.salaryM = Math.max(d.contract.salaryM, Math.min(base, 1.5)); }
  else d.contract = { team, from: s.year, until: s.year, salaryM: base, role: 'equal', signedOn: s.date };
  if (s.teams[team]!.reserve === id) s.teams[team]!.reserve = null;
  setSeat(s, team, car, id); keepPromise(s, id, 'seat'); moraleEvent(s, id, 12, 'mor.contractSigned'); logMove(s, id, 'promote', { to: team, salaryM: d.contract.salaryM });
}

// ───────────── Acciones del jugador ─────────────
const mine = (s: GameState, id: DriverId): Driver | null => { const d = s.drivers[id]; return d?.contract?.team === s.playerTeam ? d : null; };
export function releaseDriver(s: GameState, id: DriverId): ActionResult<{ costM: number }> {
  const d = mine(s, id); if (!d) return fail('Ese piloto no tiene contrato con tu equipo');
  const t = player(s); if (s.weekend && s.weekend.stage !== 'done' && t.drivers.includes(id)) return fail('No podés rescindir en pleno fin de semana de carrera');
  const cost = releaseCost(s, d); if (cost > t.finance.cashM + 5) return fail(`La indemnización es de US$ ${cost.toFixed(1).replace('.', ',')} M y no hay caja para pagarla`);
  releaseDriverCore(s, id, { cost }); return ok({ costM: cost });
}
export function swapDrivers(s: GameState, out: DriverId, inn: DriverId): ActionResult {
  const t = player(s), a = t.drivers.indexOf(out), d = s.drivers[inn], o = s.drivers[out];
  if (a < 0 || !o) return fail('El que sale no es titular de tu equipo'); if (!d) return fail('No encuentro a ese piloto');
  if (t.drivers.includes(inn)) return fail('Los dos ya son titulares');
  if (d.contract?.team !== t.id) return fail(`${d.last} no tiene contrato con vos: primero negociá`);
  if (unavailable(d)) return fail(`${d.last} no está en condiciones de correr`);
  const sl = superLicenceOk(d, s.year, s.date); if (!sl.ok) return fail(`${d.last} no puede correr en F1. ${sl.reason}`);
  if (s.weekend && s.weekend.stage !== 'done' && s.weekend.done.some(k => k === 'Q' || k === 'SQ')) return fail('Después de la clasificación ya no se puede cambiar de piloto');
  const car = a as 0 | 1; if (t.reserve === inn) t.reserve = null; t.drivers[car] = null;
  const role = o.contract!.role; if (role === 'first') { breakPromise(s, out, 'firstDriver'); flag(s, grudgeKey(out, t.id), 15); }
  o.contract!.role = 'reserve'; promoteTo(s, t.id, car, inn); if (t.reserve === null) setSeat(s, t.id, 'reserve', out);
  moraleEvent(s, out, -26, 'mor.benched', { companero: d.last }); o.relTeam = clamp(o.relTeam - 30, -100, 100); o.confidence = clamp(o.confidence - 15, 0, 100);
  logMove(s, out, 'swap', { from: t.id, to: t.id }); boardEvent(s, t.id, -1, 'board.starLost'); return ok();
}
export function setDriverStatus(s: GameState, first: DriverId | null): ActionResult {
  const t = player(s); if (first && !t.drivers.includes(first)) return fail('Tiene que ser uno de tus titulares');
  const cur = t.drivers.find(x => x && s.drivers[x]!.contract?.role === 'first') ?? null; if (cur === first && (first || t.teamOrders !== 'firstDriver')) return fail('Ya está así');
  for (const id of t.drivers) if (id) {
    const d = s.drivers[id]!, c = d.contract; if (!c) continue; const was = c.role;
    if (was === 'first' && id !== first) { breakPromise(s, id, 'firstDriver'); if (!numFlag(s, grudgeKey(id, t.id))) flag(s, grudgeKey(id, t.id), 8); }
    c.role = first === null ? 'equal' : id === first ? 'first' : 'second';
    if (c.role === was) continue;
    const ego = has(d, 'egoist') || d.wants.roleFirst;
    if (c.role === 'first') { moraleEvent(s, id, 8, 'mor.statusFirst'); keepPromise(s, id, 'firstDriver'); d.relTeam = clamp(d.relTeam + 6, -100, 100); }
    else if (c.role === 'second') { moraleEvent(s, id, ego ? -16 : has(d, 'teamPlayer') ? -4 : -9, 'mor.statusSecond'); d.relMate = clamp(d.relMate - (ego ? 15 : 7), -100, 100); d.relTeam = clamp(d.relTeam - 6, -100, 100); }
    else moraleEvent(s, id, was === 'first' ? -9 : 5, 'mor.statusEqual');
  }
  t.teamOrders = first ? 'firstDriver' : 'none'; return ok();
}

// ───────────── Fin de año ─────────────
/** 1 de enero: vencen contratos, arrancan los nuevos y todos los autos quedan con piloto. */
export function rollContracts(s: GameState): void {
  const y = s.year;
  for (const d of Object.values(s.drivers)) {
    if (d.series === 'RETIRED') { delete d.contract; delete d.nextContract; continue; }
    const n = d.nextContract && d.nextContract.from <= y ? d.nextContract : undefined, old = d.contract;
    if (n || (old && old.until < y)) {
      if (old) { const t = s.teams[old.team]; if (t && n?.team !== old.team) { t.academy = t.academy.filter(x => x !== d.id); if (d.academy === old.team && old.role === 'academy') delete d.academy; dropPromises(s, d.id); } unflag(s, PAY(d.id)); }
      if (n) { d.contract = n; delete d.nextContract; const pay = numFlag(s, `people:payNext:${d.id}`); if (pay) { flag(s, PAY(d.id), pay); unflag(s, `people:payNext:${d.id}`); } if (old?.team !== n.team) d.relTeam = d.academy === n.team ? 28 : 12; }
      else if (old?.loanFrom && s.teams[old.loanFrom] && y <= numFlag(s, `people:loanUntil:${d.id}`)) d.contract = { team: old.loanFrom, from: y, until: numFlag(s, `people:loanUntil:${d.id}`), salaryM: old.salaryM, role: 'reserve', signedOn: s.date };
      else delete d.contract;
    }
    unflag(s, `people:exit:${d.id}`);
  }
  for (const t of allTeams(s)) {
    const race = Object.values(s.drivers).filter(d => d.contract?.team === t.id && isRaceRole(d.contract.role)).sort((a, b) => b.contract!.salaryM - a.contract!.salaryM || overall(b) - overall(a));
    for (const extra of race.slice(2)) extra.contract!.role = 'reserve'; // no debería pasar; por seguridad
    const keep = race.slice(0, 2).map(d => d.id), seats: [DriverId | null, DriverId | null] = [null, null];
    for (const c of [0, 1] as const) if (t.drivers[c] && keep.includes(t.drivers[c]!)) seats[c] = t.drivers[c];
    for (const id of keep) if (!seats.includes(id)) seats[seats[0] === null ? 0 : 1] = id;
    for (const c of [0, 1] as const) { const o = t.drivers[c]; if (o && !seats.includes(o)) { t.drivers[c] = null; const od = s.drivers[o]!; if (od.contract?.team !== t.id && od.series === 'F1') od.series = 'FREE'; } }
    const res = t.reserve ? s.drivers[t.reserve] : undefined; if (res && res.contract?.team !== t.id) { t.reserve = null; if (res.series === 'F1' && !hasSeat(s, res.id)) res.series = 'FREE'; }
    t.drivers = [null, null]; for (const c of [0, 1] as const) t.cars[c].driverId = null;
    flag(s, `people:tmp:${t.id}`, seats.map(x => x ?? '').join('|'));
  }
  for (const t of allTeams(s)) { const [a, b] = String(flag(s, `people:tmp:${t.id}`)).split('|'); unflag(s, `people:tmp:${t.id}`); if (a) setSeat(s, t.id, 0, a); if (b) setSeat(s, t.id, 1, b); }
  for (const d of Object.values(s.drivers)) if (d.contract && isRaceRole(d.contract.role) && !hasSeat(s, d.id)) d.contract.role = 'reserve';
  fillSeats(s);
  for (const t of allTeams(s)) { if (!t.reserve) { const r = Object.values(s.drivers).find(d => d.contract?.team === t.id && d.contract.role === 'reserve' && !hasSeat(s, d.id)); if (r) setSeat(s, t.id, 'reserve', r.id); } }
  // el que se quedó sin nada pasa a libre
  for (const d of Object.values(s.drivers)) if (d.series === 'F1' && !hasSeat(s, d.id) && d.contract?.role !== 'reserve') d.series = 'FREE';
}
/** Ningún auto sin titular: la IA toma lo mejor disponible; al jugador se lo resuelve el directorio y se lo avisa. */
export function fillSeats(s: GameState): void {
  const order = allTeams(s).slice().sort((a, b) => b.reputation - a.reputation);
  for (const t of order) for (const c of [0, 1] as const) {
    if (t.drivers[c]) continue;
    const d = bestAvailable(s, t.id, s.year); if (!d) continue;
    const role = 'equal' as const, sal = roundSalary(marketSalary(s, d) * (t.isPlayer ? 1.1 : 0.9));
    d.contract = { team: t.id, from: s.year, until: s.year + (t.isPlayer ? 0 : ageAt(d.birth, s.date) < 26 ? 1 : 0), salaryM: sal, role, signedOn: s.date };
    if (d.series === 'RETIRED') d.series = 'FREE';
    setSeat(s, t.id, c, d.id); logMove(s, d.id, 'sign', { to: t.id, salaryM: sal });
    if (t.isPlayer) {
      boardEvent(s, t.id, -8, 'board.promiseBroken');
      addInbox(s, { kind: 'board', from: 'Secretaría del directorio', fromRole: 'Directorio', urgent: true, subject: `Contratamos a ${fullName(d)}`, link: { screen: 'drivers', id: d.id },
        body: `Llegaste al 1 de enero con una butaca vacía y la inscripción ante la FIA vencía hoy. El directorio firmó con ${fullName(d)} por un año, a US$ ${sal.toFixed(1).replace('.', ',')} M.\n\nLa próxima vez resolvelo antes: a nadie en la mesa le gustó enterarse así.` });
    }
  }
}
export { hasSeat };
