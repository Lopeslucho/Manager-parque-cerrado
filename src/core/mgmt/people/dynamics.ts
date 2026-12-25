/** Convivencia: reglas internas entre compañeros (M3), confianza del muro (I3), quién sube al podio (M10) y el tablero de asientos (M2). */
import type { ActionResult, Driver, DriverId, GameState, HouseRules, SessionCarResult, SessionResult, StaffId, Team, TeamId } from '../../types';
import { CIRCUIT_BY_ID } from '../../data';
import { addDays, diffDays, monthOf } from '../../util/dates';
import { clamp } from '../../util/math';
import { chance, hashSeed } from '../../util/rng';
import { addInbox, addMoment, allTeams, driverStanding, fail, flag, logDecision, moraleEvent, numFlag, ok, player, staffOf } from '../common';
import { contractIn, has, isRaceRole, signedFor } from './model';
import { evalOf, relMateBoth } from './drivers';
import { engineerFor } from './staff';
import { fullName } from './seats';

const clampUnity = (s: GameState, d: number): void => { s.climate.unity = clamp(s.climate.unity + d, 0, 100); };
const ego = (d: Driver): number => (has(d, 'egoist') ? 1.6 : has(d, 'teamPlayer') ? 0.6 : 1) * (d.wants.roleFirst ? 1.2 : 1);

