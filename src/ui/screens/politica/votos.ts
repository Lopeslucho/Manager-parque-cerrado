/** Cuentas de la Comisión con lo que el jugador puede saber: lecturas de tu gente, nunca la postura exacta de cada equipo. */
import '@core/mgmt/api';
import type { GameState, RuleProposal, TeamId } from '@core/types';
import { readings } from '@core/mgmt/world';
import { proposalDef } from '@core/mgmt/world/proposals';
import { aiTeams } from '@core/mgmt/common';
import { mio } from '../clasificacion/comun';

export type Lado = 'yes' | 'no' | 'unsure';
export const LADO: Record<Lado, string> = { yes: 'A favor', no: 'En contra', unsure: 'Sin definir' };
const P: Record<Lado, number> = { yes: 0.94, no: 0.03, unsure: 0.4 };
export const animo = (v = 0): Lado => (v > 20 ? 'yes' : v < -20 ? 'no' : 'unsure');
export const lecturas = (s: GameState, p: RuleProposal): Record<TeamId, Lado> => Object.fromEntries(readings(s, p).teams.map((t) => [t.team, t.lean]));
/** Chance de que salga, según cómo votes vos: hacen falta los equipos y las dos llaves. */
export function sale(s: GameState, p: RuleProposal, mine: 'yes' | 'no' | 'abstain' | undefined): number {
  let d = [1]; for (const l of Object.values(lecturas(s, p))) { const q = P[l], n = new Array<number>(d.length + 1).fill(0); d.forEach((x, i) => { n[i]! += x * (1 - q); n[i + 1]! += x * q; }); d = n; }
  const need = p.threshold - (mine === 'yes' ? 1 : 0), teams = d.slice(Math.max(0, need)).reduce((a, x) => a + x, 0), K: Record<Lado, number> = { yes: 0.98, no: 0.02, unsure: 0.5 };
  return teams * K[animo(p.stances.fia)] * K[animo(p.stances.fom)];
}
export const conviene = (v: number): [string, 'bien' | 'mal' | 'nada'] => (v > 25 ? ['Nos conviene', 'bien'] : v < -25 ? ['Nos perjudica', 'mal'] : ['Nos da igual', 'nada']);
/** Lo que se calcula de una propuesta que todavía no está en la mesa. */
export function prevision(s: GameState, key: string): { me: number; yes: number; no: number; fia: Lado; fom: Lado } | null {
  const d = proposalDef(key); if (!d) return null; const l = aiTeams(s).map((t) => d.interest(s, t)); return { me: d.interest(s, mio(s)), yes: l.filter((v) => v > 25).length, no: l.filter((v) => v < -25).length, fia: animo(d.fia), fom: animo(d.fom) };
}
/** Asientos del hemiciclo: en contra a la izquierda, a favor a la derecha, indecisos al medio. */
export function asientos(s: GameState, p: RuleProposal): { id: TeamId; lado: Lado; x: number; y: number; me: boolean }[] {
  const L = lecturas(s, p), me = s.playerTeam, vote = p.playerVote, all = s.teamOrder.map((id) => ({ id, me: id === me, lado: (id === me ? (vote === 'yes' ? 'yes' : vote === 'no' ? 'no' : 'unsure') : L[id] ?? 'unsure') as Lado })), R = { no: 0, unsure: 1, yes: 2 };
  const l = all.sort((a, b) => R[a.lado] - R[b.lado] || Number(b.me) - Number(a.me) || s.teamOrder.indexOf(a.id) - s.teamOrder.indexOf(b.id)), cuts = (l.some((x) => x.lado === 'no') && l.some((x) => x.lado !== 'no') ? 1 : 0) + (l.some((x) => x.lado === 'yes') && l.some((x) => x.lado === 'unsure') ? 1 : 0), gap = 0.55, span = l.length - 1 + cuts * gap; let extra = 0;
  return l.map((x, i) => { if (i && l[i - 1]!.lado !== x.lado) extra += gap; const a = Math.PI * (1 - (span ? (i + extra) / span : 0.5)); return { ...x, x: 50 + Math.cos(a) * 43, y: 90 - Math.sin(a) * 74 }; });
}
