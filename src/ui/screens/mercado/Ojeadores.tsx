/** Ojeadores: a dónde miran, cuánto falta y qué volvieron diciendo. */
import { useState } from 'react';
import type { GameState, ScoutAssignment, Staff } from '@core/types';
import { diffDays, fechaCorta } from '@core/util/dates';
import { dinero } from '@core/util/format';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, EmptyState, EntityLink, HelmetAvatar, Meter, PersonAvatar, Segmented, Select } from '@ui/kit';
import { donde, edad, nombre, plantel, plural } from '../pilotos/gente';
import { franja, Informe, mitad, nivelStaff, visto } from './Ficha';

const REG: Record<string, string> = { southAmerica: 'Sudamérica', iberia: 'España y Portugal', britain: 'Gran Bretaña e Irlanda', centralEurope: 'Europa central', latinEurope: 'Francia e Italia', nordic: 'Países nórdicos', northAmerica: 'América del Norte', asia: 'Asia', oceania: 'Oceanía' };
const SER: Record<string, string> = { F2: 'Fórmula 2', F3: 'Fórmula 3', F1: 'La parrilla de F1', OTHER: 'Otras categorías', FREE: 'Pilotos sin equipo' };
/** costo semanal y duración que cobra el motor (people/scouting.ts, TRIP y assignScout) */
const VIAJE = { series: { m: 0.022, d: 84 }, region: { m: 0.03, d: 84 }, driver: { m: 0.014, d: 35 } } as const;
const ojo = (p: Staff): string => { const v = mitad(nivelStaff(p, 'scout')); return v >= 80 ? 'Ojo de primera' : v >= 68 ? 'Buen ojo' : v >= 55 ? 'Ojo aceptable' : 'Se le escapan cosas'; };
const que = (s: GameState, a: ScoutAssignment['target']): string => (a.type === 'driver' ? (s.drivers[a.id] ? nombre(s.drivers[a.id]!) : a.id) : a.type === 'region' ? (REG[a.id] ?? a.id) : (SER[a.id] ?? a.id));

function Ojeador({ s, p }: { s: GameState; p: Staff }) {
  const a = s.market.scouting.find((x) => x.scoutId === p.id), [edit, setEdit] = useState(!a), [tipo, setTipo] = useState<'series' | 'region' | 'driver'>(a?.target.type ?? 'series'), [id, setId] = useState<string | null>(a?.target.id ?? null), v = VIAJE[tipo];
  const opts = tipo !== 'driver' ? Object.entries(tipo === 'series' ? SER : REG).map(([value, label]) => ({ value, label })) : Object.values(s.drivers).filter((d) => d.series !== 'RETIRED' && d.contract?.team !== s.playerTeam).sort((x, y) => x.last.localeCompare(y.last, 'es')).map((d) => ({ value: d.id, label: nombre(d), sub: donde(s, d), search: d.code }));
  const cur = opts.some((o) => o.value === id) ? id : null, falta = a ? diffDays(s.date, a.until) : 0;
  return (
    <article className="mer-ojeador">
      <header><PersonAvatar name={p.name} colors={s.teams[s.playerTeam]!.colors} size={44} /><div className="u-crece"><h3><EntityLink kind="staff" id={p.id} plain /></h3><p>{ojo(p)}, {edad(s, p)} años</p></div>{a && !edit && <Button size="s" onClick={() => setEdit(true)}>Cambiar de destino</Button>}</header>
      {a && !edit ? <><p>Destino: <b>{que(s, a.target)}</b>, hasta el {fechaCorta(a.until)}.</p><Meter value={a.progress * 100} label="Trabajo hecho" right={falta > 0 ? (falta < 14 ? `vuelve en ${plural(falta, 'día', 'días')}` : `faltan ${Math.ceil(falta / 7)} semanas`) : 'vuelve hoy'} size="s" tone="neutral" /></> : (
        <div className="mer-destino">
          <Segmented block size="s" label="Qué mirar" value={tipo} onChange={(x) => { setTipo(x); setId(null); }} options={[{ value: 'series', label: 'Categoría' }, { value: 'region', label: 'Región' }, { value: 'driver', label: 'Un piloto' }]} />
          <Select key={tipo} block label="Destino" value={cur} options={opts} onChange={setId} placeholder={tipo === 'driver' ? 'Elegí al piloto' : 'Elegí el destino'} />
          <p>{Math.round(v.d / 7)} semanas, unos {dinero(v.m)} por semana. {tipo === 'driver' ? 'Uno solo, a fondo: es lo que más achica la duda.' : tipo === 'region' ? 'Busca menores de 25 en toda la zona.' : 'Conocés a muchos, un poco mejor a cada uno.'}</p>
          <footer><Button kind="primary" disabled={!cur} why="Elegí un destino" onClick={() => { const r = run((x, g) => x.assignScout(g, p.id, { type: tipo, id: cur! }), { ok: `${p.name} ya tiene pasaje` }); if (r.ok) setEdit(false); }}>Mandarlo</Button>{a && <Button kind="ghost" onClick={() => setEdit(false)}>Dejarlo donde está</Button>}</footer>
          {a && <p className="u-ojo">Si lo cambiás ahora, el viaje en curso se corta.</p>}
        </div>)}
    </article>
  );
}
export default function Ojeadores({ s }: { s: GameState }) {
  const l = plantel(s, s.teams[s.playerTeam]!, 'scout'), reps = [...s.market.reports].filter((r) => s.drivers[r.driverId]).sort((a, b) => (a.date < b.date ? 1 : -1)), [f, setF] = useState<'nuevos' | 'techo'>('nuevos');
  const list = f === 'techo' ? [...reps].sort((a, b) => mitad(b.projected) - mitad(a.projected)) : reps;
  return (
    <div className="mer-tablero mer-tablero-oj">
      <section><h2>En el camino</h2>{l.length ? l.map((p) => <Ojeador key={p.id} s={s} p={p} />) : <EmptyState icon="ojeador" title="No tenés ojeadores" action={<Button onClick={() => navigate('mercado', 'personal:scout')}>Contratar uno</Button>}>Sin ellos sólo ves lo que muestra la televisión.</EmptyState>}</section>
      <section><header className="mer-barra"><h2>Lo que trajeron</h2>{reps.length > 1 && <Segmented size="s" label="Orden" value={f} onChange={setF} options={[{ value: 'nuevos', label: 'Lo más nuevo' }, { value: 'techo', label: 'Los que más prometen' }]} />}</header>
        {list.length ? <ul className="mer-informes">{list.slice(0, 30).map((r) => { const d = s.drivers[r.driverId]!; return <li key={r.id}><button type="button" className="mer-inf-cab" onClick={() => navigate('mercado', d.id)}><HelmetAvatar colors={d.helmet} seed={d.id} size={40} /><span className="u-crece"><b>{nombre(d)}</b><small>{edad(s, d)} años, {donde(s, d)}</small></span><span className="mer-inf-niv u-num">{franja(visto(s, d.id).overall)}<small>nivel hoy</small></span></button><Informe notes={r.notesKeys} date={r.date} precision={r.precision} projected={r.projected} /></li>; })}</ul> : <EmptyState icon="ojeador" title="Todavía no volvió ninguno">Los informes llegan de a uno mientras el ojeador está de viaje.</EmptyState>}</section>
    </div>
  );
}
