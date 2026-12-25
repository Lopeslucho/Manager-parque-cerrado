/**
 * Dirección técnica de la IA. Usa exactamente las mismas acciones, costos, plazos y cupos que el jugador (startFor, setFocusFor, restock,
 * upgradeFacilityFor…). La dificultad sólo cambia qué tan bien elige (ruido en la evaluación), nunca lo que recibe.
 */
import type { GameState, PartType, ProjectFocus, RoundState, Team } from '../../types/game';
import { diffDays } from '../../util/dates';
import { clamp, clamp01, smooth } from '../../util/math';
import { chance, hashSeed, normal, Rng, rnd } from '../../util/rng';
import { addLedger, aiQuality, aiTeams, allTeams, delegated, isShutdown, reportDelegated, teamStanding } from '../common';
import { atrWeekly } from './atr';
import { activeProjects, freeEngineers, hireFor, inDesign, partEngineers, projectCostM, refreshEta, runsNeeded, startFor, theoreticalGain, updateFor } from './develop';
import { engineerCapacity, equipmentYearM, FACILITIES, facLevel, upgradeCostM, upgradeFacilityFor } from './facilities';
import { restock, unitCostM, unitDays } from './factory';
import { biz } from './finance';
import { lapValue } from './lapgain';
import { specLevel } from './level';
import { con, PART_NAME, segundos } from './mails';
import { setFocusFor } from './nextcar';
import { canBeTrackPart, PARTS, PART_TYPES, priceIndex, SHARE, type Ambition } from './parts';

/** Fechas donde la F1 real concentra los paquetes, de la más a la menos habitual. */
const WINDOWS = ['barcelona', 'silverstone', 'miami', 'montreal', 'hungaroring', 'zandvoort', 'cota', 'singapore', 'suzuka'];
const u01 = (v: number | undefined, d = 0.5): number => (v === undefined || !Number.isFinite(v) ? d : clamp01(v > 1 ? v / 100 : v));
export const profile = (t: Team): { risk: number; spend: number; patience: number; next: number } => {
  const a = t.aiProfile, y = t.tech?.style, spend = u01(a?.spend), o = y ?? { risk: u01(a?.risk), spend, patience: u01(a?.patience), next: u01(a?.devFocusNext) };
  return { ...o, spend: (o.spend + spend) / 2 }; // cuánto aflojan los dueños también pesa
};

/** Elige en qué fechas va a llevar paquetes: muchos y chicos, o pocos y grandes, según el estilo. */
export function planSeason(s: GameState, t: Team): void {
  const p = profile(t), g = new Rng(hashSeed(s.seed, t.id, s.year, 'plan')), rounds = s.season.rounds.filter(r => r.status === 'future'), last = s.season.rounds.length;
  const n = Math.round(clamp(2.7 + 2.8 * p.spend + 1.6 * (1 - p.patience) + g.normal(0, 0.4), 3, 7));
  const score = (r: RoundState): number => { const i = WINDOWS.indexOf(r.circuit); return (i < 0 ? 0 : 1.6 - i * 0.12) + g.normal(0, 0.45) + (r.sprint ? -0.25 : 0); };
  const sorted = rounds.filter(r => r.round >= 3 && r.round <= last - 4).map(r => ({ r, v: score(r) })).sort((a, b) => b.v - a.v), chosen: RoundState[] = [];
  for (const { r } of sorted) { if (chosen.length >= n) break; if (chosen.every(c => Math.abs(diffDays(c.dates[0], r.dates[0])) >= 19)) chosen.push(r); }
  t.tech!.plan = chosen.sort((a, b) => a.round - b.round).map(r => ({ year: s.year, round: r.round, circuit: r.circuit, projects: [] }));
}
const roundOf = (s: GameState, n: number): RoundState | undefined => s.season.rounds.find(r => r.round === n);

