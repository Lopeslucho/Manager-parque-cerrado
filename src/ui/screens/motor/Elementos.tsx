/** Los elementos de un auto: cupo, desgaste, riesgo y el reparto hasta fin de año. Se cambia acá mismo. */
import { useState } from 'react';
import type { GameState } from '@core/types';
import { CIRCUIT_BY_ID } from '@core/data';
import { num } from '@core/util/format';
import { run } from '@app/store';
import { ask as ask2, Button, cx, Flag, Meter, Notice, Panel, sfx, Slider, Switch, Tip } from '@ui/kit';
import { ask } from '../pilotos/gente';
import { gpShort, lastName, upcoming } from '../auto/comun';
import { abandono, critico, EL, filas, GRUPO, pasar, reparto, riesgoCon, type El, type Fila } from './datos';

const tono = (w: number): 'bad' | 'warn' | 'ok' => (w > 0.85 ? 'bad' : w > 0.65 ? 'warn' : 'ok'), pct = (v: number): string => `${num(v * 100, v < 0.1 ? 1 : 0)}\u00a0%`;
export function Tabla({ rows, sel, onPick }: { rows: Fila[]; sel: El; onPick: (e: El) => void }) {
  return (
    <div className="mot-tabla"><div className="mot-cab" aria-hidden><span>Elemento</span><span>Usados y cupo del año</span><span>Aguanta</span><span>Riesgo</span></div>
      <ul>{rows.map((r) => <li key={r.type}><button type="button" aria-pressed={sel === r.type} className={cx(sel === r.type && 'es-elegida')} onClick={() => { sfx('tap'); onPick(r.type); }}>
        <span><b>{EL[r.type].n}</b><small>{r.used > r.limit ? `${r.used - r.limit} por encima del cupo` : r.used === r.limit ? 'Cupo completo' : r.limit - r.used === 1 ? 'Queda uno nuevo' : `Quedan ${r.limit - r.used} nuevos`}</small></span>
        <span className="mot-pilas">{r.pool.map(({ u, i }) => <Tip key={i} text={`N.º ${u.index}: ${num(Math.min(100, u.wear * 100))} % gastado${u.km ? `, ${num(u.km)} km` : ''}${i === r.act ? '. Es el que está puesto' : ''}`}><i className={cx(`es-${tono(u.wear)}`, i === r.act && 'es-puesto')} style={{ '--v': `${Math.max(3, (1 - u.wear) * 100)}%` } as React.CSSProperties}><em>{u.index}</em></i></Tip>)}{Array.from({ length: Math.max(0, r.limit - r.used) }, (_, k) => <Tip key={`n${k}`} text="Sin estrenar, dentro del cupo"><i className="es-libre"><em>{r.used + k + 1}</em></i></Tip>)}</span>
        <span className={cx(r.dura <= 1 && 'u-ojo')}><b className="u-dato">{r.dura > 9 ? '10 o más' : r.dura || 'Cambiar'}</b><small>{!r.dura ? 'está al límite' : r.dura === 1 ? 'carrera' : 'carreras'}</small></span><span className={cx('u-dato', r.risk >= 0.03 ? 'u-mal' : r.risk >= 0.015 && 'u-ojo')}>{pct(r.risk)}</span></button></li>)}</ul>
      <p className="u-chico u-2">La altura es la vida que le queda. El del borde es el que está puesto. El riesgo es de romperse en la próxima carrera.</p></div>
  );
}
export function Plan({ s, rows }: { s: GameState; rows: Fila[] }) {
  const g = GRUPO.map((x) => ({ x, p: reparto(s, critico(rows, x.els)) })), rs = upcoming(s); if (!rs.length) return <p className="u-2">Terminó el campeonato: el cupo vuelve a cero en marzo.</p>;
  return (
    <div className="mot-plan" style={{ '--n': rs.length } as React.CSSProperties}><div className="mot-p-fila es-cab"><span />{rs.map((r) => <Tip key={r.round} text={`${gpShort(r)}. ${pasar(r)}. Peso de la potencia: ${CIRCUIT_BY_ID[r.circuit]?.powerSens ?? '–'} de 100`}><span><Flag c={CIRCUIT_BY_ID[r.circuit]?.nat} w={20} /><small>{gpShort(r)}</small></span></Tip>)}</div>
      {g.map(({ x, p }) => <div key={x.id} className="mot-p-fila"><b>{x.n}</b>{p.l.map((c) => <Tip key={c.r.round} text={`${gpShort(c.r)}: el n.º ${c.n}, termina ${num(c.wear * 100)} % gastado${c.sancion ? `. Nuevo, con sanción de ${c.sancion} puestos por elemento` : c.nuevo ? '. Estrena' : ''}`}><span className={cx('mot-celda', `es-${tono(c.wear)}`, c.nuevo && 'es-nuevo', !!c.sancion && 'es-sancion')} style={{ '--v': `${Math.max(4, (1 - c.wear) * 100)}%` } as React.CSSProperties}><em>{c.n}</em></span></Tip>)}</div>)}
      <div className="mot-p-fila es-pasar"><b>Dónde se puede pasar</b>{rs.map((r) => { const v = CIRCUIT_BY_ID[r.circuit]?.overtaking ?? 50; return <span key={r.round}><i style={{ height: `${Math.max(6, v)}%` }} className={cx(v >= 60 && 'es-si')} /></span>; })}</div>
      <p className="u-chico u-2">El número es el elemento que tocaría usar. {g.some((x) => x.p.sanciones.length) ? 'En amarillo, dónde conviene pagar la sanción: se puede pasar y el motor fresco rinde.' : 'Con lo que hay se llega al final sin sanción.'}</p></div>
  );
}
export function Cambio({ s, car, r }: { s: GameState; car: 0 | 1; r: Fila }) {
  const c = s.teams[s.playerTeam]!.cars[car], who = s.teams[s.playerTeam]!.drivers[car] ? lastName(s, s.teams[s.playerTeam]!.drivers[car]) : 'la butaca vacía', next = upcoming(s)[0], W = EL[r.type], pone = (i: number | 'new'): void => { run((a, g) => a.changePuElement(g, car, r.type, i), { ok: `Cambiado en el auto de ${who}`, sound: 'confirm' }); }, tot = c.gridPenalty + r.pen;
  const todo = async (): Promise<void> => {
    const al = filas(s, car), suma = c.gridPenalty + al.reduce((n, x) => n + x.pen, 0);
    const k = await ask2({ title: `Seis elementos nuevos para ${who}`, body: `${suma > 15 ? 'Larga detrás de todos' : suma ? `Larga ${suma} puestos más atrás` : 'No suma sanción'}${next ? ` en ${gpShort(next)}. ${pasar(next)}` : ''}. A cambio, el motor queda entero para varias carreras.`, options: [{ id: 'si', label: 'Montar los seis', kind: 'danger' }, { id: 'no', label: 'Todavía no' }] });
    if (k === 'si') al.forEach((x, i) => run((a, g) => a.changePuElement(g, car, x.type, 'new'), i ? { quiet: true } : { ok: `Motor nuevo completo para ${who}`, sound: 'confirm' }));
  };
  return (
    <Panel strong title={`${W.n} de ${who}`} note={W.d} className="mot-cambio">
      <ul>{r.pool.map(({ u, i }) => { const k = i === r.act ? r.risk : riesgoCon(s, car, r.type, i), on = i === r.act; return <li key={i} className={cx(on && 'es-puesto')}><div><b>N.º {u.index}{on ? ', el que está puesto' : ''}</b><small>{u.km ? `${num(u.km)} km. ` : ''}{pct(k)} de riesgo en {next ? gpShort(next) : 'la próxima'}</small></div><Meter size="s" value={Math.max(0, 100 - u.wear * 100)} tone={tono(u.wear)} label="Vida" right={`${num(Math.max(0, 100 - u.wear * 100))} %`} />{!on && <Button size="s" disabled={u.wear >= 1} why="Está terminado" onClick={() => pone(i)}>Volver a este</Button>}</li>; })}
        <li className="es-nuevo"><div><b>Uno nuevo</b><small>{r.pen ? (tot > 15 ? 'Con esto larga detrás de todos' : `Larga ${tot} puestos más atrás`) : `Sin sanción: es el ${r.used + 1}.º de ${r.limit}`}. {pct(riesgoCon(s, car, r.type, 'new'))} de riesgo</small></div><Button size="s" kind={r.pen ? 'danger' : 'primary'} onClick={() => pone('new')}>{r.pen ? `Montar y pagar ${r.pen} puestos` : 'Montar uno nuevo'}</Button></li></ul>
      {r.pen > 0 && <p className="u-chico u-2">La primera vez son 10 puestos; las siguientes, 5. Si la suma pasa de 15, larga al fondo: ahí conviene cambiar todo de una.</p>}
      {(r.pen > 0 || c.gridPenalty > 0) && <div><Button size="s" onClick={() => void todo()}>Cambiar los seis juntos</Button></div>}
      {c.gridPenalty > 0 && <Notice tone="warn">Ya arrastra {c.gridPenalty > 15 ? 'una largada desde el fondo' : `${c.gridPenalty} puestos de sanción`} para {next ? gpShort(next) : 'la próxima'}.</Notice>}
    </Panel>
  );
}
export function Modo({ s, car }: { s: GameState; car: 0 | 1 }) {
  const m = ask<number>('puMode', 0.5, s, car), [v, setV] = useState(m * 100), r = abandono(s, car), who = s.teams[s.playerTeam]!.drivers[car] ? lastName(s, s.teams[s.playerTeam]!.drivers[car]) : 'la butaca vacía', rule = s.settings.delegate.pu, solo = rule.mode === 'resolve';
  return (
    <Panel title="Cuánto se lo exige" className="mot-modo">
      <Slider label={`Motor de ${who}`} value={v} min={0} max={100} step={10} format={(x) => (x <= 20 ? 'Cuidarlo' : x < 45 ? 'Con margen' : x <= 60 ? 'Normal' : x < 85 ? 'Exigido' : 'A fondo')} onChange={setV} onCommit={(x) => run((a, g) => a.setPuMode(g, car, x / 100), { ok: `Modo guardado para ${who}` })} />
      <p>Chance de que se rompa algo del motor en la próxima carrera: <b className={cx(r > 0.06 ? 'u-mal' : r > 0.035 && 'u-ojo')}>{pct(r)}</b>. A fondo hay más potencia y se gasta antes.</p>
      <Switch label="Que los cambios los maneje el equipo" hint={solo ? 'Montan y rotan solos, sin pagar sanciones que puedan evitar.' : 'Hoy cada cambio lo decidís vos.'} checked={solo} onChange={(on) => run((a, g) => a.updateSettings(g, { delegate: { ...g.settings.delegate, pu: { ...rule, mode: on ? 'resolve' : 'yo' } } }), { ok: on ? 'El equipo rota los motores' : 'Los cambios los decidís vos' })} />
    </Panel>
  );
}
