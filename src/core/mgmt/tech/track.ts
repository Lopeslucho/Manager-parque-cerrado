/**
 * Lo que la pista le devuelve a la fábrica: kilómetros, roturas, y sobre todo el veredicto de cada pieza nueva.
 * La validación necesita vueltas. Rinde más comparar espalda con espalda (un auto con la pieza nueva y el otro con la vieja), con buen simulador
 * y con un piloto que explica bien lo que siente.
 */
import type { TeamId } from '../../types/data';
import type { SessionCarResult, SessionResult } from '../../types/session';
import type { GameState, PartDesign, PartStats, PartType, Team } from '../../types/game';
import { clamp } from '../../util/math';
import { chance, normal, rndRange } from '../../util/rng';
import { addLedger, addMoment, allTeams, delegated, log } from '../common';
import { circuitTraits } from './circuits';
import { facLevel } from './facilities';
import { autoFitTeam, ensureFit, markDebuts, refreshAsym, restock } from './factory';
import { lapValue } from './lapgain';
import { believed, designOf, unitOf } from './level';
import { lugar, mail, news, PART_NAME } from './mails';
import { addStats, PART_TYPES, PARTS, priceIndex, roundStats, type Area } from './parts';

/** Vueltas equivalentes para dar un veredicto. */
const LAPS_FOR_VERDICT = 95;
const isPart = (x: string): x is PartType => (PART_TYPES as readonly string[]).includes(x);

/** En qué auto corrió ese resultado (contempla al novato de FP1, que ocupa el auto del titular que no aparece). */
function carIndex(t: Team, r: SessionResult, c: SessionCarResult): 0 | 1 {
  const i = t.cars.findIndex(x => x.driverId === c.driverId); if (i >= 0) return i as 0 | 1;
  const other = r.classification.find(x => x.teamId === t.id && x !== c), j = other ? t.cars.findIndex(x => x.driverId === other.driverId) : -1;
  return j === 0 ? 1 : 0;
}

export function sessionDone(s: GameState, r: SessionResult): void {
  const km = circuitTraits(r.circuit).lengthKm, practice = r.kind.startsWith('FP');
  for (const t of allTeams(s)) {
    const rows = r.classification.filter(c => c.teamId === t.id); if (!rows.length) continue;
    markDebuts(s, t, r.round); // lo que llegó en valija el viernes también se estrena acá
    const fittedIds = ([0, 1] as const).map(c => Object.fromEntries(PART_TYPES.map(p => [p, designOf(t, unitOf(t, t.cars[c].fitted[p])?.designId)?.id])) as Record<PartType, string | undefined>);
    const seen = new Map<string, number>();
    for (const c of rows) {
      const car = carIndex(t, r, c), slot = t.cars[car];
      for (const type of PART_TYPES) {
        const u = unitOf(t, slot.fitted[type]), d = designOf(t, u?.designId); if (!u || !d) continue;
        const k = c.laps * km; u.km = Math.round((u.km + k) * 10) / 10;
        // la vida útil es hasta quedar en 30 de estado; las piezas menos confiables se gastan antes
        u.condition = clamp(u.condition - (70 * k / PARTS[type].lifeKm) * (1.35 - 0.35 * d.reliability / 80), 0, 100);
        if ((d.verified ?? 1) >= 1 || d.trackType) continue;
        const f = s.drivers[c.driverId]?.attrs.feedback ?? 65, backToBack = fittedIds[0]![type] !== fittedIds[1]![type] && rows.length > 1;
        const rate = (practice ? 1 + 0.6 * clamp(c.practice?.aero ?? 0, 0, 1) : r.kind === 'RACE' ? 0.55 : 0.5) * (backToBack && practice ? 1.7 : 1) * (0.7 + 0.004 * f) * (1 + 0.05 * (facLevel(t, 'simulator') - 6));
        seen.set(d.id, (seen.get(d.id) ?? 0) + c.laps * rate);
      }
      damage(s, t, car, c);
    }
    for (const [id, laps] of seen) {
      const d = designOf(t, id); if (!d || (d.verified ?? 1) >= 1) continue;
      d.verified = clamp((d.verified ?? 0) + laps / LAPS_FOR_VERDICT, 0, 1);
      if (d.verified >= 1) giveVerdict(s, t, d, r.circuit);
    }
    ensureFit(s, t, r.circuit);
    // si la pieza nueva no anduvo, los que resuelven solos vuelven a lo anterior antes de clasificar
    if (practice && (!t.isPlayer || delegated(s, 'parts'))) autoFitTeam(s, t, r.circuit); else refreshAsym(s, t);
  }
}