interface Pick { type: PartType; ambition: Ambition; focus: ProjectFocus; gain: number; cost: number }
/** Mejores proyectos disponibles hoy, por ganancia estimada contra costo. El ruido es la calidad de decisión. */
function options(s: GameState, t: Team, ambition: Ambition): Pick[] {
  const lvl = specLevel(s, t.id, 'believed'), p = profile(t), noise = 0.35 * (1.15 - aiQuality(s)), out: Pick[] = [];
  const busy = new Set(activeProjects(t).filter(x => !x.trackType).map(x => x.type));
  for (const type of PART_TYPES) {
    if (busy.has(type) || (type === 'chassis' && ambition !== 'major')) continue;
    let focus: ProjectFocus = 'balanced', bonus = 0;
    const rel = lvl.reliability ?? 70, over = lvl.weightOver ?? 0;
    if (rel < 66 && (SHARE[type].reliability ?? 0) >= 0.12) { focus = 'reliability'; bonus = (66 - rel) * 0.006 * (SHARE[type].reliability ?? 0) * 6; }
    else if (over > 4 && (SHARE[type].weightOver ?? 0) >= 0.12) { focus = 'weight'; }
    else if ((lvl.tyreDeg ?? 70) < 62 && type === 'suspension') focus = 'tyres';
    else if (p.risk > 0.65 && type === 'floor') focus = 'peak';
    const amb: Ambition = ambition === 'major' && p.risk > 0.55 && type !== 'chassis' && roomLeft(t, lvl, type) < 5 ? 'concept' : ambition;
    const gain = lapValue(theoreticalGain(s, t, { type, ambition: amb, focus, legalityRisk: p.risk * 0.45 }), { race: true }) + bonus;
    const cost = projectCostM(s, t, { type, ambition: amb, rush: false }) + 4 * unitCostM(s, t, type, false);
    out.push({ type, ambition: amb, focus, gain: gain * (1 + normal(s, 0, noise)), cost });
  }
  // valor por millón, con peso extra a la ganancia bruta: el túnel también es escaso
  return out.filter(o => o.gain > (ambition === 'minor' ? 0.01 : 0.03)).sort((a, b) => b.gain / (b.cost + 1.6) - a.gain / (a.cost + 1.6));
}
const roomLeft = (t: Team, lvl: Record<string, number | undefined>, type: PartType): number => { let v = 0, w = 0; for (const a of ['aeroLow', 'aeroMid', 'aeroHigh', 'dragEff', 'mech'] as const) { const k = SHARE[type][a] ?? 0; v += k * ((t.tech!.ceiling[a] ?? 90) - (lvl[a] ?? 60)); w += k; } return w ? v / w : 10; };

const yearLeft = (s: GameState): number => clamp(diffDays(s.date, `${s.year}-12-31`) / 365, 0.02, 1);
/** Plata para proyectos nuevos, después de reservar repuestos, choques y el auto que viene. */
export function devMoney(s: GameState, t: Team): number {
  const b = biz.techBudget(s, t.id), left = yearLeft(s), committed = activeProjects(t).reduce((a, p) => a + (p.costM - p.spentM) + (p.stage === 'manufacture' ? 0 : 3 * unitCostM(s, t, p.type, false)), 0);
  // con presupuesto chico la reserva se achica en proporción: un equipo pobre estira los repuestos, no deja de desarrollar
  const total = Math.min(b.capRoomM, b.cashRoomM, b.planM); return Math.min(total - committed - Math.min(17 * left + 5 * Math.min(1, 4 * left), Math.max(0, total) * 0.5), b.capRoomM - committed - 8 * left);
}

