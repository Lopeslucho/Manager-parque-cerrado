/** Patrocinadores: mercado, ofertas, negociación, satisfacción, objetivos y renovaciones. Las mismas reglas para todos los equipos. */
import type { ActionResult, GameState, Id, SponsorDeal, SponsorObjective, SponsorOffer, Team, TeamId } from '../../types';
import type { RawSponsor } from '../../data';
import { SPONSORS, SPONSOR_BY_ID } from '../../data';
import { clamp, round, sum } from '../../util/math';
import { addDays, diffDays, monthOf } from '../../util/dates';
import { chance, rnd, rndInt, rndRange, weighted } from '../../util/rng';
import { addLedger, aiQuality, allTeams, boardEvent, delegated, fail, lastDoneRound, logDecision, newId, ok, reportDelegated, teamDrivers, teamStanding } from '../common';
import { EVENTS_PER_YEAR, SLOTS, SPONSOR_GROWTH, SPONSOR_GROWTH_LATE, grown, TIER_RANK, infl, type Tier } from './config';
import { biz, type DealMeta, type OwnerKind } from './state';
import { T, activeDeals, funding } from './flows';
import { staffEffect } from './neighbors';
import { bizNews, mail } from './texts';
import { dinero } from '../../util/format';

export const brand = (id: string): RawSponsor | undefined => SPONSOR_BY_ID[id];
export const brandName = (id: string): string => brand(id)?.name ?? id;

// ───────────── Valor comercial ─────────────
/** Posición de referencia: tabla actual mezclada con la del año pasado según lo avanzado de la temporada. */
export function formPos(s: GameState, team: TeamId): number {
  const last = biz(s).lastPos[team] ?? s.teamOrder.length, n = s.season.rounds.length || 24, done = s.season.rounds.filter(r => r.status === 'done').length;
  const cur = teamStanding(s, team)?.pos ?? last, w = done < 3 ? 0 : clamp(done / n, 0, 1) * 0.8; return last * (1 - w) + cur * w;
}
/** Atractivo comercial 0-100. */
export function heat(s: GameState, team: TeamId): number {
  const t = T(s, team), n = s.teamOrder.length, res = 100 * (1 - (formPos(s, team) - 1) / Math.max(1, n - 1)), ds = teamDrivers(s, t);
  const mk = ds.length ? sum(ds.map(d => d.marketability)) / ds.length : 40;
  return clamp(0.31 * t.reputation + 0.25 * t.fanbase + 0.24 * res + 0.14 * mk + 0.06 * t.prestige, 5, 100);
}
/**
 * Facturación anual posible con todos los lugares vendidos. La curva es muy empinada arriba porque la real lo es, y tiene un piso: estar en
 * la grilla ya vale. En 2025 Ferrari y Mercedes facturaron entre 835 y 926 M, Williams 322, Racing Bulls 309, Audi 290 y Haas entre 199 (Forbes)
 * y 259 (Sportico, BlackBook), con unos 100 de premios los dos últimos. El piso sale de ahí; fuentes en docs/creditos/negocio.md.
 */
export function marketPotentialM(s: GameState, team: TeamId, year = s.year): number {
  const com = 0.93 + 0.14 * staffEffect(s, team, 'commercialDirector') / 100, mk = 0.78 + 0.22 * clamp(funding(s, team, 'marketing'), 0, 1.5);
  return (102 + 483 * (heat(s, team) / 100) ** 3.6) * com * mk * (biz(s).market || 1) * grown(year, SPONSOR_GROWTH, SPONSOR_GROWTH_LATE);
}
export const slotValueM = (s: GameState, team: TeamId, slot: number, year = s.year): number => marketPotentialM(s, team, year) * SLOTS[slot]!.share;

