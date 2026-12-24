/** Comparar dos pilotos o dos equipos desde cualquier ficha. Sólo da por ganado lo que la información permite asegurar. */
import type { ReactNode } from 'react';
import { create } from 'zustand';
import type { GameState } from '@core/types';
import { ageAt } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from '@app/api';
import { useApp } from '@app/store';
import { cx } from './cx';
import { Select } from './controls';
import { HelmetAvatar, TeamMark } from './f1';
import { Modal } from './overlay';

type Kind = 'driver' | 'team';
type Range = [number, number];
interface CompareState { kind: Kind; a: string; b: string; open: boolean }
const useCompare = create<CompareState>()(() => ({ kind: 'driver', a: '', b: '', open: false }));
const mid = (r: Range): number => (r[0] + r[1]) / 2;
/** con quién se lo compara si no se elige: un piloto tuyo, o tu equipo contra el que tenés adelante */
export function rivalOf(s: GameState, kind: Kind, id: string): string | null {
  const t = s.teams[s.playerTeam]!;
  if (kind === 'driver') return t.drivers.find((d) => d && d !== id) ?? null;
  if (id !== t.id) return t.id;
  const rk = query('ranking', (a) => a.ranking(s), []), i = rk.findIndex((r) => r.team === id); return rk[i > 0 ? i - 1 : 1]?.team ?? null;
}
export const openCompare = (kind: Kind, a: string, b: string): void => useCompare.setState({ kind, a, b, open: true });

const DRV: [string, string][] = [['pace', 'Clasificación'], ['racePace', 'Ritmo de carrera'], ['tyreMgmt', 'Cuidado de goma'], ['consistency', 'Regularidad'], ['overtaking', 'Pasar'], ['defending', 'Defender'], ['starts', 'Largadas'], ['wet', 'Lluvia'], ['energyMgmt', 'Batería'], ['composure', 'Presión'], ['feedback', 'Puesta a punto'], ['adaptability', 'Adaptación'], ['fitness', 'Físico']];
const CAR: [string, string][] = [['aeroLow', 'Curva lenta'], ['aeroMid', 'Curva media'], ['aeroHigh', 'Curva rápida'], ['dragEff', 'Recta'], ['mech', 'Tracción'], ['brakes', 'Frenos'], ['tyreDeg', 'Desgaste'], ['cooling', 'Refrigeración'], ['following', 'Detrás de otro'], ['reliability', 'Fiabilidad']];

interface Side { mine: boolean; name: string; art: ReactNode; sub: string; vals: Record<string, Range>; facts: [string, string][] }
function driver(s: GameState, id: string): Side | null {
  const d = s.drivers[id]; if (!d) return null;
  const v = query('visibleAttrs', (a) => a.visibleAttrs(s, id), null), row = s.season.drivers.find((r) => r.id === id), t = d.contract && s.teams[d.contract.team];
  return { mine: !!t?.isPlayer, name: d.last, art: <HelmetAvatar colors={d.helmet} seed={d.id} size={44} />, sub: t ? t.name : d.series === 'FREE' ? 'sin equipo' : d.series, vals: { ...(v ? { overall: v.overall, ...v.attrs } : {}) }, facts: [['Edad', `${ageAt(d.birth, s.date)} años`], ['Campeonato', row && s.season.rounds.some((r) => r.status === 'done') ? `${row.pos}.º, ${num(row.points)} puntos` : 'todavía no se corrió'], ['Contrato', d.contract ? `hasta ${d.contract.until}` : 'libre'], ['Sueldo', d.contract ? `${dinero(d.contract.salaryM)} por año` : '–'], ['En F1', `${num(d.career.starts)} carreras, ${num(d.career.wins)} ${d.career.wins === 1 ? 'victoria' : 'victorias'}`]] };
}
function team(s: GameState, id: string): Side | null {
  const t = s.teams[id]; if (!t) return null;
  const own = id === s.playerTeam, r = (own ? query('carRatings', (a) => a.carRatings(s, id, 0), null) : query('estimatedRatings', (a) => a.estimatedRatings(s, id), null)) as Record<string, number> | null, row = s.season.teams.find((x) => x.id === id), rk = query('ranking', (a) => a.ranking(s), []), me = rk.findIndex((x) => x.team === id);
  // de los rivales sólo hay una estimación: se muestra con su margen
  return { mine: own, name: t.name, art: <TeamMark team={t} size={44} />, sub: own ? 'tu equipo' : 'según tus ingenieros', vals: r ? Object.fromEntries(CAR.map(([k]) => [k, own ? [r[k]!, r[k]!] : [r[k]! - 1.5, r[k]! + 1.5]])) : {}, facts: [['Auto', me < 0 ? '–' : `${me + 1}.º más rápido`], ['Constructores', row && s.season.rounds.some((r) => r.status === 'done') ? `${row.pos}.º, ${num(row.points)} puntos` : 'todavía no se corrió'], ['Motor', s.puMakers[t.pu.pu]?.name ?? t.pu.pu], ['Pilotos', t.drivers.map((d) => (d ? s.drivers[d]?.last : 'libre')).join(' y ')]] };
}
const clear = (a: Range, b: Range): -1 | 0 | 1 => (a[0] >= b[1] + 1.5 ? 1 : b[0] >= a[1] + 1.5 ? -1 : 0);
const show = (r: Range): string => (r[1] - r[0] < 1.5 ? num(mid(r)) : `${Math.round(r[0])}-${Math.round(r[1])}`);