function launchPackage(s: GameState, t: Team, plan: NonNullable<Team['tech']>['plan'][number], progress = 0): void {
  const r = roundOf(s, plan.round); if (!r) return;
  const rest = t.tech!.plan.filter(x => !x.projects.length && x.round >= plan.round).length, money = devMoney(s, t) / Math.max(1, rest) * 1.2;
  const days = diffDays(s.date, r.dates[0]), ambition: Ambition = days > 58 ? 'major' : 'minor', opts = options(s, t, ambition), max = profile(t).patience > 0.6 ? 5 : 4;
  let spent = 0;
  for (const o of opts) {
    if (plan.projects.length >= max || (plan.projects.length >= 1 && spent + o.cost > money) || money < 1) break;
    const opt = PARTS[o.type].optEng[o.ambition], eng = Math.min(opt, Math.floor(freeEngineers(t))); if (eng < opt * 0.4) break;
    // lo que falta en el que tiene plata son manos: paga horas extra y talleres de afuera para liberar gente antes
    const rush = money > 2 * (spent + o.cost * 1.35);
    const res = startFor(s, t.id, { type: o.type, forYear: s.year, focus: o.focus, ambition: o.ambition, atrPerWeek: Math.max(1, runsNeeded(o) / Math.max(3, days / 7 - 3)), engineers: eng, rush, legalityRisk: clamp(profile(t).risk * 0.45 + normal(s, 0, 0.08), 0, 0.8) }, { qty: 2, targetRound: plan.round });
    if (res.ok) { plan.projects.push(res.value); spent += o.cost; if (progress > 0) { const pr = t.projects.find(x => x.id === res.value)!; pr.workDone = pr.workTotal * progress; pr.progress = progress; pr.spentM = pr.costM * progress; } }
  }
}
/** Reparte ingenieros y túnel entre lo que está en marcha, según lo que falta y para cuándo. */
function balance(s: GameState, t: Team): void {
  const act = inDesign(t); if (!act.length) return;
  const wk = atrWeekly(s, t.id), budget = wk.runs * (1 - t.nextCar.focusPct / 100);
  const need = act.map(p => { const r = p.targetRound ? roundOf(s, p.targetRound) : undefined, days = Math.max(12, (r && r.status === 'future' ? diffDays(s.date, r.dates[0]) : 45) - unitDays(t, p.type, p.rush)), left = 1 - p.workDone / p.workTotal; return { p, runs: runsNeeded(p) * left / (days / 7), eng: PARTS[p.type].optEng[p.ambition] * clamp(left * 60 / days, 0.5, 1.5), days }; });
  const totR = need.reduce((a, n) => a + n.runs, 0) || 1, totE = need.reduce((a, n) => a + n.eng, 0) || 1, eng = partEngineers(t);
  for (const n of need) n.p.engineers = 4; // se libera todo y se vuelve a repartir
  for (const n of need) {
    updateFor(s, t.id, n.p.id, { atrPerWeek: runsNeeded(n.p) > 0 ? Math.max(0.5, budget * n.runs / totR) : 0, engineers: Math.max(4, Math.min(Math.floor(PARTS[n.p.type].optEng[n.p.ambition] * 1.5), Math.floor((eng - 4 * need.length) * n.eng / totE) + 4)) });
    if (!n.p.rush && n.p.targetRound && profile(t).risk > 0.55 && n.p.workDone / n.p.workTotal > 0.55) { refreshEta(s, t, n.p); const r = roundOf(s, n.p.targetRound); if (r && n.p.eta > r.dates[0] && diffDays(r.dates[0], n.p.eta) < 12 && devMoney(s, t) > 1.5) updateFor(s, t.id, n.p.id, { rush: true }); }
  }
}

/** Cuánto del equipo ya trabaja en el auto que viene. */
export function wantedFocus(s: GameState, t: Team): number {
  const p = profile(t), y = diffDays(`${s.year}-01-01`, s.date) / 365, rs = s.nextRegs.reset, big = clamp01((1 - (rs.aeroMid ?? 1)) * 3 + (1 - (rs.aeroHigh ?? 1)) * 0.5);
  const base = 7 + 66 * smooth((y - 0.24 + 0.14 * (p.next - 0.5) + 0.12 * big) / 0.62), me = teamStanding(s, t.id), done = s.season.rounds.filter(r => r.status === 'done').length;
  let adj = 0;
  if (me && done >= 6 && me.pos > 0) {
    const l = s.season.teams, ahead = l.find(r => r.pos === me.pos - 1), behind = l.find(r => r.pos === me.pos + 1), near = Math.min(ahead ? ahead.points - me.points : 999, behind ? me.points - behind.points : 999), scale = 12 + me.points * 0.12;
    adj = near < scale ? -9 : near > scale * 3 ? 9 : 0; // pelea viva contra puesto resuelto
    if (me.pos <= 2 && near < scale * 2) adj -= 5;
  }
  if (s.season.rounds.every(r => r.status !== 'future')) return 92;
  return Math.round(clamp(base + adj + 12 * big, 4, 92));
}