// ───────────── Lugares y rubros ─────────────
/** Rubros que compiten entre sí aunque lleven nombre distinto. */
const GROUP: Record<string, string> = { 'pagos-digitales': 'dinero', 'finanzas-personales': 'dinero', banca: 'dinero', 'software-de-viajes': 'viajes', turismo: 'viajes', 'agua-mineral': 'agua', hidratacion: 'agua', bebidas: 'agua', calzado: 'ropa', 'ropa-deportiva': 'ropa', nube: 'nube', software: 'nube', videojuegos: 'juegos', simuladores: 'juegos', energia: 'energia', 'energia-renovable': 'energia' };
const sectorOf = (id: string): string | undefined => { const x = brand(id)?.sector; return x ? GROUP[x] ?? x : undefined; };
/** Marcas que el dueño no acepta: compiten con su propio negocio. */
const OWNER_BLOCK: Partial<Record<OwnerKind, string[]>> = { energyDrink: ['bebida-energizante', 'agua'], manufacturer: ['movilidad-electrica', 'motocicletas'] };
export const ownerBlocks = (s: GameState, team: TeamId, sponsorId: string): boolean => { const o = biz(s).owners[team], x = sectorOf(sponsorId); return !!o && !!x && (OWNER_BLOCK[o.kind] ?? []).includes(x); };
export const slotFree = (t: Team, slot: number, from: number, until: number, except?: Id): boolean => !t.finance.deals.some(d => d.slot === slot && d.id !== except && d.from <= until && d.until >= from);
/** Marca con la que choca por rubro, o null. */
export function conflict(t: Team, sponsorId: string, from: number, until: number, except?: Id): string | null {
  const sec = sectorOf(sponsorId);
  const d = t.finance.deals.find(x => x.id !== except && x.from <= until && x.until >= from && (x.sponsorId === sponsorId || (!!sec && sectorOf(x.sponsorId) === sec)));
  return d ? d.sponsorId : null;
}
const usage = (s: GameState, sid: string): { n: number; big: boolean } => {
  let n = 0, big = false; for (const t of allTeams(s)) for (const d of t.finance.deals) if (d.sponsorId === sid && d.until >= s.year) { n++; if (d.tier === 'title' || d.tier === 'major') big = true; } return { n, big };
};
const maxTeams = (): number => (SPONSORS.length >= 120 ? 2 : SPONSORS.length >= 60 ? 4 : 6);

function pickBrand(s: GameState, team: TeamId, tier: Tier, valueM: number, from: number, until: number): RawSponsor | null {
  const t = T(s, team), rank = TIER_RANK[tier], pool = SPONSORS.filter(b => {
    const r = TIER_RANK[b.tier]; if (tier === 'supplier' ? r > 1 : tier === 'title' ? r < 2 : !(r === rank || r === rank + 1)) return false;
    if (b.minReputation > t.reputation + 6 || ownerBlocks(s, team, b.id) || conflict(t, b.id, from, until) || t.finance.offers.some(o => o.sponsorId === b.id)) return false;
    const u = usage(s, b.id); return u.n < maxTeams() && !(rank === 3 && u.big);
  });
  if (!pool.length) return null;
  return weighted(s, pool, b => {
    const [lo, hi] = b.valueM, off = valueM < lo ? lo / valueM : valueM > hi ? valueM / hi : 1;
    return (1 / off ** 2) * (TIER_RANK[b.tier] === rank ? 1 : TIER_RANK[b.tier] < rank ? 0.12 : 0.45) * (0.5 + 1 - Math.abs(b.prestige - t.reputation) / 100) / (1 + usage(s, b.id).n * 0.8);
  });
}

// ───────────── Objetivos ─────────────
function makeObjectives(s: GameState, team: TeamId, b: RawSponsor, tier: Tier, annualM: number, ambitious: number): SponsorObjective[] {
  const n = tier === 'title' ? 3 : tier === 'major' ? 2 : chance(s, 0.6) ? 1 : 0, out: SponsorObjective[] = [], N = s.teamOrder.length, p = clamp(Math.round(formPos(s, team)), 1, N);
  const keys = [...new Set([...b.prefers, 'constructorsPos' as const, 'pointsInRace' as const])], rounds = s.season.rounds.length || 24;
  for (const key of keys) {
    if (out.length >= n) break;
    const e = clamp(p - 1.2 * ambitious, 1, N); // puesto que la marca espera
    const pts = clamp(1.05 - e / (N + 1), 0.1, 0.95);
    let target = 0, ref: string | undefined, by: 'race' | 'season' = 'season';
    switch (key) {
      case 'constructorsPos': target = Math.max(1, Math.round(e)); break;
      case 'pointsInRace': target = Math.max(2, Math.round(rounds * pts * 0.95)); break;
      case 'qTop10': target = Math.max(3, Math.round(rounds * 2 * pts * 0.85)); break;
      case 'finishAbove': target = clamp(Math.round(e * 1.7), 1, 16); by = 'race'; break;
      case 'podiums': if (e > 5.5) continue; target = Math.max(1, Math.round((6 - e) * 3.4)); break;
      case 'wins': if (e > 3.2) continue; target = Math.max(1, Math.round((4 - e) * 2)); break;
      case 'noDnf': target = Math.round(rounds * 0.72); break;
      case 'media': target = Math.max(1, Math.round(EVENTS_PER_YEAR[tier] * 0.85)); break;
      case 'beatTeam': {
        const rivals = s.teamOrder.filter(id => id !== team && Math.abs(formPos(s, id) - p) <= 2.5); if (!rivals.length) continue;
        ref = rivals[rndInt(s, 0, rivals.length - 1)]; target = 1; break;
      }
    }
    if (out.some(o => o.key === key)) continue;
    const w = rndRange(s, 0.05, 0.11) * (1 + 0.35 * ambitious);
    out.push({ key, target, by, ...(ref ? { ref } : {}), bonusM: round(annualM * w, 2), penaltyM: round(annualM * w * rndRange(s, 0.35, 0.75), 2), progress: 0 });
  }
  return out;
}

