/** Cuándo termina cada contrato y cuánto cuesta el plantel. */
import type { GameState, Staff } from '@core/types';
import { cx, Meter, Panel, PersonAvatar, sfx } from '@ui/kit';
import { ROL } from '../pilotos/gente';
import { masa, sueldo } from './datos';

export function Vence({ s, sel, onPick }: { s: GameState; sel: string; onPick: (x: string) => void }) {
  const t = s.teams[s.playerTeam]!, l = t.staff.map((x) => s.staff[x]).filter((p): p is Staff => !!p?.contract), last = Math.max(s.year + 2, ...l.map((p) => p.contract!.until)), years = Array.from({ length: Math.min(5, last - s.year + 1) }, (_, i) => s.year + i), m = masa(s);
  return (
    <Panel title="Cuándo termina cada contrato" className="per-vence" actions={m.tope !== null && m.tope > 0 ? <div className="per-masa"><Meter value={m.hoy} max={Math.max(m.tope, m.hoy)} tone={m.hoy > m.tope ? 'bad' : 'team'} label="Sueldos del plantel" right={`${sueldo(m.hoy)} de ${sueldo(m.tope)}`} /></div> : undefined}>
      <div className="per-anios" style={{ '--n': years.length } as React.CSSProperties}>{years.map((y) => { const q = l.filter((p) => p.contract!.until === y || (y === s.year && p.contract!.until < y)).sort((a, b) => b.contract!.salaryM - a.contract!.salaryM); return (
        <section key={y} className={cx(y === s.year && q.length > 0 && 'es-ya')}><h3>Fines de {y}</h3>{q.length ? <ul>{q.map((p) => <li key={p.id}><button type="button" aria-pressed={sel === p.id} className={cx(sel === p.id && 'es-elegida')} onClick={() => { sfx('tap'); onPick(p.id); }}><PersonAvatar name={p.name} colors={t.colors} size={26} /><span><b>{p.name}</b><small>{ROL[p.role]}</small></span><em className="u-dato">{sueldo(p.contract!.salaryM)}</em></button></li>)}</ul> : <p className="u-2">{y === s.year ? 'Nadie: este año no se te va nadie por contrato.' : 'Ninguno.'}</p>}</section>); })}</div>
    </Panel>
  );
}
