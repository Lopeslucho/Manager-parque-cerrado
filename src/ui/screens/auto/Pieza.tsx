/** Una pieza por dentro: qué lleva cada auto, qué espera en el box y a quién se la montás. */
import type { GameState, PartType, PartUnit } from '@core/types';
import { fechaCorta } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, cx, Meter, Notice, Panel, Tag, Tip, ayudaDe } from '@ui/kit';
import { cap1, condTone, designOf, g, gainS, lastName, making, mine, minus, mounted, AREA, PART, segS, specName, usable, believed, type Area } from './comun';

const VERDICT = { ok: { t: 'ok' as const, x: 'cumple' }, partial: { t: 'warn' as const, x: 'a medias' }, fail: { t: 'bad' as const, x: 'no funciona' } };
/** qué se sabe de este diseño en pista */
function Proof({ s, id }: { s: GameState; id: string }) {
  const d = designOf(mine(s), id);
  if (!d || !d.baseId) return null;
  if (d.verdict && (d.verified ?? 1) >= 1) return <Tag tone={VERDICT[d.verdict].t}>{VERDICT[d.verdict].x}</Tag>;
  const v = Math.round((d.verified ?? 0) * 100);
  return <Tip text="Lo que promete el túnel se confirma con vueltas. Rinde más si un auto prueba la pieza nueva y el otro la vieja."><span tabIndex={0}><Tag tone="info">{v > 0 ? `en prueba, ${v} %` : 'sin probar'}</Tag></span></Tip>;
}

export function PartPanel({ s, type, focusUnit }: { s: GameState; type: PartType; focusUnit?: string }) {
  const t = mine(s), W = PART[type], next = s.season.rounds[s.season.current]?.circuit, m = ([0, 1] as const).map((c) => mounted(t, c, type));
  const names = t.drivers.map((d) => lastName(s, d)), locked = !!s.weekend?.parcFerme;
  const units = t.units.filter((u) => designOf(t, u.designId)?.type === type), box = units.filter((u) => u.fittedTo === undefined && !making(s, u)), coming = units.filter((u) => making(s, u)).sort((a, b) => (a.readyOn! < b.readyOn! ? -1 : 1));
  box.sort((a, b) => Number(!!a.broken) - Number(!!b.broken) || (gainS(s, designOf(t, b.designId), designOf(t, a.designId), next) ?? 0) || b.condition - a.condition);
  const fit = (u: PartUnit, car: 0 | 1): void => {
    const d = designOf(t, u.designId)!;
    run((a, x) => a.fitPart(x, car, u.id), { ok: `${W.name} ${specName(d)} en el auto de ${names[car]}`, sound: 'confirm' });
  };
  const diff = m[0]!.d && m[1]!.d && m[0]!.d.id !== m[1]!.d.id ? minus(believed(m[0]!.d), believed(m[1]!.d)) : null;
  const top = diff ? (Object.entries(diff) as [Area, number][]).filter(([a, v]) => a !== 'weightOver' && a !== 'reliability' && Math.abs(v) > 0.15).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2).map(([a]) => AREA[a]) : [];
  return (
    <Panel title={W.name} note={ayudaDe('part', type)} className="aut-pieza" actions={<><Button size="s" kind="ghost" onClick={() => navigate('fabrica', type)}>Fabricar</Button><Button size="s" onClick={() => navigate('desarrollo', `nuevo-${type}`)}>Desarrollar</Button></>}>
      <ul className="aut-puestos">{m.map((x, c) => {
        const other = m[c ? 0 : 1]!, dv = gainS(s, x.d, other.d, next) ?? 0;
        return (
          <li key={c}>
            <span className="u-crece"><b>{names[c]}</b><small>{x.d ? `${cap1(specName(x.d))}${x.u ? `, ${num(x.u.km)} km` : ''}` : 'Sin pieza montada'}</small></span>
            {x.d && <Proof s={s} id={x.d.id} />}
            {dv > 0.004 && <span className="u-dato u-bien">{segS(dv)}</span>}
            <span className="aut-estado"><Meter size="s" value={x.u?.condition ?? 0} tone={condTone(x.u?.condition ?? 0)} label="Estado" right={num(x.u?.condition ?? 0)} /></span>
          </li>
        );
      })}</ul>
      {diff && <p className="u-2 u-chico">No llevan lo mismo{top.length ? `: cambia sobre todo ${top.join(' y ')}` : ''}.</p>}
      {locked && <Notice tone="warn">Rige el parque cerrado: sólo podés cambiar una pieza por otra igual. Con otra especificación se larga desde boxes.</Notice>}
      <div>
        <h3 className="aut-sub">En el box</h3>
        {box.length === 0 && <p className="u-2 aut-nada">No {W.plural ? 'quedan' : 'queda'} {W.name.toLowerCase()} de repuesto. Un toque en la largada y un auto corre con lo que haya. <button type="button" className="enlace" onClick={() => navigate('fabrica', type)}>Encargar {W.un}</button></p>}
        <ul className="aut-box">{box.map((u) => {
          const d = designOf(t, u.designId)!, ok = usable(s, t, u), rep = query('repairPreview', (a) => a.repairPreview(s, u.id), null);
          return (
            <li key={u.id} className={cx(u.id === focusUnit && 'es-elegida')}>
              <span className="aut-u-que"><b>{cap1(specName(d))}</b><small className="u-dato">{u.km > 0 ? `${num(u.km)} km` : g(type, 'nuevo')}</small></span>
              <Proof s={s} id={d.id} />{d.withdrawn && <Tag tone="bad">fuera de reglamento</Tag>}{u.broken && <Tag tone="bad">{W.fem ? 'rota' : 'roto'}</Tag>}
              <span className="aut-estado"><Meter size="s" value={u.condition} tone={condTone(u.condition)} label="Estado" right={num(u.condition)} /></span>
              <span className="aut-u-acc">
                {ok && ([0, 1] as const).map((c) => { const dv = gainS(s, d, m[c]!.d, next); return <Button key={c} size="s" sound={null} disabled={locked && m[c]!.d?.id !== d.id} why="Rige el parque cerrado" onClick={() => fit(u, c)}>{names[c]}{dv !== null && Math.abs(dv) > 0.004 && <i className={cx('u-dato', dv > 0 ? 'u-bien' : 'u-mal')}>{segS(dv)}</i>}</Button>; })}
                {rep && (u.broken || u.condition < 60) && <Button size="s" kind="ghost" icon="taller" onClick={() => run((a, x) => a.repairUnit(x, u.id), { ok: `${W.name} en el taller: ${rep.days} días` })}>Reparar por {dinero(rep.costM)}</Button>}
                {!ok && !rep && !d.withdrawn && <small className="u-3">sin arreglo</small>}
              </span>
            </li>
          );
        })}</ul>
      </div>
      {coming.length > 0 && <p className="u-chico u-2">En el taller: {coming.length === 1 ? 'una unidad' : `${coming.length} unidades`} ({[...new Set(coming.map((u) => specName(designOf(t, u.designId))))].join(', ')}), {coming.length === 1 ? 'sale' : 'la primera sale'} el {fechaCorta(coming[0]!.readyOn!)}.</p>}
      {(m[0]!.u?.condition ?? 100) < 50 || (m[1]!.u?.condition ?? 100) < 50 ? <p className="u-chico u-2">Una pieza gastada pierde carga y confiabilidad: por debajo de 30 ya está para descarte.</p> : null}
    </Panel>
  );
}