// ───────────── Ofertas ─────────────
export interface OfferOpts { quality?: number; days?: number; from?: number; sponsorId?: Id; valueK?: number }
export function makeOffer(s: GameState, team: TeamId, slot: number, o: OfferOpts = {}): SponsorOffer | null {
  const t = T(s, team), tier = SLOTS[slot]!.tier, from = o.from ?? (monthOf(s.date) >= 10 ? s.year + 1 : s.year), years = tier === 'title' ? rndInt(s, 2, 5) : tier === 'major' ? rndInt(s, 1, 4) : rndInt(s, 1, 3), until = from + years - 1;
  if (!slotFree(t, slot, from, until)) return null;
  const v0 = slotValueM(s, team, slot, from), b = o.sponsorId ? brand(o.sponsorId) : pickBrand(s, team, tier, v0, from, until); if (!b) return null;
  const [lo, hi] = b.valueM, k = infl(from, 0.03), capped = clamp(v0, lo * k * 0.7, hi * k * 1.2), fair = v0 ** 0.75 * capped ** 0.25 * (o.valueK ?? 1) * rndRange(s, 0.9, 1.08);
  const annualM = round(fair * rndRange(s, 0.84, 0.96) * (1 + 0.05 * (o.quality ?? 0)), 2), id = newId(s, 'sp');
  const events = Math.max(1, Math.round(EVENTS_PER_YEAR[tier] * rndRange(s, 0.8, 1.3) * (b.style.includes('masivo') ? 1.2 : 1)));
  const offer: SponsorOffer = {
    id, sponsorId: b.id, tier, annualM, from, until, objectives: makeObjectives(s, team, b, tier, annualM, rndRange(s, 0, 1)), satisfaction: 62, slot,
    expires: addDays(s.date, o.days ?? rndInt(s, 18, 32)), rounds: tier === 'title' ? 4 : 3, demands: events,
  };
  t.finance.offers.push(offer); biz(s).offers[id] = { reserveM: round(fair * rndRange(s, 1.02, 1.2) * (1 + 0.04 * (o.quality ?? 0)), 2), mood: 70, events };
  return offer;
}
const openSlots = (s: GameState, t: Team): { slot: number; from: number }[] => {
  const out: { slot: number; from: number }[] = [], m = monthOf(s.date);
  SLOTS.forEach((_, slot) => {
    const busyNow = t.finance.deals.some(d => d.slot === slot && d.from <= s.year && d.until >= s.year), busyNext = !slotFree(t, slot, s.year + 1, s.year + 1);
    if (t.finance.offers.some(o => o.slot === slot && biz(s).offers[o.id]?.renewalOf)) return;
    if (!busyNow && m < 10) out.push({ slot, from: s.year }); else if (!busyNext && m >= 9) out.push({ slot, from: s.year + 1 });
  });
  return out;
};
/** Lunes: vencen ofertas y llegan nuevas. `boost` viene de una gira comercial. */
export function weeklyOffers(s: GameState): void {
  for (const t of allTeams(s)) {
    expireOffers(s, t);
    if (biz(s).crisis[t.id]?.stage === 'admin' && !chance(s, 0.3)) continue;
    const h = heat(s, t.id), hunt = Number(s.flags[`biz.hunt.${t.id}`] ?? 0);
    for (const o of openSlots(s, t)) {
      if (t.finance.offers.filter(x => x.slot === o.slot).length >= 2 || t.finance.offers.length >= 6) continue;
      const p = 0.17 * (0.45 + h / 90) * (SLOTS[o.slot]!.tier === 'title' ? 0.65 : 1) * (1 + hunt) * (0.7 + 0.3 * clamp(funding(s, t.id, 'marketing'), 0, 1.6));
      if (chance(s, clamp(p, 0, 0.7))) { const of = makeOffer(s, t.id, o.slot, { from: o.from, quality: Math.min(2, hunt * 1.5) }); if (of && t.isPlayer) offerMail(s, of); }
    }
    if (hunt > 0) { const v = hunt - 0.25; if (v <= 0.01) delete s.flags[`biz.hunt.${t.id}`]; else s.flags[`biz.hunt.${t.id}`] = v; }
    autoSponsors(s, t.id);
  }
}
function offerMail(s: GameState, o: SponsorOffer): void {
  if (delegated(s, 'sponsors', { costM: o.annualM })) return;
  mail(s, 'sponsorOffer', { patrocinador: brandName(o.sponsorId), lugar: SLOTS[o.slot]!.name.toLowerCase(), monto: dinero(o.annualM), hasta: o.until, dias: diffDays(s.date, o.expires), eventos: o.demands }, { kind: 'sponsor', link: { screen: 'sponsors', id: o.id } });
}
function expireOffers(s: GameState, t: Team): void {
  const b = biz(s);
  t.finance.offers = t.finance.offers.filter(o => { if (o.expires >= s.date) return true; delete b.offers[o.id]; return false; });
}
const findOffer = (s: GameState, team: TeamId, id: Id): SponsorOffer | undefined => T(s, team).finance.offers.find(o => o.id === id);