function damage(s: GameState, t: Team, car: 0 | 1, c: SessionCarResult): void {
  const slot = t.cars[car], parts = (c.partsBroken ?? []).filter(isPart);
  for (const type of parts) {
    const u = unitOf(t, slot.fitted[type]); if (!u) continue;
    u.broken = true;
    const hard = c.dnfKind === 'crash' || c.dnfKind === 'collision';
    u.condition = chance(s, type === 'frontWing' || type === 'floor' ? 0.6 : hard ? 0.45 : 0.2) ? 3 : Math.round(clamp(rndRange(s, 12, 45), 0, u.condition));
  }
  if (c.damageCost > 0) {
    // lo que se rompió y se repone va por 'manufacture'/'repair'; acá queda el resto: radiadores, soportes, horas de taller
    const rest = c.damageCost * (parts.length ? 0.55 : 1);
    addLedger(s, t.id, 'crash', -rest, { inCap: true, noteKey: 'led.crash' });
    if (c.damageCost >= 1.5) news(s, 'crash.cost', { equipo: t.name, monto: `US$ ${c.damageCost.toFixed(1).replace('.', ',')} M` }, [t.id]);
  }
}

/** Terminó la validación: se mide lo que da de verdad (con poco error) y se decide si queda. */
export function giveVerdict(s: GameState, t: Team, d: PartDesign, circuit: string, quiet = false): void {
  const base = d.baseId ? t.designs.find(x => x.id === d.baseId) : undefined, m: PartStats = {};
  for (const a in d.stats) { const x = a as Area; m[x] = d.stats[x]! + (x === 'weightOver' ? 0 : normal(s, 0, 0.08)); }
  d.measured = roundStats(m); d.verified = 1;
  const from = base ? believed(base) : d.expected, promised = lapValue(addStats(d.expected, from, -1), { race: true }), real = lapValue(addStats(d.measured, from, -1), { race: true });
  const promisedRel = (d.expected.reliability ?? 0) - (from.reliability ?? 0), realRel = (d.stats.reliability ?? 0) - (from.reliability ?? 0);
  // una pieza de confiabilidad o de peso se juzga por lo que buscaba
  const goal = promised + promisedRel * 0.01, got = real + realRel * 0.01, ratio = goal > 0.004 ? got / goal : 1;
  d.verdict = !base ? 'ok' : ratio >= 0.72 ? 'ok' : ratio >= 0.25 ? 'partial' : 'fail';
  if (!base || quiet) return;
  const tech = t.tech!, y = tech.tally?.year === s.year ? tech.tally : (tech.tally = { year: s.year, ok: 0, partial: 0, fail: 0 }); y[d.verdict]++;
  if (d.verdict !== 'ok') {
    const latent: PartStats = {}; for (const a in d.expected) { const x = a as Area, miss = d.expected[x]! - d.stats[x]!; if (x !== 'weightOver' && miss > 0) latent[x] = Math.round(miss * 1000) / 1000; }
    const i = tech.lessons.findIndex(l => l.type === d.type), strength = d.verdict === 'fail' ? 1 : 0.6;
    if (i >= 0) tech.lessons[i] = { type: d.type, strength: Math.min(1, tech.lessons[i]!.strength + 0.3), latent, on: s.date }; else tech.lessons.push({ type: d.type, strength, latent, on: s.date });
  }
  const book = (tech.log ??= []); book.push({ designId: d.id, type: d.type, name: d.name, year: s.year, round: d.introducedRound ?? null, promisedS: Math.round(promised * 1000) / 1000 + 0, measuredS: Math.round(real * 1000) / 1000 + 0, verdict: d.verdict, ambition: d.ambition ?? 'minor' });
  if (book.length > 60) book.splice(0, book.length - 60);
  log(s, 'tech', `${t.id}: veredicto ${d.name}: ${d.verdict} (prometía ${promised.toFixed(3)}, da ${real.toFixed(3)})`);
  if (d.ambition !== 'minor' || t.isPlayer) news(s, d.verdict === 'fail' ? 'tech.upgrade.fails' : 'tech.upgrade.works', { equipo: t.name, pieza: PART_NAME[d.type], lugar: lugar(circuit) }, [t.id]);
  if (!t.isPlayer) return;
  mail.verdict(s, d, promised, real, circuit);
  // las piezas grandes entran en el cuaderno del jefe con su resultado
  const rec = s.decisions.find(x => x.kind === 'part' && x.vars.ref === d.id && x.actual === undefined);
  if (rec) { rec.actual = Math.round(real * 1000) / 1000; rec.causeKey = d.verdict === 'ok' ? 'dev.correlated' : 'dev.notCorrelated'; }
  if (d.verdict === 'fail' && promised > 0.08) addMoment(s, 5, 'moment.upgradeFail', { pieza: PART_NAME[d.type], lugar: lugar(circuit) });
  else if (d.verdict === 'ok' && real > 0.15) addMoment(s, 5, 'moment.upgradeHit', { pieza: PART_NAME[d.type], lugar: lugar(circuit) });
}