// ───────────── M3 Reglas internas ─────────────
type RuleKey = 'pitPriority' | 'swapBackAfterBadStop' | 'racing' | 'newParts';
export type RuleSet = Pick<HouseRules, RuleKey>;
export const RULE_TEXT: Record<RuleKey, Record<string, string>> = {
  pitPriority: { ahead: 'Para primero el que va adelante', first: 'Para primero el primer piloto', alternate: 'La prioridad de boxes se alterna carrera a carrera' },
  swapBackAfterBadStop: { true: 'Si una parada mala cambia el orden, se devuelve el puesto', false: 'Lo que pasa en boxes, queda: no se devuelven puestos' },
  racing: { free: 'Pelean libremente', noContact: 'Pelean, pero sin tocarse', holdAfterStops: 'Después de la última parada se mantienen posiciones' },
  newParts: { ahead: 'Estrena piezas el que va mejor en el campeonato', first: 'Estrena piezas el primer piloto', alternate: 'Las piezas nuevas se alternan' },
};
const started = (s: GameState): boolean => s.season.rounds.some(r => r.status === 'done' || r.status === 'live');
const firstOf = (s: GameState, t: Team): DriverId | null => t.drivers.find(x => x && s.drivers[x]?.contract?.role === 'first') ?? null;
/** Firmar o cambiar las reglas. En pretemporada no cuesta nada; con el año empezado, los pilotos lo toman como cambiar el arco de lugar. */
export function setHouseRules(s: GameState, r: RuleSet): ActionResult {
  const t = player(s), old = t.houseRules; if (s.manager.unemployed) return fail('Hoy no dirigís ningún equipo'); for (const k of ['pitPriority', 'racing', 'newParts'] as const) if (!(String(r[k]) in RULE_TEXT[k])) return fail('Esa regla no existe');
  if ((r.pitPriority === 'first' || r.newParts === 'first') && !firstOf(s, t)) return fail('Esa regla necesita un primer piloto. Definí el estatus antes'); if (s.weekend && s.weekend.stage !== 'done') return fail('No se cambian las reglas en pleno fin de semana');
  const changed = old ? (['pitPriority', 'swapBackAfterBadStop', 'racing', 'newParts'] as const).filter(k => old[k] !== r[k]) : []; if (old && !changed.length) return fail('Esas reglas ya están vigentes');
  const late = !!old && started(s); t.houseRules = { signedOn: s.date, pitPriority: r.pitPriority, swapBackAfterBadStop: !!r.swapBackAfterBadStop, racing: r.racing, newParts: r.newParts, broken: late ? old.broken : [] };
  const first = firstOf(s, t), bias = (r.pitPriority === 'first' ? 1 : 0) + (r.newParts === 'first' ? 1 : 0);
  for (const id of t.drivers) if (id) { const d = s.drivers[id]!; if (late) { moraleEvent(s, id, -2.5 * changed.length * ego(d), 'mor.rulesChanged'); d.relTeam = clamp(d.relTeam - 3 * changed.length, -100, 100); } if (bias && id !== first) moraleEvent(s, id, -3 * bias * ego(d), 'mor.statusSecond'); else if (!late) moraleEvent(s, id, 2, 'mor.rulesSigned'); }
  if (late) clampUnity(s, -2 * changed.length); else clampUnity(s, 2);
  logDecision(s, { kind: 'other', summaryKey: 'dec.houseRules', vars: { reglas: changed.length || 4 }, expected: { metric: 'people:rulesKept', value: 100, lo: 75, hi: 100 }, reviewOn: `${s.year}-12-15` }); return ok();
}
/** Romper una regla firmada cuesta más que no haberla tenido. `by` = equipo si fue decisión del muro o del jefe; si no, el piloto. */
export function breakRule(s: GameState, team: TeamId, rule: RuleKey, victim: DriverId | null, by: string): void {
  const t = s.teams[team]!, h = t.houseRules, v = victim ? s.drivers[victim] : undefined; if (!h) return; h.broken.push({ date: s.date, rule, by }); if (h.broken.length > 20) h.broken.shift(); const boss = by === team, n = h.broken.length, text = RULE_TEXT[rule][String(h[rule])] ?? '';
  if (v) { moraleEvent(s, v.id, -(boss ? 7 + Math.min(n, 4) : 4) * ego(v), 'mor.ruleBroken', { regla: text }); if (boss) v.relTeam = clamp(v.relTeam - 9 * ego(v), -100, 100); const m = t.drivers.find(x => x && x !== v.id); if (m) relMateBoth(s, v.id, m, boss ? -5 : -10); }
  if (!t.isPlayer) return; clampUnity(s, boss ? -5 : -3); if (boss) flag(s, 'people:wordBroken', clamp(numFlag(s, 'people:wordBroken') + 4, 0, 40)); addMoment(s, 6, 'mom.ruleBroken', { regla: text, ...(v ? { piloto: v.last } : {}) });
  if (boss && v) addInbox(s, { kind: 'driver', from: fullName(v), fromRole: 'Piloto', subject: 'Habíamos firmado otra cosa', link: { screen: 'drivers', id: v.id }, body: `En pretemporada acordamos esto: «${text}». Hoy no se cumplió y el perjudicado fui yo.\n\nSi las reglas valen a veces, prefiero que me lo digas y cada uno corre para sí mismo.` });
  else if (v && s.drivers[by]) { const o = s.drivers[by]!; addInbox(s, { kind: 'decision', from: s.staff[staffOf(s, team, 'sportingDirector')?.id ?? '']?.name ?? 'Dirección deportiva', fromRole: 'Dirección deportiva', urgent: true, subject: `${o.last} no respetó el acuerdo`, link: { screen: 'drivers', id: o.id }, expires: addDays(s.date, 4), defaultChoice: 'ignore', body: `La regla decía «${text}» y ${fullName(o)} no la cumplió. ${v.last} está furioso y todo el garaje espera ver qué hacés.`, choices: [{ id: 'fine', label: 'Sancionarlo puertas adentro', hint: `${v.last} se siente respaldado; ${o.last} no te lo va a agradecer`, action: `people:rule:fine:${o.id}:${v.id}` }, { id: 'talk', label: 'Sentar a los dos a hablar', hint: 'Baja la temperatura si la relación contigo es buena', action: `people:rule:talk:${o.id}:${v.id}` }, { id: 'ignore', label: 'Dejarlo pasar', hint: 'La regla pierde valor', action: `people:rule:ignore:${o.id}:${v.id}` }] }); }
}
export function ruleVerdict(s: GameState, how: string, offender: DriverId, victim: DriverId): void {
  const o = s.drivers[offender], v = s.drivers[victim]; if (!o || !v) return;
  if (how === 'fine') { moraleEvent(s, o.id, -7 * ego(o), 'mor.talkBad'); o.relTeam = clamp(o.relTeam - 8 * ego(o), -100, 100); moraleEvent(s, v.id, 5, 'mor.bossBacked'); v.relTeam = clamp(v.relTeam + 6, -100, 100); clampUnity(s, 2); }
  else if (how === 'talk') { const good = chance(s, clamp(0.45 + (o.relTeam + v.relTeam) / 300 + (s.manager.skills.motivation - 50) / 160, 0.1, 0.95)); relMateBoth(s, o.id, v.id, good ? 9 : -4); moraleEvent(s, v.id, good ? 2 : -2, good ? 'mor.bossBacked' : 'mor.talkBad'); clampUnity(s, good ? 3 : -1); }
  else { moraleEvent(s, v.id, -5 * ego(v), 'mor.ruleBroken'); v.relTeam = clamp(v.relTeam - 7, -100, 100); clampUnity(s, -3); }
}
const lastStop = (c: SessionCarResult): number => (c.stints.length > 1 ? c.stints[c.stints.length - 1]!.from : 0);
const posAt = (c: SessionCarResult, lap: number): number => c.positions[clamp(lap, 0, c.positions.length - 1)] ?? 99;
/** Lee la carrera y marca qué regla se rompió. Vale igual para los equipos de la IA. */
export function rulesSession(s: GameState, r: SessionResult): void {
  if (r.kind !== 'RACE') return; const all = r.classification.flatMap(c => c.pitTimes).filter(x => x > 0).sort((a, b) => a - b), med = all[all.length >> 1] ?? 0;
  for (const t of allTeams(s)) {
    const h = t.houseRules, [a, b] = r.classification.filter(c => c.teamId === t.id); if (!h || !a || !b) continue; const ordered = r.events.some(e => (e.type === 'teamOrderObeyed' || e.type === 'teamOrderRefused') && (e.car === a.idx || e.car === b.idx)), hit = (type: string) => r.events.filter(e => e.type === type && ((e.car === a.idx && e.other === b.idx) || (e.car === b.idx && e.other === a.idx)));
    const of = (idx: number | undefined): SessionCarResult => (idx === a.idx ? a : b), other = (c: SessionCarResult): SessionCarResult => (c === a ? b : a);
    if (h.racing !== 'free') { const e = hit('contact')[0] ?? hit('crash')[0]; if (e) { breakRule(s, t.id, 'racing', other(of(e.car)).driverId, of(e.car).driverId); continue; } }
    if (h.racing === 'holdAfterStops' && !ordered) { const e = hit('overtake').filter(x => x.lap > Math.max(lastStop(a), lastStop(b)) + 1 && lastStop(a) > 0 && lastStop(b) > 0).pop(); if (e) { breakRule(s, t.id, 'racing', other(of(e.car)).driverId, of(e.car).driverId); continue; } }
    if (a.status !== 'finished' || b.status !== 'finished' || a.stints.length < 2 || b.stints.length < 2) continue;
    const sa = a.stints[0]!.to, sb = b.stints[0]!.to, ref = Math.min(sa, sb) - 1; if (ref < 2 || Math.abs(sa - sb) > 6) continue; const lead = posAt(a, ref) < posAt(b, ref) ? a : b, back = other(lead), after = Math.max(sa, sb) + 2, lost = posAt(back, after) < posAt(lead, after); if (!lost) continue;
    const bad = lead.pitTimes[0] !== undefined && med > 0 && lead.pitTimes[0] > med + 2.4;
    if (bad) { if (h.swapBackAfterBadStop && back.pos < lead.pos && lead.pos - back.pos <= 2 && Math.abs(lead.gap - back.gap) < 12 && !ordered) breakRule(s, t.id, 'swapBackAfterBadStop', lead.driverId, t.id); continue; }
    const should = h.pitPriority === 'first' ? firstOf(s, t) : h.pitPriority === 'alternate' ? t.drivers[r.round % 2 as 0 | 1] : lead.driverId; if (should === lead.driverId && back.stints[0]!.to < lead.stints[0]!.to) breakRule(s, t.id, 'pitPriority', lead.driverId, t.id);
  }
}
/** Pieza nueva para uno solo: ¿era lo pactado? Devuelve cuánto duele al que no la recibió (1 = sin acuerdo previo). */
export function newPartRule(s: GameState, t: Team, up: DriverId, down: DriverId, fresh: boolean): number {
  const h = t.houseRules; if (!h) return 1; const a = driverStanding(s, up)?.points ?? 0, b = driverStanding(s, down)?.points ?? 0, last = s.flags[`people:lastPart:${t.id}`];
  const okRule = h.newParts === 'first' ? firstOf(s, t) !== down : h.newParts === 'alternate' ? last !== up : a >= b; if (fresh) flag(s, `people:lastPart:${t.id}`, up); if (!okRule && fresh) breakRule(s, t.id, 'newParts', down, t.id); return okRule ? 0.35 : 1;
}
/** Los equipos de la IA también firman lo suyo; al jugador se le recuerda. */
export function rulesPreseason(s: GameState): void {
  for (const t of allTeams(s)) {
    if (t.houseRules) t.houseRules.broken = []; if (t.isPlayer) continue; const f = firstOf(s, t), x = (hashSeed(s.seed, t.id, s.year) >>> 0) % 3;
    t.houseRules = { signedOn: s.date, pitPriority: f ? 'first' : 'ahead', swapBackAfterBadStop: x === 0, racing: t.aiProfile.risk > 0.6 ? 'free' : x === 1 ? 'holdAfterStops' : 'noContact', newParts: f ? 'first' : x === 2 ? 'alternate' : 'ahead', broken: [] };
  }
}
export function rulesMail(s: GameState): void {
  if (s.manager.unemployed || numFlag(s, 'people:rulesMail') === s.year || started(s) || monthOf(s.date) !== 2) return; flag(s, 'people:rulesMail', s.year); const t = player(s), h = t.houseRules, [a, b] = t.drivers.map(x => (x ? s.drivers[x]!.last : '')); 
  addInbox(s, { kind: 'info', from: staffOf(s, t.id, 'sportingDirector')?.name ?? 'Dirección deportiva', fromRole: 'Dirección deportiva', subject: 'Las reglas entre compañeros, antes de la primera carrera', link: { screen: 'drivers' }, body: `${h ? 'Las reglas del año pasado siguen vigentes, pero este es el momento de tocarlas sin que nadie se moleste' : 'Todavía no hay reglas firmadas'}. Conviene que ${a} y ${b} sepan antes de Melbourne quién para primero, qué pasa si una parada mala cambia el orden, hasta dónde pueden pelear y quién estrena las piezas.\n\nUna vez firmadas, hay que cumplirlas: romperlas cuesta más que no tenerlas.` });
}