/** Una ronda de negociación. La marca tiene un máximo que no muestra; pedir de más enfría la charla. */
export function counter(s: GameState, team: TeamId, id: Id, askM: number): ActionResult<SponsorOffer> {
  const o = findOffer(s, team, id), m = biz(s).offers[id]; if (!o || !m) return fail('Esa oferta ya no está sobre la mesa.');
  if (!(askM > 0)) return fail('Pedí un monto válido.');
  if (askM <= o.annualM) return fail(`Ya te ofrecen ${dinero(o.annualM)} por año: pedí más o firmá.`);
  if (o.rounds <= 0) return fail('No van a mover más el número. Firmá o dejala pasar.');
  const t = T(s, team), skill = (t.isPlayer ? s.manager.skills.negotiation : staffEffect(s, team, 'teamPrincipal')) * 0.5 + staffEffect(s, team, 'commercialDirector') * 0.5, max = m.reserveM * (0.98 + 0.08 * skill / 100);
  o.rounds--; const r = askM / max;
  if (r <= 1) { m.mood -= 4; o.annualM = round(askM, 2); return ok(o, 'spo.counter.accepted'); }
  m.mood -= clamp((r - 1) * 160, 6, 60);
  if (m.mood <= 0 || (r > 1.5 && chance(s, 0.6))) { drop(s, team, id); return fail(`${brandName(o.sponsorId)} se levantó de la mesa: el pedido les pareció fuera de lugar.`); }
  const step = r < 1.12 ? 0.65 : r < 1.3 ? 0.4 : 0.15; o.annualM = round(o.annualM + (max - o.annualM) * step, 2);
  return ok(o, o.rounds > 0 ? 'spo.counter.improved' : 'spo.counter.final');
}
function drop(s: GameState, team: TeamId, id: Id): void { const t = T(s, team); t.finance.offers = t.finance.offers.filter(o => o.id !== id); delete biz(s).offers[id]; }
export function rejectOffer(s: GameState, team: TeamId, id: Id): ActionResult { if (!findOffer(s, team, id)) return fail('Esa oferta ya no está sobre la mesa.'); drop(s, team, id); return ok(); }