/** Una directiva técnica recorta a los que estiraron el reglamento en esas piezas. */
export function applyDirective(s: GameState, types: PartType[], severity = 1): void {
  for (const t of allTeams(s)) for (const type of types) {
    let worst = 0, hit: PartDesign | undefined;
    for (const d of t.designs) {
      if (d.type !== type || d.withdrawn || d.legality >= 72 || d.year !== s.year) continue;
      const k = severity * clamp((72 - d.legality) / 72, 0, 1), loss: PartStats = {};
      for (const a of ['aeroLow', 'aeroMid', 'aeroHigh', 'dragEff', 'mech', 'following'] as Area[]) if (d.stats[a]) loss[a] = -d.stats[a]! * 0.045 * k;
      const add = (x: PartStats | undefined): PartStats | undefined => (x ? roundStats(addStats(x, loss)) : undefined);
      d.stats = add(d.stats)!; d.expected = add(d.expected)!; if (d.measured) d.measured = add(d.measured)!;
      d.legality = 88; const l = -lapValue(loss, { race: true }); if (l > worst) { worst = l; hit = d; }
    }
    if (!hit) continue;
    addLedger(s, t.id, 'manufacture', -PARTS[type].unitCostM * priceIndex(s.year) * 2, { inCap: true, noteKey: 'led.directive' });
    news(s, 'tech.directive', { equipo: t.name, pieza: PART_NAME[type] }, [t.id]);
    if (t.isPlayer) mail.directive(s, hit, worst);
  }
}
/** Pieza declarada ilegal: hay que sacarla ya y volver a la especificación anterior. */
export function banDesign(s: GameState, team: TeamId, type: PartType): PartDesign | null {
  const t = s.teams[team]; if (!t) return null;
  const d = t.designs.filter(x => x.type === type && !x.withdrawn && x.legality < 80 && x.version > 1).sort((a, b) => a.legality - b.legality)[0]; if (!d) return null;
  d.withdrawn = true;
  for (const c of [0, 1] as const) { const u = unitOf(t, t.cars[c].fitted[type]); if (u?.designId === d.id) { delete u.fittedTo; delete t.cars[c].fitted[type]; } }
  autoFitTeam(s, t);
  return d;
}

/** Lunes después de la carrera: reponer, y dejar una muestra de la evolución. */
export function roundDone(s: GameState, round: number): void {
  for (const t of allTeams(s)) {
    const tech = t.tech; if (!tech) continue;
    if (!t.isPlayer || delegated(s, 'manufacture')) restock(s, t);
    if (!t.isPlayer || delegated(s, 'parts')) autoFitTeam(s, t);
    if (tech.seasonStart) {
      let now: PartStats = {}; for (const type of PART_TYPES) { const x = designOf(t, unitOf(t, t.cars[0].fitted[type])?.designId), y = designOf(t, unitOf(t, t.cars[1].fitted[type])?.designId), b = x && y ? (lapValue(believed(x)) >= lapValue(believed(y)) ? x : y) : x ?? y; if (b) now = addStats(now, believed(b)); }
      (tech.trace ??= []).push({ year: s.year, round, lapS: Math.round(lapValue(addStats(now, tech.seasonStart, -1), { race: true }) * 1000) / 1000 });
      if (tech.trace.length > 130) tech.trace.splice(0, tech.trace.length - 130);
    }
    // lo que se queda sin repuesto y es del jugador merece aviso
    if (t.isPlayer && !delegated(s, 'manufacture')) for (const type of ['frontWing', 'floor'] as PartType[]) {
      const d = designOf(t, unitOf(t, t.cars[0].fitted[type])?.designId); if (!d) continue;
      if (t.units.filter(u => u.designId === d.id && !u.broken && u.condition > 30).length <= 2 && s.flags[`tech:spare.${d.id}`] !== true) { s.flags[`tech:spare.${d.id}`] = true; news(s, 'tech.spares', { equipo: t.name, pieza: PART_NAME[type] }, [t.id]); }
    }
  }
}
