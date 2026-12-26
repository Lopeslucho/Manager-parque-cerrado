/** Lo que hay que resolver antes de la próxima sesión, y con qué se va a encontrar el equipo. */
import { useMemo, useState } from 'react';
import type { GameState, RoundState, RunProgram, SessionKey, TyreSet, WeatherForecast } from '@core/types';
import { CIRCUIT_BY_ID } from '@core/data';
import { Button, cx, Icono, IconButton, Segmented, Select, Stepper, TrackOutline, TyreBadge } from '@ui/kit';
import { claveDe, dura, guardarPrograma, leerPrograma, sugerido, tanda, type Programa, type Tanda } from '../carrera/programa';
import { PROGRAMAS, SESION, vueltas } from '../carrera/textos';
import { desgaste } from '../calendario/pista';
import { esFP, pilotoDe, useConsulta } from './datos';

const nombre = (p: RunProgram): string => PROGRAMAS.find((x) => x.v === p)?.nombre ?? '';
const CORTO: Record<RunProgram, string> = { setup: 'Puesta a punto', longRun: 'Tanda larga', qualiSim: 'Una vuelta', tyreTest: 'Gomas', aeroTest: 'Aire', startPractice: 'Largar', installation: 'Control' };
const HORA = 3600;
/** La hora de práctica como una cinta por auto: cada tanda ocupa su lugar */
function Hora({ s, r, k }: { s: GameState; r: RoundState; k: SessionKey }) {
  const clave = claveDe(k, r.sprint), c = CIRCUIT_BY_ID[r.circuit]!, ref = c.refPole * 1.07, [p, setP] = useState<Programa>(() => leerPrograma(clave, ref)), [sel, setSel] = useState<{ i: 0 | 1; id: string } | null>(null);
  const poner = (i: 0 | 1, l: Tanda[]): void => { const n: Programa = i === 0 ? [l, p[1]] : [p[0], l]; setP(n); guardarPrograma(clave, n); };
  const act = sel && p[sel.i].find((x) => x.id === sel.id), cambiar = (x: Partial<Tanda>): void => { if (sel) poner(sel.i, p[sel.i].map((t) => (t.id === sel.id ? { ...t, ...x } : t))); };
  const mover = (d: number): void => { if (!sel) return; const l = [...p[sel.i]], a = l.findIndex((t) => t.id === sel.id), b = a + d; if (b < 0 || b >= l.length) return; [l[a], l[b]] = [l[b]!, l[a]!]; poner(sel.i, l); };
  const que = act && PROGRAMAS.find((x) => x.v === act.program), propio = JSON.stringify(p.map((l) => l.map((t) => [t.program, t.kind, t.laps]))) !== JSON.stringify(sugerido(clave, ref).map((l) => l.map((t) => [t.program, t.kind, t.laps])));
  return (
    <section className="fin-hora">
      <header><h2>Qué hace cada auto en la hora</h2>{propio && <Button size="s" kind="ghost" onClick={() => { guardarPrograma(clave, null); setP(sugerido(clave, ref)); setSel(null); }}>Volver al del ingeniero</Button>}</header>
      <div className="fin-hora-esc" aria-hidden>{[0, 10, 20, 30, 40, 50, 60].map((m) => <span key={m} style={{ left: `${(m / 60) * 100}%` }}>{m}</span>)}</div>
      {([0, 1] as const).map((i) => { let t = 0; const total = p[i].reduce((n, x) => n + dura(x, ref), 0); return (
        <div key={i} className="fin-hora-auto"><div className="fin-hora-q"><b>{pilotoDe(s, i)}</b><small className={cx(total > HORA && 'u-ojo')}>{total > HORA ? `Le sobran ${Math.ceil((total - HORA) / 60)} minutos de programa: lo último no entra` : `${p[i].reduce((n, x) => n + x.laps, 0)} vueltas lanzadas`}</small></div>
          <ol className="fin-cinta">{p[i].map((x) => { const d = dura(x, ref), a = t; t += d; return a >= HORA ? null : <li key={x.id} style={{ left: `${(a / HORA) * 100}%`, width: `calc(${(Math.min(d, HORA - a) / HORA) * 100}% - 3px)` }}><button type="button" data-goma={x.kind} aria-pressed={sel?.id === x.id} title={`${nombre(x.program)}, ${vueltas(x.laps)}`} onClick={() => setSel(sel?.id === x.id ? null : { i, id: x.id })}><b>{CORTO[x.program]}</b><small>{x.kind} · {x.laps} v</small></button></li>; })}</ol>
          <IconButton icon="sumar" label={`Sumar una tanda a ${pilotoDe(s, i)}`} onClick={() => { const n = tanda('setup', 'M', 4); poner(i, [...p[i], n]); setSel({ i, id: n.id }); }} /></div>
      ); })}
      {act && sel && que ? <div className="fin-tanda">
        <Select label="Qué hace" value={act.program} options={PROGRAMAS.map((x) => ({ value: x.v, label: x.nombre, sub: x.que }))} onChange={(v) => cambiar({ program: v, laps: PROGRAMAS.find((x) => x.v === v)!.laps })} />
        <Segmented size="s" label="Goma" value={act.kind} options={(['S', 'M', 'H'] as TyreSet[]).map((x) => ({ value: x, label: { S: 'Blanda', M: 'Media', H: 'Dura' }[x as 'S' | 'M' | 'H'] }))} onChange={(v) => cambiar({ kind: v })} />
        <Stepper label="Vueltas" value={act.laps} min={1} max={25} onChange={(v) => cambiar({ laps: v })} format={(v) => vueltas(v)} />
        <span className="fin-tanda-b"><IconButton icon="atras" label="Más temprano" onClick={() => mover(-1)} /><IconButton icon="adelante" label="Más tarde" onClick={() => mover(1)} /><IconButton icon="borrar" label="Sacar la tanda" onClick={() => { poner(sel.i, p[sel.i].filter((t) => t.id !== sel.id)); setSel(null); }} /></span>
        <p>{que.que}</p></div> : <p className="car-nota">Tocá una tanda para cambiarla. Los autos salen solos en este orden y en vivo podés frenar, saltear o cambiar.</p>}
    </section>
  );
}
const queImporta = (s: GameState, r: RoundState): string[] => {
  const c = CIRCUIT_BY_ID[r.circuit]!, o: string[] = []; o.push(c.overtaking < 30 ? 'Acá casi no se pasa: el sábado vale más que el domingo.' : c.overtaking > 65 ? 'Se puede pasar: una mala clasificación tiene arreglo.' : 'Se pasa, pero cuesta: hace falta diferencia de goma.');
  o.push(c.scProb > 0.6 ? 'Lo normal es que salga el Safety Car al menos una vez.' : c.scProb < 0.35 ? 'Suele ser una carrera sin Safety Car.' : 'El Safety Car sale en una de cada dos carreras.');
  o.push(desgaste(c) > 65 ? 'El asfalto se come las gomas: la tanda larga del viernes decide.' : desgaste(c) < 35 ? 'La goma casi no se gasta: se puede ir a una parada.' : `Parar cuesta ${Math.round(c.pitLossGreen)} segundos.`); void s; return o;
};
/** Agua y temperatura durante la sesión, tal como las ve hoy el servicio meteorológico */
export function Pronostico({ p, desde, dur, inicio }: { p: WeatherForecast; desde: number; dur: number; inicio: number }) {
  const l = p.points.filter((x) => x.t >= desde && x.t <= desde + dur), max = Math.max(...l.map((x) => x.rainProb), 0), h = (t: number): string => { const m = Math.round(inicio + t / 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }; if (!l.length) return null;
  return (
    <div className="fin-pron"><b>{max < 0.08 ? 'Seco' : max < 0.3 ? 'Alguna gota suelta' : max < 0.6 ? 'Puede llover' : 'Va a llover'}</b><span>{Math.round(l[0]!.track)}° en la pista, {Math.round(l[0]!.air)}° en el aire, viento de {Math.round(l[0]!.wind)} km/h</span>
      {max >= 0.05 && <><ol aria-label="Probabilidad de lluvia">{l.map((x) => <li key={x.t} title={`${h(x.t)}: ${Math.round(x.rainProb * 100)} %`}><i style={{ height: `${Math.max(3, x.rainProb * 100)}%` }} /></li>)}</ol><div className="fin-pron-h"><small>{h(l[0]!.t)}</small><small>hasta {Math.round(max * 100)} %</small><small>{h(l[l.length - 1]!.t)}</small></div></>}</div>
  );
}
function Gomas({ s }: { s: GameState }) {
  return <ul className="fin-gomas">{([0, 1] as const).map((i) => { const l = s.teams[s.playerTeam]!.cars[i].tyreSets.filter((x) => !x.returned); return <li key={i}><span>{pilotoDe(s, i)}</span>{(['S', 'M', 'H', 'I', 'W'] as TyreSet[]).map((k) => { const a = l.filter((x) => x.kind === k), n = a.filter((x) => !x.used).length; return a.length ? <em key={k} title={`${n} nuevos de ${a.length}`}><TyreBadge kind={k} size={18} />{n}<small>/{a.length}</small></em> : null; })}</li>; })}</ul>;
}
export function Previa({ s, r, k, ir }: { s: GameState; r: RoundState; k: SessionKey; ir: (x: 'puesta' | 'plan') => void }) {
  const w = s.weekend!, c = useConsulta(s, k), importa = useMemo(() => queImporta(s, r), [s, r]), dur = k === 'RACE' ? 6600 : k === 'SPRINT' ? 2400 : 3600;
  const elegido = [0, 1].map((i) => !!w.chosen[i as 0 | 1]);
  return (
    <div className="fin-previa">
      <div className="fin-previa-a">
        {esFP(k) && <Hora key={k} s={s} r={r} k={k} />}
        {(k === 'Q' || k === 'SQ') && <section className="fin-lista"><h2>Antes de que se abra la calle de boxes</h2>
          <button type="button" onClick={() => ir('puesta')}><Icono n="llave" size={20} /><span><b>Última oportunidad para tocar el auto</b><small>Desde la primera salida queda en parque cerrado. Lo que elijas ahora es lo que corre {k === 'SQ' ? 'el sprint' : 'el domingo'}.</small></span></button>
          <div><Icono n="neumatico" size={20} /><span><b>Blandos nuevos que quedan</b><Gomas s={s} /></span></div>
          <div><Icono n="parrilla" size={20} /><span><b>{k === 'SQ' ? 'Tres segmentos cortos y goma obligatoria en cada uno' : `Tres segmentos: pasan ${s.teamOrder.length + 5}, después 10, y los diez pelean la pole`}</b><small>La pista mejora hasta el final, pero salir último es jugarse todo a no encontrar tráfico ni bandera roja.</small></span></div></section>}
        {(k === 'RACE' || k === 'SPRINT') && <section className="fin-lista"><h2>{k === 'RACE' ? 'Antes de la largada' : 'Antes del sprint'}</h2>
          <button type="button" onClick={() => ir('plan')} disabled={k === 'SPRINT'} className={cx(k === 'RACE' && !elegido.every(Boolean) && 'es-falta')}><Icono n="pizarra" size={20} /><span><b>{k === 'SPRINT' ? 'Carrera corta, sin paradas' : elegido.every(Boolean) ? 'Los dos autos tienen plan' : elegido.some(Boolean) ? 'Falta el plan de un auto' : 'Falta elegir el plan de carrera'}</b><small>{k === 'SPRINT' ? 'Se larga con la goma que elige cada ingeniero.' : elegido.every(Boolean) ? 'Lo podés cambiar hasta la vuelta de formación.' : 'Si no elegís, tu jefe de estrategia usa el más rápido.'}</small></span></button>
          <Grilla s={s} r={r} k={k} /></section>}
      </div>
      <aside className="fin-previa-b">
        <TrackOutline id={r.circuit} size="100%" stroke={2.2} sectors corners />
        <section><h3>Clima para {k === 'RACE' ? 'la carrera' : `la ${SESION[k].toLowerCase()}`}</h3>{c && c !== 'falla' ? <Pronostico p={c.pronostico} desde={0} dur={dur} inicio={c.inicio} /> : <p className="car-nota">{c === 'falla' ? 'No llegó el parte del tiempo.' : 'Esperando el parte del tiempo'}</p>}</section>
        <section><h3>Qué importa acá</h3><ul className="fin-importa">{importa.map((x) => <li key={x}>{x}</li>)}</ul></section>
        {esFP(k) && <section><h3>Juegos nuevos</h3><Gomas s={s} /></section>}
      </aside>
    </div>
  );
}
function Grilla({ s, r, k }: { s: GameState; r: RoundState; k: SessionKey }) {
  const g = (k === 'SPRINT' ? r.sprintGrid : r.grid) ?? [], t = s.teams[s.playerTeam]!, mios = new Set(t.cars.map((c) => c.driverId)); if (!g.length) return null;
  return <div className="fin-grilla-c"><Icono n="parrilla" size={20} /><div><b>La grilla</b><ol className="fin-grilla">{g.map((id, i) => { const e = s.teamOrder.map((x) => s.teams[x]!).find((x) => x.cars.some((c) => c.driverId === id)); return <li key={id} className={cx(mios.has(id) && 'es-mio')} style={{ '--col': e?.colors.primary } as React.CSSProperties}><small>{i + 1}</small>{s.drivers[id]?.code}</li>; })}</ol></div></div>;
}