export function sign(s: GameState, team: TeamId, id: Id): ActionResult {
  const t = T(s, team), o = findOffer(s, team, id), b = biz(s), m = b.offers[id]; if (!o || !m) return fail('Esa oferta ya no está sobre la mesa.');
  if (!slotFree(t, o.slot, o.from, o.until, m.renewalOf)) return fail(`El lugar «${SLOTS[o.slot]!.name}» ya está vendido para esas temporadas.`);
  const c = conflict(t, o.sponsorId, o.from, o.until, m.renewalOf); if (c) return fail(`Choca con ${brandName(c)}: mismo rubro y contrato con exclusividad.`);
  const deal: SponsorDeal = { id: o.id, sponsorId: o.sponsorId, tier: o.tier, annualM: o.annualM, from: o.from, until: o.until, objectives: o.objectives, satisfaction: o.satisfaction, slot: o.slot };
  t.finance.deals.push(deal); b.deals[o.id] = newMeta(s, team, m.events); drop(s, team, id);
  // firma a mitad de trimestre: entra la parte proporcional
  if (o.from === s.year) { const q = `${s.year}-${String(Math.floor((monthOf(s.date) - 1) / 3) * 3 + 1).padStart(2, '0')}-15`, gone = diffDays(q, s.date); if (gone > 0) addLedger(s, team, 'sponsor', o.annualM / 4 * clamp(1 - gone / 91, 0, 1), { inCap: false, noteKey: 'led.sponsorQuarter' }); }
  if (o.tier === 'title' || o.tier === 'major') boardEvent(s, team, o.tier === 'title' ? 3.5 : 1.2, 'board.sponsorSigned');
  if (t.isPlayer && (o.tier === 'title' || o.tier === 'major')) logDecision(s, { kind: 'sponsor', summaryKey: 'dec.sponsorSigned', vars: { patrocinador: brandName(o.sponsorId), monto: dinero(o.annualM), hasta: o.until }, expected: { metric: `biz:sponsorSat:${o.id}`, value: 60, lo: 45, hi: 80 }, reviewOn: addDays(s.date, 210) });
  if (o.tier === 'title') bizNews(s, m.renewalOf ? 'sponsorRenewed' : 'sponsorTitle', team, { patrocinador: brandName(o.sponsorId), n: o.until }, 0.3);
  return ok();
}
const newMeta = (s: GameState, team: TeamId, events: number): DealMeta => ({ events, eventsDone: 0, eventsDue: 0, signedPos: clamp(Math.round(formPos(s, team)), 1, 20), satLog: [] });

/** El director comercial (o la IA) maneja la cartera: negocia una vez, compara contra el valor del lugar y firma. */
export function autoSponsors(s: GameState, team: TeamId): void {
  const t = T(s, team), q = t.isPlayer ? staffEffect(s, team, 'commercialDirector') / 100 : aiQuality(s) * (0.7 + 0.3 * staffEffect(s, team, 'commercialDirector') / 100);
  for (const o of [...t.finance.offers].sort((a, b) => b.annualM - a.annualM)) {
    const m = biz(s).offers[o.id]; if (!m || !t.finance.offers.includes(o)) continue;
    if (t.isPlayer && !delegated(s, 'sponsors', { costM: o.annualM })) continue;
    if (!m.counter) { m.counter = true; counter(s, team, o.id, round(o.annualM * (1.03 + 0.12 * q * rnd(s)), 2)); continue; }
    if (!t.finance.offers.includes(o)) continue;
    const want = m.renewalOf ? 0.55 : 0.68, short = t.finance.cashM < 0 ? 0.25 : 0;
    if (o.annualM >= slotValueM(s, team, o.slot, o.from) * (want - short) || diffDays(s.date, o.expires) < 7) { const r = sign(s, team, o.id); if (!r.ok) drop(s, team, o.id); else if (t.isPlayer) reportDelegated(s, 'sponsors', `Firmamos con ${brandName(o.sponsorId)}: ${dinero(o.annualM)} por año hasta ${o.until}.`); }
  }
}