// ───────────── I3 Confianza del muro ─────────────
/** 0 = consejos normales; 1 = tarde y con rangos anchos. */
export const wallDistrust = (s: GameState, team: TeamId): number => clamp((45 - (s.teams[team]?.wall?.authority ?? 60)) / 45, 0, 1);
/** El jefe eligió distinto de lo recomendado. right: ¿salió bien? null = no cambió nada. */
export function recordOverride(s: GameState, right: boolean | null, round = s.weekend?.round ?? 0): void {
  const t = player(s), w = t.wall, st = staffOf(s, t.id, 'headStrategy'); w.overrides.push({ date: s.date, round, right }); if (w.overrides.length > 24) w.overrides.shift(); w.authority = clamp(w.authority + (right === null ? -1 : right ? 6 : -7), 0, 100); if (st) st.morale = clamp(st.morale + (right === null ? -1 : right ? 0 : -5), 0, 100);
  const l = w.overrides.slice(-6), miss = l.filter(x => x.right === false).length; if (right === false && miss >= 3 && numFlag(s, 'people:wallLow') !== s.year * 100 + round) {
    flag(s, 'people:wallLow', s.year * 100 + round); w.authority = clamp(w.authority - 10, 0, 100); clampUnity(s, -4);
    addInbox(s, { kind: 'staff', from: st?.name ?? 'Jefatura de estrategia', fromRole: 'Estrategia', urgent: true, subject: 'Si no nos escuchás, dejame saberlo', link: { screen: 'staff', ...(st ? { id: st.id } : {}) }, body: `De las últimas ${l.length} veces que cambiaste lo que recomendamos, ${miss} salieron mal. Vos tenés la última palabra y nadie lo discute.\n\nPero el muro empezó a dudar: antes de hablar, cada uno piensa si vale la pena. Las recomendaciones van a llegar más tarde y con menos precisión hasta que esto se recomponga.` });
  }
}
/** Decisiones resueltas en vivo: el motor emite `type:'decision'` con data {choice, recommended, right?}. Si no dice cómo salió, se mira el puesto final. */
export function wallSession(s: GameState, r: SessionResult): void {
  if (s.manager.unemployed || (r.kind !== 'RACE' && r.kind !== 'SPRINT')) return;
  for (const e of r.events) {
    const x = e.data; if (e.type !== 'decision' || !x || typeof x.choice !== 'string' || typeof x.recommended !== 'string' || x.choice === x.recommended || x.by === 'engineer') continue; const c = r.classification.find(q => q.idx === e.car); if (!c || c.teamId !== s.playerTeam) continue;
    const was = posAt(c, e.lap), out = c.dnfKind === 'mechanical' || c.dnfKind === 'puncture'; recordOverride(s, typeof x.right === 'boolean' ? x.right : out ? null : c.pos < was ? true : c.pos > was ? false : null, r.round);
  }
  if (r.kind === 'RACE') blameMail(s, r);
}
export function wallWeek(s: GameState): void { for (const t of allTeams(s)) if (t.wall) t.wall.authority += (60 - t.wall.authority) * 0.025; }
/** Un error de boxes costó puestos: el jefe decide qué cara pone el equipo hacia afuera. */
function blameMail(s: GameState, r: SessionResult): void {
  const all = r.classification.flatMap(c => c.pitTimes).sort((a, b) => a - b), med = all[all.length >> 1] ?? 0, c = r.classification.find(x => x.teamId === s.playerTeam && x.pitTimes.some(p => p > med + 5)); if (!c || !med || !chance(s, 0.65)) return; const d = s.drivers[c.driverId]!, worst = Math.max(...c.pitTimes);
  addInbox(s, { kind: 'decision', from: 'Jefatura de prensa', fromRole: 'Comunicación', subject: `Preguntan por la parada de ${d.last}`, expires: addDays(s.date, 2), defaultChoice: 'quiet', link: { screen: 'pit' }, body: `La parada de ${Math.round(worst - med)} segundos de más está en todos lados. ${c.pos <= 12 ? `${d.last} terminó ${c.pos}.º y los` : 'Los'} mecánicos no levantan la cabeza. ¿Qué decimos?`, choices: [{ id: 'back', label: 'Respaldarlos en público: ganamos y perdemos juntos', hint: 'Une al equipo; el piloto quizá esperaba otra cosa', action: `people:backCrew:${d.id}` }, { id: 'truth', label: 'Fue un error nuestro y lo vamos a corregir', hint: 'Cae bien afuera; el piloto se siente escuchado', action: `people:ownCrew:${d.id}` }, { id: 'quiet', label: 'No decir nada', hint: 'La nota sale igual' }] });
}
export function backCrew(s: GameState, driver: DriverId): void { const t = player(s), p = staffOf(s, t.id, 'pitCrewChief'); clampUnity(s, 4); t.wall.authority = clamp(t.wall.authority + 3, 0, 100); if (p) p.morale = clamp(p.morale + 8, 0, 100); t.pit.consistency = clamp(t.pit.consistency + 0.8, 0, 98); const d = s.drivers[driver]; if (d && !has(d, 'teamPlayer')) moraleEvent(s, driver, -1.5 * ego(d), 'mor.pitError'); }
export function ownCrew(s: GameState, driver: DriverId): void { const p = staffOf(s, s.playerTeam, 'pitCrewChief'); if (p) p.morale = clamp(p.morale - 3, 0, 100); clampUnity(s, -1); s.manager.reputation = clamp(s.manager.reputation + 0.5, 0, 100); moraleEvent(s, driver, 2.5, 'mor.bossBacked'); }

