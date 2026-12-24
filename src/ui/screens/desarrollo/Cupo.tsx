/** El cupo de túnel del período: en qué se va y cuánto se vence sin usar. */
import type { CSSProperties } from 'react';
import type { GameState } from '@core/types';
import { diffDays, fechaCorta } from '@core/util/dates';
import { num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Ayuda, Button, cx, Notice, Panel, Tip } from '@ui/kit';
import { activeProjects, mine, needsTunnel, PART, type AtrView } from '../auto/comun';

/** corridas por semana comprometidas de verdad, y lo que queda sin dueño hasta el cierre */
export function budget(s: GameState): { v: AtrView; used: number; projects: { id: string; name: string; runs: number }[]; next: number; idle: number; idleWeek: number } | null {
  const v = query('atrView', (a) => a.atrView(s), null), t = mine(s);
  if (!v) return null;
  let left = v.runs.left;
  const take = (n: number): number => { const x = Math.min(left, Math.max(0, n)); left -= x; return x; };
  const projects = activeProjects(t).filter(needsTunnel).map((p) => ({ id: p.id, name: PART[p.type].name, runs: take(p.atrPerWeek * v.weeks) })), next = take(v.use.nextCar * v.weeks);
  return { v, used: v.runs.total - v.runs.left, projects, next, idle: left, idleWeek: left / v.weeks };
}

export function Tunnel({ s }: { s: GameState }) {
  const b = budget(s), t = mine(s), w = query('workforce', (a) => a.workforce(s), null);
  if (!b) return null;
  const { v } = b, T = v.runs.total, days = diffDays(s.date, v.to), holders = activeProjects(t).filter((p) => p.stage === 'design' && p.atrPerWeek > 0.4 && p.type !== 'gearbox'), held = holders.reduce((a, p) => a + p.atrPerWeek, 0);
  const segs = [{ k: 'usado', n: b.used, name: 'Ya usadas', c: 'es-usado' }, ...b.projects.map((p, i) => ({ k: p.id, n: p.runs, name: p.name, c: i % 2 ? 'es-pieza es-par' : 'es-pieza' })), { k: 'next', n: b.next, name: `Auto ${s.year + 1}`, c: 'es-next' }, { k: 'idle', n: b.idle, name: 'Sin asignar', c: 'es-libre' }].filter((x) => x.n >= 0.5);
  return (
    <Panel strong title={<>Horas de túnel <Ayuda termino="atr" /></>} note={`Período del ${fechaCorta(v.from)} al ${fechaCorta(v.to)}. ${days <= 0 ? 'Cierra hoy' : days === 1 ? 'Cierra mañana' : `Quedan ${days} días`}: lo que no se usa, se pierde.`}>
      <div className="des-cupo">
        <div>
          <div className="des-barra" role="img" aria-label={segs.map((x) => `${x.name}: ${Math.round(x.n)} corridas`).join('. ')}>
            {segs.map((x) => <Tip key={x.k} text={`${x.name}: ${num(x.n)} de ${num(T)} corridas`}><span className={x.c} style={{ flexGrow: x.n } as CSSProperties} /></Tip>)}
          </div>
          <ul className="des-leyenda">{segs.map((x) => <li key={x.k}><i className={x.c} /><span>{x.name}</span><b className="u-dato">{num(x.n)}</b></li>)}</ul>
        </div>
        <dl className="des-datos">
          <div><dt>Cupo</dt><dd><b className="u-dato">{num(v.pct)} %</b><small>{v.pos}.º en {v.index < 3 ? `el campeonato ${s.year - 1}` : 'la tabla al 30 de junio'}</small></dd></div>
          <div><dt>Cálculo libre</dt><dd><b className="u-dato">{num((v.cfd.left / v.cfd.total) * 100)} %</b><small>de las horas de CFD</small></dd></div>
          {w && <div><dt>Ingenieros libres</dt><dd><b className="u-dato">{num(w.free)}</b><small>de {num(w.total)}; {num(w.nextCar)} en el {s.year + 1}</small></dd></div>}
        </dl>
      </div>
      <ol className="des-periodos" aria-label="Los seis períodos del año">{v.periods.map((p, i) => <li key={p.from} className={cx(i === v.index && 'es-hoy', i < v.index && 'es-ido')} style={{ flexGrow: diffDays(p.from, p.to) } as CSSProperties}><span className="u-dato">{fechaCorta(p.to)}</span></li>)}</ol>
      {v.index < 3 && v.pctIfToday !== v.pct && <p className="u-2 u-chico">El 1 de julio el cupo se recalcula con la tabla de este año. Si cerrara hoy, pasarías de {num(v.pct)} % a <b className="u-dato">{num(v.pctIfToday)} %</b>.</p>}
      {held > 0.5 && <Notice tone="warn" action={<Button size="s" onClick={() => holders.forEach((p, i) => run((a, x) => a.updateProject(x, p.id, { atrPerWeek: 0 }), i ? { quiet: true } : { ok: `Liberadas ${num(held)} corridas por semana` }))}>Liberarlas</Button>}>{holders.length === 1 ? `${PART[holders[0]!.type].name} ya salió del túnel y sigue` : `${holders.length} proyectos ya salieron del túnel y siguen`} reservando {num(held)} corridas por semana.</Notice>}
      {b.idle > T * 0.12 && days > 0 && <Notice tone="warn" action={<Button size="s" onClick={() => navigate('desarrollo', 'nuevo')}>Usarlas en una pieza</Button>}><b>{num(b.idle)} corridas se vencen el {fechaCorta(v.to)}</b> y nadie las tiene asignadas. También podés pasárselas al <button type="button" className="enlace" onClick={() => navigate('desarrollo', 'proximo')}>auto {s.year + 1}</button>.</Notice>}
    </Panel>
  );
}
