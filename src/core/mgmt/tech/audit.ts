/** I5: auditoría de la parrilla y documentos de novedades del viernes. Todo lo que muestra es público o estimado con margen. */
import type { TeamId } from '../../types/data';
import type { TechApi } from '../../types/api';
import type { GameState, PartDesign, PartType } from '../../types/game';
import { hashSeed, Rng } from '../../util/rng';
import { clamp } from '../../util/math';
import { allTeams } from '../common';
import { lapValue } from './lapgain';
import { believed } from './level';
import { addStats, type Area } from './parts';

/** Motivo que el equipo declara en el documento, como en los reales de la FIA. */
export function updateReason(s: GameState, team: TeamId, d: PartDesign): string {
  if (d.trackType) return 'upd.circuit';
  if (d.focus === 'reliability') return 'upd.reliability';
  if (d.focus === 'weight') return 'upd.weight';
  if (d.focus === 'following') return 'upd.wake';
  if (d.focus === 'tyres') return 'upd.tyres';
  const b = s.teams[team]?.designs.find(x => x.id === d.baseId), df = b ? addStats(believed(d), believed(b), -1) : d.expected;
  const val = (a: Area): number => lapValue({ [a]: df[a] ?? 0 }, { race: true }), load = val('aeroLow') + val('aeroMid') + val('aeroHigh'), drag = val('dragEff');
  if (d.type === 'sidepods' && (df.cooling ?? 0) > 1.6) return 'upd.cooling';
  if (d.type === 'suspension' || d.type === 'gearbox' || d.type === 'chassis') return 'upd.mechanical';
  return drag > load ? 'upd.drag' : d.type === 'floor' || d.type === 'sidepods' ? 'upd.flow' : 'upd.localLoad';
}
/** Novedades de una fecha: piezas que debutan ese fin de semana. Un equipo que no aparece no declaró nada. */
export function roundUpdates(s: GameState, round: number): { team: TeamId; part: PartType; reasonKey: string }[] {
  const out: { team: TeamId; part: PartType; reasonKey: string }[] = [];
  for (const t of allTeams(s)) for (const d of t.designs) if (d.year === s.year && d.introducedRound === round && d.baseId) out.push({ team: t.id, part: d.type, reasonKey: updateReason(s, t.id, d) });
  return out;
}
export function gridAudit(s: GameState): ReturnType<TechApi['gridAudit']> {
  const done = s.season.rounds.filter(r => r.status === 'done').length;
  return allTeams(s).map(t => {
    const ups = t.designs.filter(d => d.year === s.year && d.introducedRound !== undefined && d.baseId), cap = t.finance.capSpentM, r = new Rng(hashSeed(s.seed, t.id, s.date.slice(0, 7), 'audit')), own = t.id === s.playerTeam;
    // los gastos rivales se infieren: el margen se achica durante el año
    const mid = own ? cap : cap * (1 + r.normal(0, 0.05)), half = own ? 0 : Math.max(1.5, cap * clamp(0.16 - 0.004 * done, 0.06, 0.16));
    return {
      team: t.id, partsIntroduced: t.tech?.introduced?.year === s.year ? t.tech.introduced.n : ups.length, atrPct: t.atr.pct, spendEstM: [Math.round(Math.max(0, mid - half)), Math.round(mid + half)] as [number, number], capLimitM: t.finance.capLimitM,
      penalties: t.finance.capReports.filter(x => x.verdict === 'minor' || x.verdict === 'material').length + s.politics.investigations.filter(i => i.accused === t.id && i.status === 'guilty').length,
      lastUpdates: ups.sort((a, b) => (b.introducedRound ?? 0) - (a.introducedRound ?? 0)).slice(0, 6).map(d => ({ round: d.introducedRound!, part: d.type, reasonKey: updateReason(s, t.id, d) })),
    };
  });
}