export function aiWeek(s: GameState): void {
  if (isShutdown(s)) return;
  for (const t of allTeams(s)) {
    // el equipo del jugador entra sólo si delegó las piezas; el foco en el auto que viene y el concepto siguen siendo suyos
    if (!t.tech || (t.isPlayer && !delegated(s, 'parts'))) continue;
    const before = new Set(t.projects.map(p => p.id));
    const want = wantedFocus(s, t); if ((!t.isPlayer || s.manager.unemployed) && Math.abs(want - t.nextCar.focusPct) >= 3) setFocusFor(s, t, want);
    if (!t.tech.plan.some(p => p.year === s.year)) planSeason(s, t);
    for (const pk of t.tech.plan) {
      if (pk.projects.length || pk.year !== s.year) continue;
      const r = roundOf(s, pk.round); if (!r || r.status !== 'future') continue;
      const days = diffDays(s.date, r.dates[0]); if (days <= 98 && days >= 30) launchPackage(s, t, pk);
    }
    fillers(s, t); trackKits(s, t); balance(s, t); if (!t.isPlayer || delegated(s, 'manufacture')) restock(s, t);
    if (t.isPlayer) for (const p of t.projects) if (!before.has(p.id)) reportDelegated(s, 'parts', `Arrancó el proyecto ${con('de', PART_NAME[p.type])} (${segundos(lapValue(p.expected, { race: true }))} por vuelta previstos, US$ ${p.costM.toFixed(1).replace('.', ',')} M).`);
  }
}
/** Mejoras chicas entre paquetes, si sobran gente y plata. */
function fillers(s: GameState, t: Team): void {
  const p = profile(t), last = s.season.rounds.at(-1)?.dates[0] ?? `${s.year}-12-05`;
  if (diffDays(s.date, last) < 80 || inDesign(t).length >= 7 || freeEngineers(t) < 18 || rnd(s) > 0.32 + 0.4 * (1 - p.patience)) return;
  const pending = t.tech!.plan.filter(x => !x.projects.length).length; if (devMoney(s, t) < 3 + pending * 5) return;
  const o = options(s, t, 'minor')[0]; if (!o) return;
  startFor(s, t.id, { type: o.type, forYear: s.year, focus: o.focus, ambition: 'minor', atrPerWeek: Math.max(1, runsNeeded(o) / 5), engineers: Math.min(PARTS[o.type].optEng.minor, freeEngineers(t)), rush: devMoney(s, t) > 14 + pending * 14, legalityRisk: p.risk * 0.35 }, { qty: 2 });
}
/** Alerones de circuito: Monza casi todos; Mónaco, los que tienen margen. */
function trackKits(s: GameState, t: Team): void {
  for (const [circuit, kit] of [['monza', 'low'], ['monaco', 'high']] as const) {
    const r = s.season.rounds.find(x => x.circuit === circuit && x.status === 'future'); if (!r) continue;
    const days = diffDays(s.date, r.dates[0]); if (days > 72 || days < 50) continue;
    const type: PartType = 'rearWing'; if (!canBeTrackPart(type)) continue;
    if (t.designs.some(d => d.trackType === kit && d.year === s.year) || t.projects.some(p => p.trackType === kit && p.forYear === s.year)) continue;
    if (devMoney(s, t) < (kit === 'low' ? 2 : 7) || freeEngineers(t) < 10) continue;
    startFor(s, t.id, { type, forYear: s.year, focus: 'balanced', ambition: 'minor', trackType: kit, atrPerWeek: 3, engineers: Math.min(16, freeEngineers(t)), rush: false, legalityRisk: 0.1 }, { qty: 2, targetRound: r.round });
  }
}