// ───────────── M10 Quién sube al podio ─────────────
/** Recibe el trofeo del equipo. No lo olvida: moral, lealtad y una foto para siempre. */
export function podiumGuest(s: GameState, id: StaffId, r?: SessionResult): boolean {
  const p = s.staff[id]; if (!p || p.team !== s.playerTeam) return false; const n = numFlag(s, `people:podium:${id}`); flag(s, `people:podium:${id}`, n + 1); p.morale = clamp(p.morale + (n ? 6 : 16), 0, 100); if (!n && !p.traits.includes('loyal') && chance(s, 0.5)) p.traits.push('loyal');
  addMoment(s, n ? 5 : 7, 'mom.podiumGuest', { staff: p.name, gp: r ? CIRCUIT_BY_ID[r.circuit]?.shortName ?? r.circuit : '' }, r?.round); clampUnity(s, 1.5); return true;
}
export function podiumSession(s: GameState, r: SessionResult): void {
  const w = r.classification[0]; if (r.kind !== 'RACE' || s.manager.unemployed || w?.teamId !== s.playerTeam) return; let pick: string | undefined;
  for (const e of r.events) { const v = e.data?.podiumGuest ?? (e.type === 'message' ? e.data?.staffId : undefined); if (typeof v === 'string') pick = v; } if (pick && podiumGuest(s, pick, r)) return;
  const eng = engineerFor(s, w.teamId, w.driverId) ?? staffOf(s, w.teamId, 'sportingDirector'); if (eng) podiumGuest(s, eng.id, r); // sin elección, sube quien trabajó con el ganador
}