// ───────────── Vida del contrato ─────────────
/** Cambia la satisfacción. Sin `sponsorId`, la de todos los contratos vigentes. */
export function sponsorSat(s: GameState, team: TeamId, delta: number, sponsorId?: string, key = 'spo.media'): void {
  if (!s.teams[team] || !Number.isFinite(delta) || !delta) return;
  for (const d of activeDeals(s, team)) {
    if (sponsorId && d.sponsorId !== sponsorId && d.id !== sponsorId) continue;
    d.satisfaction = clamp(d.satisfaction + (delta > 0 ? delta * clamp(1.65 - d.satisfaction / 70, 0.25, 1) : delta), 0, 100); const m = (biz(s).deals[d.id] ??= newMeta(s, team, EVENTS_PER_YEAR[d.tier]));
    if (Math.abs(delta) >= 0.8) { m.satLog.unshift({ date: s.date, delta: round(delta, 1), key }); if (m.satLog.length > 10) m.satLog.length = 10; }
  }
}
export function sponsorsAfterRound(s: GameState): void {
  const r = lastDoneRound(s), race = r?.results.RACE; if (!r || !race) return;
  for (const t of allTeams(s)) {
    const mine = race.classification.filter(c => c.teamId === t.id), fin = mine.filter(c => c.status === 'finished'), best = fin.length ? Math.min(...fin.map(c => c.pos)) : 20;
    const q3 = r.results.Q?.classification.filter(c => c.teamId === t.id && c.pos <= 10).length ?? 0, pts = sum(mine.map(c => c.points)) + sum((r.results.SPRINT?.classification ?? []).filter(c => c.teamId === t.id).map(c => c.points));
    for (const d of activeDeals(s, t.id)) {
      const m = (biz(s).deals[d.id] ??= newMeta(s, t.id, EVENTS_PER_YEAR[d.tier])), exp = clamp(1 + (m.signedPos - 1) * 1.65, 1, 18);
      const x = clamp((exp - best) / 5, -1.1, 1.1); sponsorSat(s, t.id, x * 1.3, d.id, x > 0 ? 'spo.resultGood' : 'spo.resultBad');
      if (best <= 3 && m.signedPos > 2) sponsorSat(s, t.id, best === 1 ? 3 : 1.8, d.id, 'spo.podium');
      if (mine.length > 1 && !fin.length) sponsorSat(s, t.id, -1.5, d.id, 'spo.dnf');
      d.satisfaction += (56 - d.satisfaction) * 0.012;
      for (const ob of d.objectives) {
        if (ob.key === 'podiums') ob.progress += fin.filter(c => c.pos <= 3).length; else if (ob.key === 'wins') ob.progress += best === 1 ? 1 : 0;
        else if (ob.key === 'pointsInRace') ob.progress += pts > 0 ? 1 : 0; else if (ob.key === 'qTop10') ob.progress += q3; else if (ob.key === 'noDnf') ob.progress += mine.length > 0 && fin.length === mine.length ? 1 : 0;
        else if (ob.key === 'finishAbove') ob.progress += best <= ob.target ? 1 : 0; else if (ob.key === 'media') ob.progress = m.eventsDone; else if (ob.key === 'constructorsPos') ob.progress = teamStanding(s, t.id)?.pos ?? 0;
        else if (ob.key === 'beatTeam') ob.progress = (teamStanding(s, t.id)?.pos ?? 99) < (teamStanding(s, ob.ref ?? '')?.pos ?? 99) ? 1 : 0;
        if (['podiums', 'wins', 'pointsInRace', 'qTop10', 'noDnf', 'media'].includes(ob.key)) ob.done = ob.progress >= ob.target;
      }
    }
  }
}
/** Mes: actos con pilotos, trato en el circuito, tono de la prensa, quiebras y rescisiones. */
export function sponsorsMonth(s: GameState): void {
  for (const t of allTeams(s)) {
    const ds = teamDrivers(s, t), host = clamp(funding(s, t.id, 'hospitality'), 0, 1.6), recent = s.news.filter(n => n.about.includes(t.id) && diffDays(n.date, s.date) <= 30);
    const tone = recent.length ? clamp(sum(recent.map(n => n.tone)) / recent.length, -1, 1) : 0, mk = ds.length ? sum(ds.map(d => d.marketability)) / ds.length : 40; let load = 0;
    for (const d of [...activeDeals(s, t.id)]) {
      const m = (biz(s).deals[d.id] ??= newMeta(s, t.id, EVENTS_PER_YEAR[d.tier]));
      const before = Math.floor(m.eventsDue); m.eventsDue += m.events / 12; const n = Math.floor(m.eventsDue) - before; m.eventsDone += n; load += n;
      let x = (host - 1) * 2.2 + tone * 1.2 + (mk - 55) / 40; if (n) x += 0.5; x = clamp(x, -4, 3); sponsorSat(s, t.id, x, d.id, tone < -0.3 ? 'spo.scandal' : n ? 'spo.eventDone' : 'spo.media');
      const b = brand(d.sponsorId);
      if (b && chance(s, b.risk * 0.0022)) { endDeal(s, t, d); bizNews(s, 'sponsorBroke', t.id, { patrocinador: brandName(d.sponsorId) }, -0.4); if (t.isPlayer) mail(s, 'sponsorBroke', { patrocinador: brandName(d.sponsorId), monto: dinero(d.annualM) }, { kind: 'sponsor', urgent: true }); boardEvent(s, t.id, d.tier === 'title' ? -4 : -1, 'board.sponsorLost'); continue; }
      if (d.satisfaction < 14 && m.warned) { endDeal(s, t, d); boardEvent(s, t.id, d.tier === 'title' ? -7 : d.tier === 'major' ? -3 : -1, 'board.sponsorLost'); bizNews(s, 'sponsorLeft', t.id, { patrocinador: brandName(d.sponsorId) }, -0.5); if (t.isPlayer) mail(s, 'sponsorLeft', { patrocinador: brandName(d.sponsorId), monto: dinero(d.annualM) }, { kind: 'sponsor', urgent: true }); }
      else if (d.satisfaction < 26 && !m.warned) { m.warned = true; if (t.isPlayer) mail(s, 'sponsorWarn', { patrocinador: brandName(d.sponsorId), causa: worstCause(m) }, { kind: 'sponsor', link: { screen: 'sponsors', id: d.id } }); }
      else if (d.satisfaction > 40) m.warned = false;
    }
    // cada acto cansa a los pilotos; los tímidos lo sufren más
    for (const d of ds) d.fatigue = clamp(d.fatigue + load * (d.traits.includes('mediaShy') ? 1.3 : 0.7), 0, 100);
  }
}
const CAUSE: Record<string, string> = { 'spo.resultBad': 'los resultados en pista', 'spo.dnf': 'los abandonos', 'spo.eventSkipped': 'los actos que no cumplimos', 'spo.scandal': 'la mala prensa', 'spo.objectiveMissed': 'los objetivos incumplidos', 'spo.media': 'la poca atención que reciben' };
const worstCause = (m: DealMeta): string => { const w = [...m.satLog].sort((a, b) => a.delta - b.delta)[0]; return (w && CAUSE[w.key]) ?? 'los resultados en pista'; };
export function endDeal(s: GameState, t: Team, d: SponsorDeal): void { t.finance.deals = t.finance.deals.filter(x => x.id !== d.id); delete biz(s).deals[d.id]; }

