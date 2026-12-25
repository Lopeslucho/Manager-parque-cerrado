/** Encargar una pieza: cuántas, con apuro o sin apuro, y a qué carrera llegan. Abajo, cada unidad que existe. */
import { useState } from 'react';
import type { GameState, PartUnit } from '@core/types';
import { fechaCorta } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, cx, Meter, Notice, Panel, Select, sfx, Stepper } from '@ui/kit';
import { cap1, condTone, designOf, g, gpShort, lastName, mine, PART, specName } from '../auto/comun';
import { cierre, estadoDe, llegaA, sale, type Renglon } from './taller';

export function Encargo({ s, r }: { s: GameState; r: Renglon }) {
  const t = mine(s), W = PART[r.type], opts = t.designs.filter((d) => d.type === r.type && d.year === s.year && !d.withdrawn), [did, setDid] = useState(r.vig?.id ?? opts[0]?.id ?? ''), falta = Math.max(1, r.meta - r.listos - r.camino.length), [n, setN] = useState(Math.min(4, falta)), [rush, setRush] = useState(false), c = cierre(s);
  const d = designOf(t, did), pv = ([false, true] as const).map((x) => query('manufacturePreview', (a) => a.manufacturePreview(s, did, n, x), null)), P = pv[rush ? 1 : 0], q = (k: number): string => (k === 1 ? W.un : `${num(k)} ${W.many}`);
  if (!d) return <Panel strong title={`Encargar ${W.many}`}><p className="u-2">Todavía no hay un diseño de este año.</p><Button onClick={() => navigate('desarrollo', `nuevo-${r.type}`)}>Empezar uno</Button></Panel>;
  const llegan = (i: number): string => { const p = pv[i]; if (!p) return '–'; const l = p.readyOn.map((x) => llegaA(s, x)), a = l[0], z = l[l.length - 1]; return !a ? 'No llega a correr este año' : z?.round === a.round ? `${n === 1 ? 'Llega' : 'Llegan'} para ${gpShort(a)}` : `La primera, para ${gpShort(a)}; ${z ? `todas, para ${gpShort(z)}` : 'la última ya no corre'}`; };
  const mismo = pv[0] && pv[1] && llegaA(s, pv[0].readyOn[0]!)?.round === llegaA(s, pv[1].readyOn[0]!)?.round;
  return (
    <Panel strong title={`Encargar ${W.many}`} note={r.frase + '.'} className="fab-encargo">
      <div className="fab-fila">{opts.length > 1 ? <Select label="Qué diseño" value={did} options={opts.map((x) => ({ value: x.id, label: cap1(specName(x)), sub: x.id === r.vig?.id ? 'El mejor que tenés' : x.trackType ? 'Para un circuito puntual' : 'Versión anterior' }))} onChange={setDid} block /> : <p className="u-2">{cap1(specName(d))}, {dinero(d.unitCostM)} cada {W.plural ? 'juego' : W.fem ? 'una' : 'uno'}.</p>}<Stepper label="Cuántas unidades" value={n} min={1} max={10} onChange={setN} /></div>
      <div className="fab-dos" role="radiogroup" aria-label="Con o sin apuro">{([0, 1] as const).map((i) => { const p = pv[i], on = rush === (i === 1); return (
        <button key={i} type="button" role="radio" aria-checked={on} className={cx(on && 'es-elegido')} onClick={() => { sfx('tap'); setRush(i === 1); }}>
          <b>{i ? 'Con apuro' : 'Turno normal'}</b><strong className="u-dato">{p ? dinero(p.costM) : '–'}</strong>
          <span>{p ? (n === 1 ? `Sale el ${fechaCorta(sale(s, p.readyOn[0]!))}` : `La primera sale el ${fechaCorta(sale(s, p.readyOn[0]!))}`) : ''}</span><span className="fab-gp">{llegan(i)}</span><small>{i ? 'Sale con algún detalle: 90 a 97 de estado.' : 'Sale a nuevo.'}</small></button>); })}</div>
      {rush && mismo && <Notice tone="warn">Apurarla cuesta más y llega a la misma carrera.</Notice>}
      {c && P && !c.now && P.readyOn.some((x) => x >= c.from) && <Notice>La fábrica cierra del {fechaCorta(c.from)} al {fechaCorta(c.to)} por reglamento: la fecha ya lo cuenta.</Notice>}
      {c?.now && <Notice tone="warn">La fábrica está cerrada hasta el {fechaCorta(c.to)} por el receso obligatorio.</Notice>}
      {P?.over && <Notice tone="warn">El taller ya está lleno: este pedido y los que sigan se atrasan.</Notice>}
      <div className="fab-pie"><Button kind="primary" icon="taller" disabled={!P || !!c?.now} why={c?.now ? 'La fábrica está cerrada' : 'No se puede fabricar'} onClick={() => { const x = run((a, y) => a.manufacture(y, did, n, rush), { ok: `Encargaste ${q(n)}` }); if (x.ok) setN(1); }}>Encargar {q(n)}</Button>{P && <p>{P.capAfterM >= 0 ? <>A fin de año te quedarían <b>{dinero(P.capAfterM)}</b> bajo el tope.</> : <span className="u-mal">Te pasa del tope de gastos por {dinero(-P.capAfterM)}.</span>}</p>}</div>
    </Panel>
  );
}
const ORDEN = { montada: 0, lista: 1, camino: 2, rota: 3, gastada: 4, descarte: 5 };
export function Unidades({ s, r }: { s: GameState; r: Renglon }) {
  const t = mine(s), W = PART[r.type], l = t.units.filter((u) => designOf(t, u.designId)?.type === r.type).sort((a, b) => ORDEN[estadoDe(s, a)] - ORDEN[estadoDe(s, b)] || b.condition - a.condition);
  const donde = (u: PartUnit): string => { const e = estadoDe(s, u); return e === 'montada' ? `En el auto de ${lastName(s, t.drivers[u.fittedTo!])}` : e === 'camino' ? `${u.km > 0 ? 'En reparación' : 'En producción'}, sale el ${fechaCorta(sale(s, u.readyOn!))}` : e === 'rota' ? `${cap1(g(r.type, 'roto'))}, en el taller` : e === 'gastada' ? 'Gastada, en el depósito' : e === 'descarte' ? 'Sin arreglo' : 'Lista en el box'; };
  /** a qué auto le conviene esta unidad: el que lleva la pieza más gastada, o una versión anterior */
  const conviene = (u: PartUnit): 0 | 1 | null => { if (estadoDe(s, u) !== 'lista') return null; const c = r.autos.map((x, i) => ({ i: i as 0 | 1, v: !x ? 200 : (x.designId !== r.vig?.id && u.designId === r.vig?.id ? 100 : 0) + (x.condition < 48 ? u.condition - x.condition : 0) })).filter((x) => x.v > 25).sort((a, b) => b.v - a.v)[0]; return c?.i ?? null; };
  // las iguales van juntas: mismo diseño, mismo lugar, sin uso
  const grupos = l.reduce<PartUnit[][]>((a, u) => { const p = a[a.length - 1]?.[0]; if (p && u.condition >= 99 && p.condition >= 99 && p.designId === u.designId && donde(p) === donde(u) && u.fittedTo === undefined) a[a.length - 1]!.push(u); else a.push([u]); return a; }, []);
  return (
    <Panel title={`Las que existen (${l.length})`} actions={<Button size="s" kind="ghost" onClick={() => navigate('auto', r.type)}>Ver en el auto</Button>}>
      <ul className="fab-unidades">{grupos.map((x) => { const u = x[0]!; const rep = query('repairPreview', (a) => a.repairPreview(s, u.id), null), e = estadoDe(s, u), util = rep && (u.broken || u.condition < 62), car = conviene(u), who = car === null ? '' : lastName(s, t.drivers[car]); return (
        <li key={u.id}><div><b>{cap1(specName(designOf(t, u.designId)))}{x.length > 1 && ` × ${x.length}`}</b><small>{donde(u)}{u.km > 0 ? `. ${num(u.km)} km` : ''}</small></div><Meter size="s" value={u.condition} tone={condTone(u.condition)} label="Estado" right={num(u.condition)} />
          {car !== null && <div className="fab-rep-u"><Button size="s" kind="primary" icon="gato" onClick={() => run((a, y) => a.fitPart(y, car, u.id), { ok: `Montado en el auto de ${who}`, sound: 'confirm' })}>Montar en {who}</Button><small>{r.autos[car] ? `Lleva una ${r.autos[car]!.designId !== u.designId ? 'versión anterior' : 'gastada'}, en ${num(r.autos[car]!.condition)}. Queda de repuesto.` : 'Hoy no tiene ninguna.'}</small></div>}
          {util && <div className="fab-rep-u"><Button size="s" icon="llave" onClick={() => run((a, x) => a.repairUnit(x, u.id), { ok: `${W.name}, al taller por ${rep.days} días` })}>Reparar por {dinero(rep.costM)}</Button><small>{e === 'montada' ? `Sale del auto y entra lo que haya en el box. ` : ''}Queda en {rep.condition}, en {rep.days} días.</small></div>}</li>); })}</ul>
      {!l.length && <p className="u-2">No existe ninguna. Hay que encargarla.</p>}
    </Panel>
  );
}
