/** Intérprete de efectos declarativos. Escalas y destinos: ver docs/progreso/mundo.md y src/content/INDICE-PRENSA.md. */
import type { Actors } from '../../../content/types';
import type { DriverId, EffectSpec, FacilityKey, GameState, LedgerCat, PartDesign, PartType, Team, TeamId } from '../../types';
import { clamp } from '../../util/math';
import { dinero, signo } from '../../util/format';
import { addLedger, boardEvent, moraleEvent, player, relTeamsDelta } from '../common';
import { biz } from './neighbors';

export interface EffectCtx {
  actors?: Actors;
  /** clave de causa para registros (mor.*, board.*, press.*…) */
  reasonKey?: string;
  /** causa legible: «Charla con la prensa en Monza» */
  text?: string;
  /** multiplica las magnitudes (delegar en el jefe de prensa, etc.) */
  scale?: number;
}
/** Lo que pasó, listo para mostrar. */
export interface Applied { type: EffectSpec['type']; target?: string; delta: number; text: string; good: boolean }

const PARTS: readonly string[] = ['frontWing', 'rearWing', 'floor', 'sidepods', 'suspension', 'brakes', 'gearbox', 'chassis'];
const CLIMATE_LABEL = { pressure: 'Presión', unity: 'Unidad del equipo', leaks: 'Filtraciones', factoryMorale: 'Ánimo de la fábrica' } as const;

export function resolveTarget(target: string | undefined, a: Actors | undefined): string | undefined {
  if (!target?.startsWith('$')) return target;
  return a?.[target.slice(1) as keyof Actors];
}
/** Diseños montados en los autos de un equipo, el más dudoso primero. */
export function fittedDesigns(t: Team): PartDesign[] {
  const ids = new Set(t.cars.flatMap(c => Object.values(c.fitted)).map(u => t.units.find(x => x.id === u)?.designId));
  return t.designs.filter(d => ids.has(d.id)).sort((x, y) => x.legality - y.legality);
}