// ───────────── M2 Tablero de asientos ─────────────
export interface SeatRow { team: TeamId; seat: 0 | 1; status: 'confirmed' | 'option' | 'rumor' | 'vacant'; driver?: DriverId; until?: number; rumors: { driver: DriverId; credibility: number; sourceKey: string }[] }
/** Fuente de cada rumor y cuánto se le puede creer: el dato real pesa más en las buenas y el ruido, en las malas. */
const SOURCES: [string, number][] = [['src.insider', 0.85], ['src.agent', 0.45], ['src.press', 0.55], ['src.paddock', 0.35]];
const noise = (...k: (string | number)[]): number => ((hashSeed(...k) >>> 0) % 1000) / 1000;
export function seatBoard(s: GameState, year: number): SeatRow[] {
  const out: SeatRow[] = []; for (const t of allTeams(s)) {
    const signed = signedFor(s, t.id, year).slice(0, 2), rows: SeatRow[] = ([0, 1] as const).map(seat => ({ team: t.id, seat, status: 'vacant', rumors: [] })), put = (d: Driver): void => { const at = t.drivers.indexOf(d.id), r = at >= 0 && !rows[at]!.driver ? rows[at]! : rows.find(x => !x.driver && !signed.some(q => q.id === t.drivers[x.seat])) ?? rows.find(x => !x.driver); if (r) { r.driver = d.id; r.status = 'confirmed'; const c = contractIn(d, year); if (c) r.until = c.until; } };
    for (const d of signed) put(d); const known = new Map<DriverId, { driver: DriverId; credibility: number; sourceKey: string }>();
    if (year > s.year) for (const q of s.market.rumors) {
      if (q.key !== 'rum.driverTo' && q.key !== 'rum.talks') continue; const [id, team] = q.about, d = id ? s.drivers[id] : undefined; if (!d || team !== t.id || diffDays(q.date, s.date) > 75) continue; const c = contractIn(d, year); if ((c && isRaceRole(c.role)) || d.series === 'RETIRED') continue;
      const [src, rel] = SOURCES[(hashSeed(s.seed, q.id) >>> 0) % SOURCES.length]!, cr = Math.round(clamp((q.truth * rel + noise(s.seed, q.id, 'n') * (1 - rel)) * 100 - diffDays(q.date, s.date) * 0.3, 3, 95)), was = known.get(d.id); if (was) was.credibility = Math.min(95, Math.max(was.credibility, cr) + 6); else known.set(d.id, { driver: d.id, credibility: cr, sourceKey: src });
    }
    for (const r of rows) {
      if (r.driver) continue; const inc = t.drivers[r.seat], d = inc ? s.drivers[inc] : undefined, list = [...known.values()].filter(x => x.driver !== inc);
      if (d && year > s.year && !d.nextContract && d.series !== 'RETIRED' && d.contract?.until === s.year && numFlag(s, `people:retire:${d.id}`) !== s.year) { if (d.contract.optionYear) { r.status = 'option'; r.driver = d.id; } list.push({ driver: d.id, credibility: Math.round(clamp(48 + evalOf(s, d.id) * 0.5 + (noise(s.seed, s.year, monthOf(s.date), d.id) - 0.5) * 24, 5, 92)), sourceKey: 'src.incumbent' }); }
      r.rumors = list.sort((a, b) => b.credibility - a.credibility).slice(0, 4); if (r.status === 'vacant' && r.rumors.length) r.status = 'rumor';
    }
    out.push(...rows);
  } return out;
}
