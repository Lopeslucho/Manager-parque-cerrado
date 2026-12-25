/** Lo que se está haciendo, contra las carreras que vienen; y qué es lo que hoy frena a la fábrica. */
import type { GameState, PartUnit } from '@core/types';
import { CIRCUIT_BY_ID } from '@core/data';
import { addDays, diffDays, fechaCorta } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, cx, Flag, Icono, Panel, Switch, Tip } from '@ui/kit';
import { activeProjects, designOf, gpShort, making, mine, PART, projectTitle, specName, upcoming } from '../auto/comun';
import { cierre, llegaA, sale } from './taller';

interface Tanda { k: string; type: keyof typeof PART; n: string; on: string; fix?: boolean; plan?: boolean; id?: string }
export function tandas(s: GameState): Tanda[] {
  const t = mine(s), m = new Map<string, PartUnit[]>(); for (const u of t.units) if (making(s, u)) { const k = `${u.designId}|${u.readyOn}|${u.km > 0}`; m.set(k, [...(m.get(k) ?? []), u]); }
  const a: Tanda[] = [...m].map(([k, l]) => { const d = designOf(t, l[0]!.designId)!, W = PART[d.type]; return { k, type: d.type, n: `${l[0]!.km > 0 ? 'Reparación: ' : ''}${l.length === 1 ? W.un.replace(/^una? /, '') : `${l.length} ${W.many}`}${d.version > 1 || d.trackType ? `, ${specName(d)}` : ''}`, on: sale(s, l[0]!.readyOn!), fix: l[0]!.km > 0 }; });
  return [...a, ...activeProjects(t).filter((p) => p.forYear === s.year && p.stage !== 'manufacture').map((p) => ({ k: p.id, type: p.type, n: projectTitle(p), on: sale(s, p.eta), plan: true, id: p.id }))].sort((x, y) => (x.on < y.on ? -1 : 1));
}
export interface Freno { t: string; d: string; tone?: 'warn' | 'bad'; to?: [string, string | undefined, string] }
/** el cuello de botella de hoy: una sola cosa, la que más pesa */
export function freno(s: GameState): Freno {
  const v = query('factoryView', (a) => a.factoryView(s), null), cap = query('capProjection', (a) => a.capProjection(s), null), c = cierre(s), room = cap ? cap.limitM - cap.projectedM : null, use = v ? v.inProduction / v.capacity : 0;
  if (c?.now) return { t: 'La fábrica está cerrada', d: `Es el receso obligatorio. Vuelve a abrir el ${fechaCorta(addDays(c.to, 1))}: hasta entonces no avanza nada.`, tone: 'warn' };
  if (v && use > 1) return { t: 'El taller está lleno', d: `Hay ${v.inProduction} piezas para una capacidad de ${v.capacity}: todo lo que encargues hoy se atrasa.`, tone: 'bad', to: ['fabrica', 'factory', 'Ampliar el taller'] };
  if (room !== null && room < 0) return { t: 'Lo que frena es el tope de gastos', d: `La proyección ya pasa el límite por ${dinero(-room)}. Cada repuesto suma.`, tone: 'bad', to: ['finanzas', undefined, 'Ver las cuentas'] };
  if (mine(s).finance.cashM < 4) return { t: 'Lo que frena es la caja', d: `Quedan ${dinero(mine(s).finance.cashM)}. Las piezas se pagan al encargarlas.`, tone: 'bad', to: ['finanzas', undefined, 'Ver las cuentas'] };
  if (c && diffDays(s.date, c.from) <= 25) return { t: `El ${fechaCorta(c.from)} cierra la fábrica`, d: `${diffDays(c.from, c.to) + 1} días de receso obligatorio. Lo que no salga antes, sale después del ${fechaCorta(c.to)}.`, tone: 'warn' };
  if (v && use > 0.75) return { t: 'El taller se está llenando', d: `${v.inProduction} de ${v.capacity} lugares ocupados. Un pedido grande más y se atrasa todo.`, tone: 'warn' };
  if (!activeProjects(mine(s)).some((p) => p.forYear === s.year)) return { t: 'El taller espera planos', d: 'Tiene lugar de sobra. Lo que falta son diseños nuevos para fabricar.', to: ['desarrollo', 'nuevo', 'Empezar un proyecto'] };
  return { t: 'Nada frena al taller', d: 'Tiene lugar, plata y diseños en camino.' };
}
export function Marcha({ s }: { s: GameState }) {
  const l = tandas(s), v = query('factoryView', (a) => a.factoryView(s), null), f = freno(s), c = cierre(s), far = l.reduce((a, x) => (x.on > a ? x.on : a), addDays(s.date, 45)), span = Math.max(30, diffDays(s.date, far) + 6), X = (d: string): number => Math.max(0, Math.min(100, (diffDays(s.date, d) / span) * 100)), gps = upcoming(s).filter((r) => X(r.dates[0]) < 99 && r.dates[0] >= s.date), rule = s.settings.delegate.manufacture;
  return (
    <div className="fab-marcha">
      <Panel title="En producción">
        {l.length ? <div className="fab-linea"><div className="fab-l-cab" aria-hidden><span /><div>{gps.map((r) => <Tip key={r.round} text={`${gpShort(r)}, ${fechaCorta(r.dates[0])}`}><span style={{ left: `${X(r.dates[0])}%` }}><Flag c={CIRCUIT_BY_ID[r.circuit]?.nat} w={18} /></span></Tip>)}</div><span /></div>
          <ul>{l.slice(0, 12).map((x) => { const r = llegaA(s, x.on > sale(s, x.on) ? x.on : x.on), gp = upcoming(s).find((q) => x.on <= q.dates[0]) ?? r; return (
            <li key={x.k} className={cx(x.plan && 'es-plan')}><span className="fab-l-que"><Icono n={PART[x.type].icon} size={18} />{x.plan && x.id ? <button type="button" className="enlace" onClick={() => navigate('desarrollo', x.id)}>{x.n}</button> : <b>{x.n.charAt(0).toUpperCase() + x.n.slice(1)}</b>}</span>
              <span className="fab-l-via">{c && !c.now && X(c.from) < 100 && <s style={{ left: `${X(c.from)}%`, width: `${X(addDays(c.to, 1)) - X(c.from)}%` }} />}{gps.map((q) => <u key={q.round} style={{ left: `${X(q.dates[0])}%` }} className={cx(q.round === gp?.round && 'es-llega')} />)}<i style={{ width: `${Math.max(1, X(x.on))}%` }} /></span>
              <span className="fab-l-fin"><b>{gp ? gpShort(gp) : 'No llega este año'}</b><small>{x.plan ? 'en diseño hasta el' : 'sale el'} {fechaCorta(x.on)}</small></span></li>); })}</ul>
          {c && !c.now && X(c.from) < 100 && <p className="fab-cierra"><s /> La fábrica cierra por reglamento, {fechaCorta(c.from)} al {fechaCorta(c.to)}</p>}</div>
          : <p className="u-2">No hay nada en las máquinas. Los repuestos se encargan arriba; las piezas nuevas salen de <button type="button" className="enlace" onClick={() => navigate('desarrollo')}>Desarrollo</button>.</p>}
      </Panel>
      <Panel title="Qué frena a la fábrica">
        <div className={cx('fab-freno', f.tone && `es-${f.tone}`)}><h3>{f.t}</h3><p>{f.d}</p>{f.to && <Button size="s" onClick={() => navigate(f.to![0], f.to![1])}>{f.to[2]}</Button>}</div>
        {v && <div className="fab-cupo"><div role="meter" aria-label="Lugares ocupados en el taller" aria-valuemin={0} aria-valuemax={v.capacity} aria-valuenow={v.inProduction}>{Array.from({ length: Math.max(v.capacity, v.inProduction) }, (_, i) => <i key={i} className={cx(i < v.inProduction && 'es-usado', i >= v.capacity && 'es-extra')} />)}</div><p><b className="u-dato">{num(v.inProduction)} de {num(v.capacity)}</b> lugares ocupados. Pasado eso, se atrasa todo.</p></div>}
        <Switch label="Que el taller reponga solo" hint={rule.mode === 'resolve' ? `Encarga y repara sin preguntarte${rule.maxM ? `, hasta ${dinero(rule.maxM)} por pedido` : ''}${rule.notIf?.includes('tope') ? ', salvo que complique el tope' : ''}.` : 'Hoy cada repuesto lo decidís vos.'} checked={rule.mode === 'resolve'} onChange={(on) => run((a, g) => a.updateSettings(g, { delegate: { ...g.settings.delegate, manufacture: { ...rule, mode: on ? 'resolve' : 'yo' } } }), { ok: on ? 'El taller repone solo' : 'Los repuestos los decidís vos' })} />
      </Panel>
    </div>
  );
}