export function applyEffects(s: GameState, effects: readonly EffectSpec[] | undefined, ctx: EffectCtx = {}): Applied[] {
  const out: Applied[] = []; if (!effects?.length) return out;
  const t = player(s), k = ctx.scale ?? 1, a = ctx.actors;
  const add = (e: EffectSpec, delta: number, label: string, o: { d?: number; goodUp?: boolean; text?: string } = {}): void => {
    if (delta) out.push({ type: e.type, ...(e.target ? { target: e.target } : {}), delta, text: o.text ?? `${label} ${signo(delta, o.d ?? 0)}`, good: (delta > 0) === (o.goodUp ?? true) });
  };
  const own = (tg: string | undefined): DriverId[] => {
    if (!tg || tg === 'both' || tg === 'mates') return t.drivers.filter((x): x is DriverId => !!x);
    const id = resolveTarget(tg, a); return id && s.drivers[id] ? [id] : [];
  };
  for (const e of effects) {
    const v = e.type === 'flag' ? e.value : e.value * k; if (!Number.isFinite(v)) continue;
    const reason = e.reasonKey ?? ctx.reasonKey ?? `world.${e.type}`, vars = ctx.text ? { texto: ctx.text } : undefined;
    switch (e.type) {
      case 'morale': for (const id of own(e.target)) { moraleEvent(s, id, v, reason, vars); add(e, Math.round(v), `Moral de ${s.drivers[id]!.last}`); } break;
      case 'confidence': for (const id of own(e.target)) { const d = s.drivers[id]!; d.confidence = clamp(d.confidence + v, 0, 100); add(e, Math.round(v), `Confianza de ${d.last}`); } break;
      case 'relDriver':
        if (e.target === 'mates') { for (const id of own('both')) { const d = s.drivers[id]!; d.relMate = clamp(d.relMate + v, -100, 100); } add(e, Math.round(v), 'Relación entre tus pilotos'); }
        else for (const id of own(e.target)) { const d = s.drivers[id]!; d.relTeam = clamp(d.relTeam + v, -100, 100); add(e, Math.round(v), `Relación con ${d.last}`); }
        break;
      case 'cash': {
        // target o reasonKey pueden traer la categoría contable
        const cat = (e.target ?? e.reasonKey ?? (v > 0 ? 'other_in' : 'other_out')) as LedgerCat;
        addLedger(s, t.id, cat, v, { ...(cat === 'other_out' ? { inCap: false } : {}), noteKey: ctx.reasonKey ?? 'led.world', ...(vars ? { vars } : {}) });
        add(e, v, 'Caja', { text: `Caja ${v > 0 ? '+' : ''}${dinero(v)}` }); break;
      }
      case 'board': boardEvent(s, t.id, v, reason); add(e, Math.round(v * 10) / 10, 'Confianza del directorio', { d: Number.isInteger(v) ? 0 : 1 }); break;
      case 'reputation':
        if (e.target === 'team') { const f = biz('addReputation'); if (f) f(s, t.id, v); else t.reputation = clamp(t.reputation + v, 0, 100); add(e, v, 'Reputación del equipo', { d: v % 1 ? 1 : 0 }); }
        else { s.manager.reputation = clamp(s.manager.reputation + v, 0, 100); add(e, v, 'Tu reputación', { d: v % 1 ? 1 : 0 }); }
        break;
      case 'fanbase': { const f = biz('addFanbase'); if (f) f(s, t.id, v); else t.fanbase = clamp(t.fanbase + v, 0, 100); add(e, v, 'Afición', { d: v % 1 ? 1 : 0 }); break; }
      case 'relTeam': { const id = resolveTarget(e.target, a) as TeamId | undefined; if (id && s.teams[id] && id !== t.id) { relTeamsDelta(s, t.id, id, v); add(e, Math.round(v), `Relación con ${s.teams[id]!.name}`); } break; }
      case 'relFIA': t.relFIA = clamp(t.relFIA + v, -100, 100); add(e, Math.round(v), 'Relación con la FIA'); break;
      case 'politicalCapital': t.politicalCapital = clamp(t.politicalCapital + v, 0, 100); add(e, Math.round(v), 'Capital político'); break;
      case 'staffMorale': {
        const id = resolveTarget(e.target, a), p = id ? s.staff[id] : undefined;
        if (e.target && e.target !== 'all') { if (p) { p.morale = clamp(p.morale + v, 0, 100); add(e, Math.round(v), `Ánimo de ${p.name}`); } }
        else { s.climate.factoryMorale = clamp(s.climate.factoryMorale + v * 0.8, 0, 100); for (const x of t.staff) { const q = s.staff[x]; if (q) q.morale = clamp(q.morale + v * 0.5, 0, 100); } add(e, Math.round(v), 'Ánimo de la fábrica'); }
        break;
      }
      case 'sponsorSat': {
        const id = resolveTarget(e.target, a), f = biz('sponsorSat'); if (e.target && !id) break;
        const deal = id ? t.finance.deals.find(d => d.id === id || d.sponsorId === id) : undefined; if (id && !deal) break;
        if (f) f(s, t.id, v, ...(deal ? [deal.sponsorId] : [])); else for (const d of deal ? [deal] : t.finance.deals) d.satisfaction = clamp(d.satisfaction + v, 0, 100);
        if (t.finance.deals.length) add(e, Math.round(v), deal ? 'Satisfacción del patrocinador' : 'Satisfacción de los patrocinadores'); break;
      }
      case 'devBoost': {
        if (e.target === 'nextCar') { for (const x of Object.keys(t.nextCar.knowledge) as (keyof typeof t.nextCar.knowledge)[]) t.nextCar.knowledge[x] = clamp((t.nextCar.knowledge[x] ?? 0) * (1 + v / 100), 0, 100); add(e, Math.round(v), 'Avance del auto próximo', { text: `Auto del año próximo ${signo(Math.round(v))} %` }); break; }
        const live = t.projects.filter(p => p.stage !== 'done' && (!e.target || !PARTS.includes(e.target) || p.type === e.target)); if (!live.length) break;
        for (const p of live) { p.workDone = clamp(p.workDone + p.workTotal * v / 100, 0, p.workTotal * 0.995); p.progress = p.workTotal ? p.workDone / p.workTotal : p.progress; }
        add(e, Math.round(v), 'Desarrollo', { text: `Proyectos en curso ${signo(Math.round(v))} %` }); break;
      }
      case 'legality': {
        const d = e.target && PARTS.includes(e.target) ? t.designs.filter(x => x.type === (e.target as PartType)).at(-1) : fittedDesigns(t)[0] ?? t.designs[0];
        if (d) { d.legality = clamp(d.legality + v, 0, 100); add(e, Math.round(v), `Margen reglamentario de ${d.name}`); } break;
      }
      case 'pitSkill': t.pit.skill = clamp(t.pit.skill + v, 0, 100); add(e, Math.round(v * 10) / 10, 'Nivel del plantel de boxes', { d: v % 1 ? 1 : 0 }); break;
      case 'fatigue':
        if (e.target === 'manager') { s.agenda.energy = clamp(s.agenda.energy - v, 0, 100); add(e, -Math.round(v), 'Tu energía'); }
        else if (e.target === 'pit') { t.pit.fatigue = clamp(t.pit.fatigue + v, 0, 100); add(e, Math.round(v), 'Cansancio del plantel de boxes', { goodUp: false }); }
        else for (const id of own(e.target)) { const d = s.drivers[id]!; d.fatigue = clamp(d.fatigue + v, 0, 100); add(e, Math.round(v), `Cansancio de ${d.last}`, { goodUp: false }); }
        break;
      case 'flag': {
        const tg = e.target; if (!tg) break;
        const cl = tg.startsWith('climate.') ? tg.slice(8) as keyof typeof CLIMATE_LABEL : null;
        if (cl) { if (cl in CLIMATE_LABEL) { const d = v * k; s.climate[cl] = clamp(s.climate[cl] + d, 0, 100); add(e, Math.round(d), CLIMATE_LABEL[cl], { goodUp: cl === 'unity' || cl === 'factoryMorale' }); } }
        else if (tg.startsWith('facility.')) { const f = t.facilities[tg.slice(9) as FacilityKey]; if (f) { f.condition = clamp(f.condition + v, 0, 100); add(e, Math.round(v), 'Estado de la instalación'); } }
        else if (tg === 'atr') t.atr.pct = clamp(t.atr.pct + v, 30, 130);
        else s.flags[tg.replace('$driver', a?.driver ?? '').replace('$team', a?.team ?? '')] = v;
        break;
      }
    }
  }
  return out;
}
/** Resumen corto para el aviso que sigue a una decisión. */
export const summarize = (l: readonly Applied[]): string => l.map(x => x.text).join(' · ');