/** Fin de temporada: primas y penalidades de cada contrato. */
export function settleObjectives(s: GameState): void {
  for (const t of allTeams(s)) {
    const pos = teamStanding(s, t.id)?.pos ?? 99; let inM = 0, outM = 0, met = 0, missed = 0;
    for (const d of activeDeals(s, t.id)) for (const ob of d.objectives) {
      const rounds = s.season.rounds.filter(r => r.status === 'done').length || 1;
      const hit = ob.key === 'constructorsPos' ? pos <= ob.target : ob.key === 'beatTeam' ? pos < (teamStanding(s, ob.ref ?? '')?.pos ?? 99) : ob.key === 'finishAbove' ? ob.progress / rounds >= 0.5 : ob.progress >= ob.target;
      ob.done = hit; ob.failed = !hit; if (hit) { inM += ob.bonusM; met++; sponsorSat(s, t.id, 5, d.id, 'spo.objectiveMet'); } else { outM += ob.penaltyM; missed++; sponsorSat(s, t.id, -6, d.id, 'spo.objectiveMissed'); }
    }
    if (inM) addLedger(s, t.id, 'sponsor', inM, { inCap: false, noteKey: 'led.sponsorBonus' }); if (outM) addLedger(s, t.id, 'sponsor', -outM, { inCap: false, noteKey: 'led.sponsorPenalty' });
    if (t.isPlayer && met + missed) mail(s, 'sponsorSettle', { n: met, malos: missed, prima: dinero(inM), multa: dinero(outM) }, { kind: 'report', link: { screen: 'sponsors' } });
  }
}
/** 1 de septiembre: los que vencen deciden si quieren seguir. */
export function renewals(s: GameState): void {
  for (const t of allTeams(s)) for (const d of t.finance.deals.filter(x => x.until === s.year)) {
    if (d.satisfaction < 48 || t.finance.deals.some(x => x.slot === d.slot && x.from > s.year)) { if (t.isPlayer) mail(s, 'sponsorNoRenew', { patrocinador: brandName(d.sponsorId), lugar: SLOTS[d.slot]!.name.toLowerCase() }, { kind: 'sponsor' }); continue; }
    const o = makeOffer(s, t.id, d.slot, { sponsorId: d.sponsorId, from: s.year + 1, days: 60, valueK: 0.93 + 0.14 * (d.satisfaction - 48) / 52, quality: 0.3 }); if (!o) continue;
    biz(s).offers[o.id]!.renewalOf = d.id; o.satisfaction = clamp(d.satisfaction, 50, 85);
    if (t.isPlayer && !delegated(s, 'sponsors', { costM: o.annualM })) mail(s, 'sponsorRenew', { patrocinador: brandName(d.sponsorId), monto: dinero(o.annualM), antes: dinero(d.annualM), hasta: o.until }, { kind: 'sponsor', link: { screen: 'sponsors', id: o.id } });
  }
}
/** 1 de enero: salen los vencidos y los objetivos arrancan de cero. */
export function sponsorsNewYear(s: GameState): void {
  const b = biz(s); b.market = clamp(1 + (b.market - 1) * 0.6 + rndRange(s, -0.07, 0.07), 0.82, 1.18);
  for (const t of allTeams(s)) {
    for (const d of t.finance.deals.filter(x => x.until < s.year)) { if (d.tier === 'title' && !t.finance.deals.some(x => x.tier === 'title' && x.until >= s.year)) bizNews(s, 'sponsorLeft', t.id, { patrocinador: brandName(d.sponsorId) }, -0.2); endDeal(s, t, d); }
    for (const d of activeDeals(s, t.id)) {
      const m = b.deals[d.id]; if (m) { m.eventsDone = 0; m.eventsDue = 0; m.signedPos = Math.round((m.signedPos + formPos(s, t.id)) / 2); }
      // la marca ajusta las metas al nivel actual del equipo
      for (const ob of d.objectives) { ob.progress = 0; delete ob.done; delete ob.failed; if (ob.key === 'constructorsPos') ob.target = clamp(Math.round((ob.target + formPos(s, t.id)) / 2), 1, s.teamOrder.length); }
    }
  }
}
/** Rescindir por decisión propia: indemnización según lo que falta. */
export const dropCostM = (s: GameState, d: SponsorDeal): number => round(d.annualM * clamp(0.3 * (d.until - Math.max(s.year, d.from) + 1), 0.3, 0.9), 2);
export function dropDeal(s: GameState, team: TeamId, id: Id): ActionResult {
  const t = T(s, team), d = t.finance.deals.find(x => x.id === id); if (!d) return fail('Ese contrato ya no está vigente.');
  const c = dropCostM(s, d); if (t.finance.cashM < c) return fail(`Rescindir cuesta ${dinero(c)} y no hay caja para pagarlo.`);
  addLedger(s, team, 'sponsor', -c, { inCap: false, noteKey: 'led.sponsorBreak' }); endDeal(s, t, d); sponsorSat(s, team, -3, undefined, 'spo.rivalBrand'); if (d.tier === 'title' || d.tier === 'major') boardEvent(s, team, -3, 'board.sponsorLost');
  return ok();
}
/** Cartera inicial: casi todos los lugares vendidos, con vencimientos escalonados. */
export function initialDeals(s: GameState, team: TeamId, fill: number): void {
  const t = T(s, team);
  SLOTS.forEach((sl, slot) => {
    if (!chance(s, sl.tier === 'title' ? Math.min(1, fill + 0.08) : fill)) return;
    const o = makeOffer(s, team, slot, { from: s.year }); if (!o) return; const m = biz(s).offers[o.id]!; o.annualM = round((o.annualM + m.reserveM) / 2, 2);
    o.until = s.year + (sl.tier === 'title' ? rndInt(s, 1, 4) : rndInt(s, 0, 3)); o.satisfaction = rndInt(s, 52, 72);
    t.finance.offers = []; t.finance.deals.push({ id: o.id, sponsorId: o.sponsorId, tier: o.tier, annualM: o.annualM, from: o.from, until: o.until, objectives: o.objectives, satisfaction: o.satisfaction, slot }); biz(s).deals[o.id] = newMeta(s, team, m.events); delete biz(s).offers[o.id];
  });
}