function Body({ s, kind, a, b }: { s: GameState; kind: Kind; a: string; b: string }) {
  const make = kind === 'driver' ? driver : team, A = make(s, a), B = make(s, b);
  if (!A || !B) return null;
  const rows = ([...(kind === 'driver' ? [['overall', 'Nivel general'] as [string, string]] : []), ...(kind === 'driver' ? DRV : CAR)]).filter(([k]) => A.vals[k] && B.vals[k]).map(([k, name]) => ({ k, name, a: A.vals[k]!, b: B.vals[k]!, win: clear(A.vals[k]!, B.vals[k]!) }));
  const real = rows.filter((r) => r.k !== 'overall'), up = real.filter((r) => r.win > 0).length, down = real.filter((r) => r.win < 0).length, open = real.length - up - down;
  const all = rows.flatMap((r) => [...r.a, ...r.b]), lo = Math.max(0, Math.min(...all) - 6), hi = Math.min(100, Math.max(...all) + 2), x = (v: number): number => ((v - lo) / (hi - lo)) * 100;
  // el color de tu equipo es siempre para lo tuyo
  const tone = B.mine && !A.mine ? ([2, 1] as const) : ([1, 2] as const);
  const pick = (side: 'a' | 'b', cur: string, other: string): ReactNode => { const ids = kind === 'driver' ? [...new Set([...s.teamOrder.flatMap((t) => s.teams[t]!.drivers), ...s.teams[s.playerTeam]!.academy, a, b])] : s.teamOrder; return <Select label={side === 'a' ? 'Primero' : 'Segundo'} block value={cur} onChange={(v) => useCompare.setState({ [side]: v } as Partial<CompareState>)} options={ids.filter((i): i is string => !!i && i !== other).map((i) => ({ value: i, label: kind === 'driver' ? `${s.drivers[i]?.first ?? ''} ${s.drivers[i]?.last ?? i}` : s.teams[i]!.name })).sort((p, q) => p.label.localeCompare(q.label, 'es'))} />; };
  const Bar = ({ r, n }: { r: Range; n: 0 | 1 }) => <i className={cx('cmp-barra', n === 1 && 'es-abajo', `es-${tone[n]}`)} style={{ left: `${x(r[0])}%`, width: `${x(r[1]) - x(r[0])}%` }} />;
  return (
    <div className="cmp">
      <div className="cmp-cab">{([[A, 'a', a, b], [B, 'b', b, a]] as const).map(([S, side, id, other]) => <div key={side} className={`cmp-lado es-${tone[side === 'a' ? 0 : 1]}`}>{S.art}<div>{pick(side, id, other)}<small>{S.sub}</small></div></div>)}</div>
      <p className="cmp-frase">{up || down ? <>{up > 0 && <><b>{A.name}</b> es mejor en {up} de {real.length}. </>}{down > 0 && <><b>{B.name}</b> es mejor en {down}{up ? '' : ` de ${real.length}`}. </>}{open > 0 && `En ${open === 1 ? 'una' : `las otras ${open}`} están parejos o falta información.`}</> : 'Con lo que se sabe, no hay una diferencia clara en nada.'}</p>
      <ul className="cmp-filas">{rows.map((r) => <li key={r.k} className={cx(r.k === 'overall' && 'es-total')}><span className={cx('u-num', r.win > 0 && 'es-gana')}>{show(r.a)}</span><div><span>{r.name}</span><div className="cmp-via" role="img" aria-label={`${r.name}: ${A.name} ${show(r.a)}, ${B.name} ${show(r.b)}`}><Bar r={r.a} n={0} /><Bar r={r.b} n={1} /></div></div><span className={cx('u-num', r.win < 0 && 'es-gana')}>{show(r.b)}</span></li>)}</ul>
      <table className="cmp-datos"><tbody>{A.facts.map(([k, v], i) => <tr key={k}><td>{v}</td><th scope="row">{k}</th><td>{B.facts[i]?.[1]}</td></tr>)}</tbody></table>
    </div>
  );
}
/** Va una sola vez, junto a las fichas. */
export function CompareLayer() {
  const { kind, a, b, open } = useCompare(), s = useApp((x) => x.game);
  return <Modal open={open && !!s} onClose={() => useCompare.setState({ open: false })} title={kind === 'driver' ? 'Comparar pilotos' : 'Comparar equipos'} size="l">{open && s && <Body s={s} kind={kind} a={a} b={b} />}</Modal>;
}