export function aiMonth(s: GameState): void {
  if (isShutdown(s)) return;
  const sum = (t: Team): number => FACILITIES.reduce((a, k) => a + t.facilities[k].level, 0), usual = s.teamOrder.reduce((a, id) => a + sum(s.teams[id]!), 0) / s.teamOrder.length;
  for (const t of aiTeams(s)) {
    const p = profile(t), room = biz.techBudget(s, t.id);
    // el que tiene la fábrica muy por debajo del resto arma un plan de obras y los dueños ponen la mitad larga: sin eso el último no salía nunca (Haas sumó simulador con Toyota; Williams, 100 M de Dorilton)
    const behind = usual - sum(t) >= 8 && !biz.frozen(s, t.id), works = FACILITIES.filter(k => t.facilities[k].upgrading).length;
    // obras: sólo con caja holgada y de a una (dos, si hay que ponerse al día y la plata está)
    if (works < (behind && t.finance.cashM > 45 ? 2 : 1) && chance(s, behind ? 0.24 : 0.05 + 0.1 * p.spend)) {
      // sin escritorios libres no se puede crecer: la sede pasa primero
      const full = t.engineers + 14 > engineerCapacity(facLevel(t, 'hq')) && biz.projectedCapM(s, t.id) < t.finance.capLimitM - 10, w = { windTunnel: 1.25, cfd: 1.05, factory: 1.05, designOffice: 1.15, simulator: 0.95, pitTraining: 0.7, academy: 0.6, hq: full ? 4 : 0.6 };
      const k = [...FACILITIES].filter(x => t.facilities[x].level < 10).sort((a, b) => (10 - facLevel(t, b)) * w[b] - (10 - facLevel(t, a)) * w[a])[0];
      if (k) {
        const to = t.facilities[k].level + 1, price = upgradeCostM(k, to, s.year), grant = behind ? price * 0.6 : 0, cost = price - grant, capLeft = t.finance.capLimitM - biz.projectedCapM(s, t.id);
        // la caja sola no alcanza: la máquina nueva se amortiza dentro del tope todos los años
        if ((behind || room.cashRoomM - Math.max(0, room.planM) > cost * 1.5) && t.finance.cashM > cost * 1.6 + (behind ? 6 : 10) && capLeft > equipmentYearM(k, to, s.year) - equipmentYearM(k, to - 1, s.year) - 1) {
          if (grant) addLedger(s, t.id, 'owner', grant, { inCap: false, noteKey: 'led.ownerExtra' });
          if (!upgradeFacilityFor(s, t.id, k).ok && grant) addLedger(s, t.id, 'owner', -grant, { inCap: false, noteKey: 'led.ownerExtra' });
        }
      }
    }
    // plantel: crece si sobra tope, se achica si aprieta
    const cap = engineerCapacity(facLevel(t, 'hq')), over = biz.projectedCapM(s, t.id) - t.finance.capLimitM;
    // pasado del tope, primero se recorta desarrollo (adjustPlan); se despide cuando los sueldos ya no dejan casi nada para el auto
    const plan = (t.finance.budgetPlan.development ?? 0) + (t.finance.budgetPlan.manufacture ?? 0), thin = 58 * priceIndex(s.year);
    if (over > 3 && plan < thin && t.engineers > 150) hireFor(s, t.id, -Math.min(6, Math.ceil(over * 0.6)), cap);
    // con lugar en el tope y en la caja se contrata en serie: Williams pasó de 949 a 1.151 personas en 2025, Aston Martin de 845 a 996
    else if (over < -10 && room.cashRoomM > 25 && t.engineers + 4 <= cap && chance(s, 0.6)) hireFor(s, t.id, Math.min(cap - t.engineers, Math.round(clamp(-over * 0.25, 4, 14))), cap);
  }
}
/** Arranque de partida: cada equipo ya venía trabajando en su primer paquete (el jugador hereda el suyo). */
export function seedProjects(s: GameState): void {
  for (const id of s.teamOrder) {
    const t = s.teams[id]!; planSeason(s, t);
    const pk = t.tech!.plan[0], r = pk ? roundOf(s, pk.round) : undefined; if (!pk || !r) continue;
    const days = diffDays(s.date, r.dates[0]); if (days <= 130) { launchPackage(s, t, pk, clamp((100 - days) / 110, 0.05, 0.4)); balance(s, t); }
    if (t.isPlayer) t.tech!.plan = t.tech!.plan.slice(0, 1);
  }
}
