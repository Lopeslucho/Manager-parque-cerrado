/**
 * Unidades de potencia: contratos con motoristas, evolución, ADUO y programa propio.
 * Reglas reales que se aplican: los acuerdos de suministro se cierran antes del 1 de junio del año previo y, si un equipo queda sin motor, la FIA
 * obliga a proveerlo al motorista con menos clientes; el hardware homologado sólo cambia en la primera carrera del año, salvo mejoras por ADUO
 * (motor térmico 2-4 % por debajo del mejor: una este año y otra el próximo; más de 4 %: dos y dos) y arreglos de confiabilidad.
 */
import type { PuId, PuRatings, TeamId } from '../../types/data';
import type { PuElementState } from '../../types/session';
import type { ActionResult, GameState, PuMaker, Team } from '../../types/game';
import { diffDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { hashSeed, normal, Rng, rndInt, rndRange } from '../../util/rng';
import { addLedger, addMoment, allTeams, fail, log, logDecision, newId, ok, schedule, staffOf, teamStanding } from '../common';
import { facLevel } from './facilities';
import { biz } from './finance';
import { puLapValue } from './lapgain';
import { mail, news } from './mails';

/** 1 punto de icePower ≈ 0,3 % de potencia. */
export const ICE_PCT_PER_POINT = 0.3;
const MAX_CUSTOMERS = 4;
const RATING_KEYS: (keyof PuRatings)[] = ['icePower', 'ersDeploy', 'ersHarvest', 'reliability', 'driveability', 'fuelEff', 'weight'];
const makers = (s: GameState, year = s.year): PuMaker[] => Object.values(s.puMakers).filter(m => m.active || m.entryYear <= year);
export const isWorks = (s: GameState, team: TeamId, pu: PuId): boolean => s.puMakers[pu]?.worksTeam === team;
/** Equipos que un motorista tendrá en un año dado, con lo firmado hasta hoy. */
export function supplied(s: GameState, pu: PuId, year: number): TeamId[] {
  return allTeams(s).filter(t => { const next = t.nextPu && year > s.year ? t.nextPu : null; const c = next ?? (t.pu.until >= year ? t.pu : null); return c?.pu === pu; }).map(t => t.id);
}
const overall = (r: PuRatings): number => puLapValue(r);

// ───────────── Contratos ─────────────
const maxPriceM = (s: GameState): number => { const e = s.regs.extra.puSupplyMaxEurM; return typeof e === 'number' ? e * 1.16 : 24; };
function priceFor(s: GameState, t: Team, m: PuMaker): number {
  if (m.worksTeam === t.id) return m.costM;
  // el precio máximo lo fija el reglamento; con poco prestigio no hay descuento, con mucho sí
  return Math.round(Math.min(maxPriceM(s) * 1.05, m.costM * (1.08 - 0.0016 * t.reputation)) * 10) / 10;
}
/** Año para el que se está negociando: el siguiente al fin del contrato, o el próximo si se sale antes. */
const contractYear = (s: GameState, t: Team): number => (t.pu.until <= s.year ? s.year + 1 : t.pu.until + 1);
declare module '../../types/api' {
  interface TechApi {
    /** Como la original, con `exitFeeM`: lo que cuesta romper el contrato vigente para firmar con ese motorista. */
    puOptions(s: GameState): { pu: PuId; costM: number; available: boolean; reason?: string; forYear: number; exitFeeM?: number }[];
  }
}
type PuOption = { pu: PuId; costM: number; available: boolean; reason?: string; forYear: number; exitFeeM?: number };
export function puOptionsFor(s: GameState, t: Team): PuOption[] {
  const forYear = s.year + 1, bound = t.pu.until >= forYear, late = s.date.slice(5) >= '06-01';
  return Object.values(s.puMakers).filter(m => m.entryYear <= forYear || m.active).map(m => {
    const has = supplied(s, m.id, forYear).filter(x => x !== t.id), same = m.id === t.pu.pu, works = m.worksTeam === t.id, costM = priceFor(s, t, m);
    const rival = m.worksTeam && m.worksTeam !== t.id ? s.teams[m.worksTeam] : undefined;
    const pos = teamStanding(s, t.id)?.pos || 6, wpos = rival ? teamStanding(s, rival.id)?.pos || 5 : 99;
    const o = (available: boolean, reason?: string): PuOption => ({ pu: m.id, costM, available, ...(reason ? { reason } : {}), forYear: same ? contractYear(s, t) : forYear, ...(available && !same && bound ? { exitFeeM: exitFee(s, t) } : {}) });
    if (t.nextPu) return o(false, t.nextPu.pu === m.id ? 'Ya está firmado para el año que viene.' : 'Ya firmaste con otro motorista para el año que viene.');
    if (same) return o(true, bound ? `Extiende el contrato actual, que vence en ${t.pu.until}.` : 'Renovación.');
    if (late) return o(false, 'El plazo de la FIA para cambiar de motorista venció el 1 de junio.');
    if (works) return o(true, 'Es tu motor de fábrica.');
    if (isWorks(s, t.id, t.pu.pu)) return o(false, 'Sos el equipo de fábrica de otro motorista: no te van a mostrar sus planos.');
    if (has.length >= MAX_CUSTOMERS) return o(false, `Ya equipa a ${has.length} equipos y no tiene capacidad.`);
    if (rival && pos < wpos && pos <= 3 && (t.relTeams[rival.id] ?? 0) < 25) return o(false, `No quieren fortalecer a quien le gana a ${rival.name}.`);
    if (rival && (t.relTeams[rival.id] ?? 0) < -45) return o(false, `La relación con ${rival.name} está rota.`);
    if (bound) { const years = t.pu.until - s.year, fee = exitFee(s, t); return o(true, `Romper el contrato actual (${years} ${years === 1 ? 'año' : 'años'}) cuesta ${fee.toFixed(1).replace('.', ',')} M.`); }
    return o(true);
  }).sort((a, b) => Number(b.available) - Number(a.available) || overall(s.puMakers[b.pu]!.ratings) - overall(s.puMakers[a.pu]!.ratings));
}
const exitFee = (s: GameState, t: Team): number => Math.round(t.pu.costM * 0.55 * Math.max(0, t.pu.until - s.year) * 10) / 10;

export function signPuFor(s: GameState, t: Team, pu: PuId, years: number): ActionResult {
  const o = puOptionsFor(s, t).find(x => x.pu === pu), n = Math.round(years);
  if (!o) return fail('Ese motorista no compite el año que viene.');
  if (!o.available) return fail(o.reason ?? 'Ese motorista no está disponible.');
  if (n < 1 || n > 5) return fail('El contrato va de 1 a 5 años.');
  if (pu === t.pu.pu) { t.pu = { ...t.pu, until: Math.max(t.pu.until, s.year) + n, costM: o.costM }; }
  else {
    if (t.pu.until > s.year) { const fee = exitFee(s, t); if (!biz.canSpend(s, t.id, fee, false)) return fail('No hay caja para pagar la salida del contrato actual.'); addLedger(s, t.id, 'pu', -fee, { inCap: false, noteKey: 'led.puExit' }); }
    t.nextPu = { pu, until: s.year + n, costM: o.costM, works: isWorks(s, t.id, pu) };
    news(s, 'tech.pu.deal', { equipo: t.name, motorista: s.puMakers[pu]!.name, anio: s.year + 1 }, [t.id]);
  }
  if (t.isPlayer) logDecision(s, { kind: 'pu', summaryKey: 'dec.pu', vars: { motorista: s.puMakers[pu]!.name, anio: o.forYear, n }, alternatives: puOptionsFor(s, t).filter(x => x.pu !== pu).slice(0, 2).map(x => x.pu), expected: { metric: 'standing.team', value: t.board.targetPos }, reviewOn: `${o.forYear}-07-15` });
  return ok();
}
/** Vista de un motorista para un equipo: qué cambia si firmás, en s/vuelta. */
export const puCompare = (s: GameState, pu: PuId, team: TeamId): number => { const a = s.puMakers[pu]?.ratings, b = s.puMakers[s.teams[team]?.pu.pu ?? '']?.ratings; return a && b ? Math.round((overall(a) - overall(b)) * 100) / 100 : 0; };
/** Relación técnica con el motorista: visitas, datos compartidos, banco de pruebas conjunto. */
export function puRelation(s: GameState, team: TeamId, delta: number): number { const x = s.teams[team]?.tech; if (!x) return 0; x.puFidelity = clamp(x.puFidelity + delta, 0.2, 1); return x.puFidelity; }

function aiContracts(s: GameState): void {
  const forYear = s.year + 1;
  for (const t of allTeams(s)) {
    if (t.nextPu) continue;
    // el motorista propio que debuta manda sobre cualquier contrato de cliente
    const own = Object.values(s.puMakers).find(m => m.worksTeam === t.id && m.entryYear <= forYear && m.id !== t.pu.pu);
    if (own && !t.isPlayer) { t.nextPu = { pu: own.id, until: forYear + 4, costM: own.costM, works: true }; news(s, 'tech.pu.deal', { equipo: t.name, motorista: own.name, anio: forYear }, [t.id]); continue; }
    if (t.isPlayer || t.pu.until >= forYear) continue;
    const list = puOptionsFor(s, t).filter(o => o.available).map(o => ({ o, v: overall(s.puMakers[o.pu]!.ratings) * 10 + (o.pu === t.pu.pu ? 4 : 0) + (isWorks(s, t.id, o.pu) ? 30 : 0) - o.costM * 0.15 + normal(s, 0, 1.5) })).sort((a, b) => b.v - a.v);
    if (list[0]) signPuFor(s, t, list[0].o.pu, rndInt(s, 2, 4));
  }
}
/** 1 de junio: la FIA le asigna motor a quien quedó sin contrato. */
function forceSupply(s: GameState): void {
  for (const t of allTeams(s)) {
    if (t.nextPu || t.pu.until > s.year) continue;
    const m = makers(s, s.year + 1).map(x => ({ x, n: supplied(s, x.id, s.year + 1).length + (x.id === t.pu.pu ? -0.5 : 0) })).sort((a, b) => a.n - b.n)[0]; if (!m) continue;
    const costM = Math.round(maxPriceM(s) * 10) / 10;
    if (m.x.id === t.pu.pu) t.pu = { ...t.pu, until: s.year + 1, costM }; else t.nextPu = { pu: m.x.id, until: s.year + 1, costM, works: isWorks(s, t.id, m.x.id) };
    if (t.isPlayer) mail.pu(s, `La FIA te asignó motor para ${s.year + 1}`, `Venció el plazo sin contrato firmado. Según el reglamento, el motorista con menos equipos tiene que proveerte: es ${m.x.name}, por un año y al precio máximo permitido (${costM.toFixed(1).replace('.', ',')} M). Para elegir, hay que firmar antes del 1 de junio.`, true);
  }
}

// ───────────── Evolución ─────────────
/** Puntos que gana una mejora de motor térmico según cuánto falta: el que está más lejos recibe más presupuesto y encuentra más. */
const aduoGain = (s: GameState, gapPct: number): number => { const allowance = gapPct >= 10 ? 11 : gapPct >= 8 ? 8 : gapPct >= 6 ? 6.35 : gapPct >= 4 ? 4.65 : 3; return rndRange(s, 1.2, 2.4) + allowance * 0.2; };
/** Cierre de los períodos de ADUO: fechas 6, 12 y 18. */
export function aduoReview(s: GameState, round: number): void {
  if (![6, 12, 18].includes(round)) return;
  const act = Object.values(s.puMakers).filter(m => m.active), best = Math.max(...act.map(m => m.ratings.icePower));
  for (const m of act) {
    const gap = Math.round((best - m.ratings.icePower) * ICE_PCT_PER_POINT * 10) / 10, n = gap >= 4 ? 2 : gap >= 2 ? 1 : 0, k = `tech:aduo.${m.id}`;
    m.aduo.gapPct = gap; m.aduo.eligible = n > 0;
    const given = typeof s.flags[k] === 'number' ? (s.flags[k] as number) : 0, extra = Math.max(0, n - given); // no se acumulan dentro del año
    if (!extra) continue;
    s.flags[k] = given + extra; m.aduo.upgradesLeft += extra; s.flags[`tech:aduoNext.${m.id}`] = given + extra;
    const left = s.season.rounds.filter(r => r.status === 'future').length;
    for (let i = 0; i < extra; i++) if (left > 2) schedule(s, rndInt(s, 45, 80) + i * 45, 'tech:puUpgrade', { pu: m.id, gain: aduoGain(s, gap) });
    const me = s.teams[s.playerTeam]!;
    if (me.pu.pu === m.id) mail.pu(s, `${m.name}: ${extra === 1 ? 'una mejora extra' : 'dos mejoras extra'} por la ayuda a motoristas atrasados (ADUO)`, `La FIA midió el motor térmico un ${gap.toFixed(1).replace('.', ',')} % por debajo del mejor. Eso habilita ${extra === 1 ? 'una homologación adicional este año y otra el que viene' : 'dos homologaciones adicionales este año y dos el que viene'}, con más presupuesto y más horas de banco. Lo que no se estrene antes de fin de año se pierde.`);
  }
}
export function puUpgrade(s: GameState, pu: PuId, gain: number): void {
  const m = s.puMakers[pu]; if (!m?.active || m.aduo.upgradesLeft <= 0) return;
  m.aduo.upgradesLeft--; const g = Math.max(0, gain * normal(s, 1, 0.25));
  m.ratings.icePower = clamp(m.ratings.icePower + g, 1, 105); if (m.development.focus === 'reliability') m.ratings.reliability = clamp(m.ratings.reliability + g * 0.8, 1, 99);
  news(s, 'tech.pu.upgrade', { motorista: m.name }, []); log(s, 'motor', `${m.id}: mejora ADUO +${g.toFixed(1)} de potencia`);
  const me = s.teams[s.playerTeam]!; if (me.pu.pu === pu) mail.pu(s, `${m.name} homologó una mejora`, `La nueva especificación del motor térmico vale unos ${segs(g * 0.018)} s por vuelta en un circuito medio, más donde hay rectas largas. Entra con el próximo elemento nuevo que montes.`);
}
const segs = (v: number): string => v.toFixed(2).replace('.', ',');
export function puWeek(s: GameState): void {
  for (const m of Object.values(s.puMakers)) if (m.active) {
    const works = m.worksTeam ? s.teams[m.worksTeam] : undefined, head = works ? staffOf(s, works.id, 'headPU')?.attrs.innovation ?? 74 : 72;
    m.development.progress = clamp(m.development.progress + (100 / 52) * clamp(m.budgetM / 190, 0.5, 1.25) * (1 + 0.006 * (head - 74)), 0, 130);
    // los arreglos de confiabilidad están permitidos todo el año
    m.ratings.reliability = clamp(m.ratings.reliability + Math.max(0, 90 - m.ratings.reliability) * (m.development.focus === 'reliability' ? 0.0085 : 0.0045), 1, 99);
  }
  for (const t of allTeams(s)) if (t.tech) { const top = t.pu.works ? 1 : 0.88; if (t.tech.puFidelity < top) t.tech.puFidelity = Math.min(top, t.tech.puFidelity + (t.pu.works ? 0.006 : 0.003)); ownWeek(s, t); }
}
/** Todos los días: fechas del reglamento de motores. */
export function puDay(s: GameState): void {
  const md = s.date.slice(5), me = s.teams[s.playerTeam]!, open = !me.nextPu && me.pu.until <= s.year;
  if (md === '04-20' && open) mail.pu(s, `Hay que definir el motor de ${s.year + 1}`, `El contrato con ${s.puMakers[me.pu.pu]?.name ?? 'el motorista'} termina este año. La FIA pide los acuerdos firmados antes del 1 de junio; si no hay contrato, te asigna al motorista con menos equipos, al precio máximo.`, true);
  if (md === '05-18' && open) mail.pu(s, 'Quedan dos semanas para firmar motor', `Si el 1 de junio no hay contrato para ${s.year + 1}, decide la FIA por nosotros.`, true);
  if (md === '05-10') aiContracts(s);
  if (md === '04-02') { const own = Object.values(s.puMakers).find(m => m.worksTeam === me.id && m.entryYear === s.year + 1 && m.id !== me.pu.pu); if (own && !me.nextPu) mail.pu(s, `${own.name} debuta el año que viene`, `El motor de la casa entra en ${s.year + 1}. Como equipo de fábrica podés firmarlo${me.pu.until > s.year ? ', pero pagás lo que falta del contrato actual' : ' sin cargo'}. Al principio va a costar: un motorista nuevo arranca atrás.`); }
  if (md === '06-01') forceSupply(s);
}
/** 1 de enero: entran las mejoras homologadas y se acomoda cada motorista. nucleo ya activó a los nuevos y a nextPu. */
export function puSeasonStart(s: GameState): void {
  const act = Object.values(s.puMakers).filter(m => m.active), mean = Object.fromEntries(RATING_KEYS.map(k => [k, act.filter(m => m.entryYear < s.year).reduce((a, m) => a + m.ratings[k], 0) / Math.max(1, act.filter(m => m.entryYear < s.year).length)])) as unknown as PuRatings;
  const window = s.year % 2 === 0 ? 1.25 : 1; // 2028 y 2030 abren más componentes
  for (const m of act) {
    if (m.entryYear === s.year) { for (const k of RATING_KEYS) if (s.year > 2026) m.ratings[k] = clamp(Math.max(m.ratings[k], mean[k] - (k === 'reliability' ? 16 : 11)) + normal(s, 0, 2.5), 20, 100); }
    else {
      const p = m.development.progress / 100, f = m.development.focus;
      for (const k of RATING_KEYS) {
        const foc = (f === 'power' && (k === 'icePower' || k === 'fuelEff')) || (f === 'ers' && (k === 'ersDeploy' || k === 'ersHarvest')) || (f === 'reliability' && (k === 'reliability' || k === 'driveability')) ? 1.7 : 0.75;
        m.ratings[k] = clamp(m.ratings[k] + Math.max(0, 102 - m.ratings[k]) * 0.15 * p * foc * window * Math.max(0, normal(s, 1, 0.35)), 1, 104);
      }
      const next = s.flags[`tech:aduoNext.${m.id}`]; delete s.flags[`tech:aduoNext.${m.id}`];
      if (typeof next === 'number') for (let i = 0; i < next; i++) m.ratings.icePower = clamp(m.ratings.icePower + aduoGain(s, m.aduo.gapPct) * 0.8, 1, 104);
    }
    // con reglamento de motor corregido, el que mandaba pierde parte de la ventaja
    if ((s.regs.reset.reliability ?? 1) < 1) m.ratings.reliability = clamp(m.ratings.reliability * (0.5 + 0.5 * s.regs.reset.reliability!), 1, 99);
    m.development.progress = 0; m.aduo = { eligible: false, upgradesLeft: 0, gapPct: m.aduo.gapPct }; delete s.flags[`tech:aduo.${m.id}`];
    m.development.focus = pickFocus(s, m, act);
  }
  for (const t of allTeams(s)) {
    const x = t.tech; if (!x) continue;
    if (s.flags[`tech:puWas.${t.id}`] !== t.pu.pu) x.puFidelity = t.pu.works ? 0.8 : 0.5; // proveedor nuevo: hay que aprender a integrarlo
    s.flags[`tech:puWas.${t.id}`] = t.pu.pu; t.pu.works = isWorks(s, t.id, t.pu.pu);
    if (t.pu.until < s.year) t.pu.until = s.year; // sin contrato vigente se corre con lo que hay
  }
}
function pickFocus(s: GameState, m: PuMaker, act: PuMaker[]): PuMaker['development']['focus'] {
  const best = (k: keyof PuRatings): number => Math.max(...act.map(x => x.ratings[k]));
  const gap = { power: best('icePower') - m.ratings.icePower, ers: (best('ersDeploy') + best('ersHarvest') - m.ratings.ersDeploy - m.ratings.ersHarvest) / 2, reliability: (92 - m.ratings.reliability) * 0.9 };
  return (Object.entries(gap) as [PuMaker['development']['focus'], number][]).map(([k, v]) => [k, v + normal(s, 0, 2)] as const).sort((a, b) => b[1] - a[1])[0]![0];
}
/** El equipo de fábrica puede fijar la prioridad de su motorista. */
export function setPuFocusFor(s: GameState, t: Team, focus: PuMaker['development']['focus']): ActionResult {
  const m = s.puMakers[t.pu.pu]; if (!m || m.worksTeam !== t.id) return fail('Sólo el equipo de fábrica decide en qué trabaja el motorista.');
  if (m.development.focus === focus) return fail('Ya es la prioridad actual.');
  m.development.focus = focus; m.development.progress *= 0.8; return ok();
}

// ───────────── Programa propio ─────────────
export const OWN_PU = { totalM: 460, years: 4, minFactory: 8, minCashM: 60 } as const;
export function startOwnPuFor(s: GameState, t: Team): ActionResult {
  const x = t.tech; if (!x) return fail('Todavía no se puede.');
  if (x.ownPu) return fail('El programa de motor propio ya está en marcha.');
  if (t.pu.works && isWorks(s, t.id, t.pu.pu)) return fail('Ya sos equipo de fábrica: tenés motor propio.');
  if (biz.frozen(s, t.id)) return fail('El equipo está en administración.');
  if (t.facilities.factory.level < OWN_PU.minFactory) return fail(`Hace falta una fábrica de nivel ${OWN_PU.minFactory} para construir motores.`);
  if (t.finance.cashM < OWN_PU.minCashM) return fail(`Se necesitan al menos ${OWN_PU.minCashM} M en caja para arrancar; el programa entero ronda los ${OWN_PU.totalM} M.`);
  const entryYear = s.year + OWN_PU.years + (s.date.slice(5) > '06-30' ? 1 : 0), makerId = `own-${t.id}-${newId(s, 'k')}`;
  addLedger(s, t.id, 'pu', -18, { inCap: false, noteKey: 'led.ownPu' });
  x.ownPu = { startedOn: s.date, entryYear, totalM: OWN_PU.totalM, investedM: 18, progress: 18 / OWN_PU.totalM, stalledWeeks: 0, makerId };
  news(s, 'tech.pu.own', { equipo: t.name, anio: entryYear }, [t.id]);
  if (t.isPlayer) { addMoment(s, 9, 'moment.ownPu', { equipo: t.name, anio: entryYear }); logDecision(s, { kind: 'pu', summaryKey: 'dec.ownPu', vars: { anio: entryYear }, expected: { metric: 'standing.team', value: t.board.targetPos }, reviewOn: `${entryYear}-07-15` }); }
  return ok();
}
function ownWeek(s: GameState, t: Team): void {
  const p = t.tech?.ownPu; if (!p || p.done) return;
  const weeks = Math.max(1, diffDays(s.date, `${p.entryYear - 1}-11-01`) / 7), due = Math.max(0, (p.totalM - p.investedM) / weeks);
  if (due > 0 && biz.canSpend(s, t.id, due, false)) { addLedger(s, t.id, 'pu', -due, { inCap: false, noteKey: 'led.ownPu' }); p.investedM += due; p.progress = clamp(p.investedM / p.totalM, 0, 1); }
  else if (due > 0) {
    p.stalledWeeks++;
    if (p.stalledWeeks % 26 === 0) { p.entryYear++; if (t.isPlayer) mail.pu(s, 'El motor propio se atrasa un año', `Medio año sin la inversión prevista: el debut pasa a ${p.entryYear}. El banco de pruebas está parado.`, true); }
  }
  // se homologa en noviembre del año previo
  if (s.date >= `${p.entryYear - 1}-11-01` && p.progress >= 0.97) {
    p.done = true; const act = Object.values(s.puMakers).filter(m => m.active), lvl = facLevel(t, 'factory'), r = {} as PuRatings;
    for (const k of RATING_KEYS) { const mean = act.reduce((a, m) => a + m.ratings[k], 0) / Math.max(1, act.length); r[k] = clamp(mean - 9 + (lvl - 8) * 1.5 + normal(s, 0, 3.5) - (k === 'reliability' ? 7 : 0), 25, 98); }
    s.puMakers[p.makerId] = { id: p.makerId, name: `${t.name} Power Units`, maker: t.name, nat: t.nat, ratings: r, customers: [], worksTeam: t.id, costM: 26, entryYear: p.entryYear, development: { focus: 'reliability', progress: 0 }, aduo: { eligible: false, upgradesLeft: 0, gapPct: 0 }, budgetM: 170, active: false };
    t.nextPu = { pu: p.makerId, until: p.entryYear + 9, costM: 26, works: true };
    if (t.isPlayer) mail.pu(s, 'El motor propio está homologado', `Después de ${p.entryYear - Number(p.startedOn.slice(0, 4))} años y ${Math.round(p.investedM)} M, la unidad de potencia corre en ${p.entryYear}. Los primeros números la ubican algo por detrás de la media: es lo normal en un debut, y ahora todo lo que se aprenda queda en casa.`);
  }
}

// ───────────── Consultas para el fin de semana ─────────────
export const puModeFor = (s: GameState, team: TeamId, car: 0 | 1): number => s.teams[team]?.tech?.puMode?.[car] ?? 0.5;
export function setPuModeFor(s: GameState, t: Team, car: 0 | 1, mode: number): ActionResult {
  if (!t.tech) return fail('Todavía no se puede.'); if (!(mode >= 0 && mode <= 1)) return fail('El modo va de 0 a 1.');
  t.tech.puMode ??= [0.5, 0.5]; t.tech.puMode[car] = mode; return ok();
}
/** Chance de que un elemento se rompa en la próxima carrera: sube con el desgaste, el modo a fondo y el calor. */
export function elementRisk(m: PuRatings, e: Pick<PuElementState, 'type' | 'wear'>, mode = 0.5, hot = 0): number {
  const base = { ICE: 0.009, TC: 0.005, ES: 0.005, CE: 0.004, MGUK: 0.004, EXH: 0.002 }[e.type];
  return clamp(base * Math.exp((82 - m.reliability) / 21) * (0.45 + Math.exp(3.4 * (e.wear - 0.62))) * (0.75 + 0.5 * mode) * (1 + 0.5 * hot), 0.0005, 0.7);
}
export function puElementRisk(s: GameState, team: TeamId, car: 0 | 1, hot = 0): { type: PuElementState['type']; wear: number; risk: number }[] {
  const t = s.teams[team], m = t ? s.puMakers[t.pu.pu] : undefined; if (!t || !m) return [];
  const slot = t.cars[car], mode = puModeFor(s, team, car);
  return (Object.entries(slot.puActive) as [PuElementState['type'], number][]).map(([type, i]) => { const e = slot.puPool[i]; return { type, wear: e?.wear ?? 0, risk: Math.round(elementRisk(m.ratings, { type, wear: e?.wear ?? 0 }, mode, hot) * 1000) / 1000 }; });
}
/** Lo que se sabe de afuera sobre un motorista (con error, estable por mes). */
export function puEstimate(s: GameState, pu: PuId): PuRatings {
  const m = s.puMakers[pu], own = s.teams[s.playerTeam]?.pu.pu === pu, r = new Rng(hashSeed(s.seed, pu, s.date.slice(0, 7), 'pu')), o = {} as PuRatings;
  for (const k of RATING_KEYS) o[k] = Math.round(clamp((m?.ratings[k] ?? 60) + (own ? 0 : r.normal(0, 2.6)), 1, 105));
  return o;
}
export function initPu(s: GameState): void {
  for (const m of Object.values(s.puMakers)) {
    m.development ??= { focus: 'power', progress: 0 }; m.aduo ??= { eligible: false, upgradesLeft: 0, gapPct: 0 };
    if (!(m.budgetM > 0)) m.budgetM = 190;
    // Un motorista grande gasta el tope; los nuevos, algo menos. Los motoristas no llevan contabilidad propia.
    if (m.entryYear >= s.year && m.budgetM > 175) m.budgetM = 178;
    m.development.focus = pickFocus(s, m, Object.values(s.puMakers).filter(x => x.active));
  }
  for (const t of allTeams(s)) s.flags[`tech:puWas.${t.id}`] = t.pu.pu;
}
