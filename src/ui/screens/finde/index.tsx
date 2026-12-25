/** Fin de semana: el recorrido de jueves a domingo y lo que hay que resolver antes de cada sesión. La sesión en vivo es #carrera/<sesión>. */
import { useState } from 'react';
import type { GameState, RoundState, SessionKey } from '@core/types';
import { CIRCUIT_BY_ID } from '@core/data';
import { weekday } from '@core/util/dates';

import { roundNow, enterWeekend } from '@app/advance';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run, useGame } from '@app/store';
import { ask, Button, cx, EmptyState, Flag, Panel, Screen, Select, Tabs } from '@ui/kit';
import { schedule } from '../calendario/pista';
import { vueltas } from '../carrera/textos';
import { esFP, novedad, pilotoDe, rondaDe, type Solapa } from './datos';
import { Informe, Papeles, Resultado } from './Informe';
import { Jefe } from './Jefe';
import { Plan } from './Plan';
import { Previa } from './Previa';
import { PuestaAPunto } from './Puesta';
import { label } from '@ui/kit/text';
import './finde.css';

const DIA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const CORTA: Record<SessionKey, string> = { FP1: 'Práctica 1', FP2: 'Práctica 2', FP3: 'Práctica 3', SQ: 'Clasificación sprint', SPRINT: 'Sprint', Q: 'Clasificación', RACE: 'Carrera' };
const EN: Record<SessionKey, string> = { FP1: 'la práctica 1', FP2: 'la práctica 2', FP3: 'la práctica 3', SQ: 'la clasificación sprint', SPRINT: 'el sprint', Q: 'la clasificación', RACE: 'la carrera' };

const de = (k: SessionKey): string => `de ${EN[k]}`.replace('de el ', 'del ');

export default function Finde({ param }: { param?: string }) {
  const s = useGame(), w = s.weekend, r = rondaDe(s), [ver, setVer] = useState<SessionKey | null>(null), [ocupado, setOcupado] = useState(false);
  if (!w || !r) { const ya = roundNow(s); return <Screen title="Fin de semana"><EmptyState icon="bandera" title={ya ? `Empieza el ${ya.gp}` : 'Todavía no hay carrera'} action={ya ? <Button kind="primary" onClick={() => enterWeekend()}>Ir al circuito</Button> : <Button kind="primary" onClick={() => navigate('escritorio')}>Volver al escritorio</Button>}>{ya ? 'El equipo ya está armando los garajes.' : 'El fin de semana se abre el jueves previo a cada fecha.'}</EmptyState></Screen>; }
  const c = CIRCUIT_BY_ID[r.circuit]!, fin = w.stage === 'debrief' || w.stage === 'done', k = w.nextSession, hor = schedule(r, c), sin = 4 - (w.slots?.length ?? 0);
  const tab: Solapa = (['previa', 'puesta', 'plan', 'jefe', 'parrilla', 'papeles', 'informe'] as Solapa[]).find((x) => x === param && (fin || (x !== 'informe' && x !== 'papeles')) && (!fin || (x !== 'previa' && x !== 'plan' && x !== 'puesta' && x !== 'jefe'))) ?? (fin ? 'informe' : 'previa');
  const delegar = async (): Promise<void> => {
    const e = await ask({ title: `¿Que tu gente corra ${EN[k]}?`, body: k === 'RACE' ? 'Decide todo el muro y ves el resultado al final. Con tu plan elegido, lo siguen.' : esFP(k) ? 'Hacen el programa del ingeniero. Lo que se aprende es lo mismo.' : 'Los ingenieros eligen cuándo sale cada auto.', options: [{ id: 'no', label: 'No, voy yo' }, { id: 'si', label: 'Que la corran', kind: 'primary' }] }); if (e !== 'si') return;
    setOcupado(true); try { const { quickSession } = await import('@core/mgmt/api'); run((a, g) => a.applySession(g, quickSession(a.buildSession(g, k, null as never))), { quiet: true }); if (k === 'RACE') navigate('finde', 'informe'); } finally { setOcupado(false); }
  };
  const solapas: { value: Solapa; label: string }[] = fin ? [{ value: 'informe', label: 'Informe' }, { value: 'papeles', label: w.provisional?.final ? 'Papeles de la FIA' : 'Papeles de la FIA, provisional' }, { value: 'parrilla', label: 'Novedades de la parrilla' }]
    : [{ value: 'previa', label: `Antes ${de(k)}` }, { value: 'puesta', label: w.parcFerme ? 'Puesta a punto, cerrada' : 'Puesta a punto' }, { value: 'plan', label: 'Plan de carrera' }, { value: 'jefe', label: sin ? `Tus ratos libres, ${sin}` : 'Tus ratos libres' }, { value: 'parrilla', label: 'Novedades de la parrilla' }];
  return (
    <Screen className="fin" wide title={<><Flag c={r.nat} w={30} /> {r.gpName}</>} lead={`${c.name}. ${c.laps} vueltas${r.sprint ? ', con sprint' : ''}.`}
      actions={fin ? undefined : <><Button onClick={() => void delegar()} busy={ocupado}>Que la corra tu gente</Button><Button kind="primary" size="l" icon="semaforo" onClick={() => navigate('carrera', k)}>{w.liveSave ? `Retomar ${EN[k]}` : `Ir a ${EN[k]}`}</Button></>}>
      <Recorrido s={s} r={r} hor={hor} ver={ver} setVer={setVer} />
      {ver ? <Panel title={`Resultado ${de(ver)}`} actions={<Button size="s" onClick={() => setVer(null)}>Cerrar</Button>}><Resultado s={s} r={r} k={ver} /></Panel> : <>
        <Tabs label="Fin de semana" value={tab} options={solapas} onChange={(x) => navigate('finde', x, { replace: true })} />
        {tab === 'previa' ? <><Previa key={k} s={s} r={r} k={k} ir={(x) => navigate('finde', x)} />{k === 'FP1' && <Novato s={s} />}{!fin && <Simulacro s={s} />}</> : tab === 'puesta' ? <PuestaAPunto s={s} /> : tab === 'plan' ? <Plan s={s} /> : tab === 'jefe' ? <Jefe s={s} /> : tab === 'parrilla' ? <Parrilla s={s} /> : tab === 'papeles' ? <Papeles s={s} /> : <Informe s={s} r={r} />}
      </>}
    </Screen>
  );
}
/** La línea del fin de semana: jueves de trabajo, cinco sesiones y el domingo más grande */
function Recorrido({ s, r, hor, ver, setVer }: { s: GameState; r: RoundState; hor: ReturnType<typeof schedule>; ver: SessionKey | null; setVer: (k: SessionKey | null) => void }) {
  const w = s.weekend!, fin = w.stage === 'debrief' || w.stage === 'done'; let dia = '';
  const res = (k: SessionKey): string => ([0, 1] as const).map((i) => { const x = r.results[k]?.classification.find((c) => c.teamId === s.playerTeam && c.idx % 2 === i); return x ? `${s.drivers[x.driverId]?.last ?? pilotoDe(s, i)} ${x.status === 'dnf' ? (/^(FP|S?Q)/.test(k) ? (x.dnfCause === 'crash' ? 'chocó' : 'quedó parado') : 'abandonó') : `${x.pos}.º`}` : ''; }).filter(Boolean).join(', ');
  return (
    <ol className="fin-reco" style={{ '--n': w.sessions.length } as React.CSSProperties}>{w.sessions.map((k) => {
      const h = hor.find((x) => x.key === k), d = h ? DIA[weekday(h.day)]! : '', nuevo = d !== dia; dia = d; const hecha = w.done.includes(k), va = !fin && w.nextSession === k;
      return <li key={k} className={cx(hecha && 'es-hecha', va && 'es-va', k === 'RACE' && 'es-carrera')}><small>{nuevo ? <b>{d}</b> : <i />} {h?.local}</small>
        {hecha ? <button type="button" aria-pressed={ver === k} onClick={() => setVer(ver === k ? null : k)}><strong>{CORTA[k]}</strong><span>{res(k)}</span></button> : <div><strong>{CORTA[k]}</strong><span>{va ? (w.liveSave ? 'A mitad de camino' : 'Es la que sigue') : h && h.here !== h.local ? `${h.here} en tu reloj` : ''}</span></div>}</li>;
    })}</ol>
  );
}
function Novato({ s }: { s: GameState }) {
  const w = s.weekend!, t = s.teams[s.playerTeam]!, cand = [...new Set([t.reserve, ...t.academy])].filter((x): x is string => !!x && query('rookieEligible', (a) => a.rookieEligible(s, x), { ok: false }).ok).map((x) => s.drivers[x]).filter((d) => d && !t.cars.some((c) => c.driverId === d.id)), auto = ([0, 1] as const).find((i) => s.flags[`core:fp1:${t.id}:${i}`] === w.rookieFP1), [quien, setQuien] = useState<string | null>(w.rookieFP1 ?? null), pend = ([0, 1] as const).map((i) => Math.max(0, 2 - Number(s.flags[`core:rk:${t.id}:${i}`] ?? 0)));
  if (!cand.length && !w.rookieFP1) return null;
  return (
    <section className="fin-novato"><div><h2>Novato en la práctica 1</h2><p>El reglamento pide dos por auto en el año. {pend[0]! + pend[1]! ? `Faltan ${pend.map((n, i) => (n ? `${n} en el de ${pilotoDe(s, i as 0 | 1)}` : '')).filter(Boolean).join(' y ')}.` : 'Ya cumpliste.'} El titular pierde esa hora de aprendizaje.</p></div>
      {w.rookieFP1 && auto !== undefined ? <div className="fin-novato-b"><b>{s.drivers[w.rookieFP1]?.last} maneja el auto de {pilotoDe(s, auto)}</b><Button size="s" onClick={() => run((a, g) => a.setRookieFP1(g, null, 0))}>Cancelar</Button></div>
        : <div className="fin-novato-b"><Select label="Novato" placeholder="Elegí al novato" value={quien} options={cand.map((d) => ({ value: d!.id, label: `${d!.first} ${d!.last}` }))} onChange={setQuien} />{([0, 1] as const).map((i) => <Button key={i} disabled={!quien} why="Elegí al novato." onClick={() => run((a, g) => a.setRookieFP1(g, quien, i))}>En el auto de {pilotoDe(s, i)}</Button>)}</div>}</section>
  );
}
const Simulacro = ({ s }: { s: GameState }) => <section className="fin-novato"><div><h2>Simulacro de muro</h2><p>Últimas {vueltas(12)}, goma usada y un Safety Car seguro. Cinco minutos para ensayar con tus autos. {Number(s.flags['core:drills'] ?? 0) < 3 ? 'Los primeros tres le dan confianza al muro.' : ''}</p></div><div className="fin-novato-b"><Button onClick={() => navigate('carrera', 'simulacro')}>Hacer el simulacro</Button></div></section>;
function Parrilla({ s }: { s: GameState }) {
  const u = s.weekend!.updates; if (!u) return <p className="car-nota">Los equipos entregan sus documentos el viernes, antes de la primera práctica.</p>;
  const por = s.teamOrder.map((id) => ({ t: s.teams[id]!, l: u.filter((x) => x.team === id) })).sort((a, b) => b.l.length - a.l.length);
  return <div className="fin-parrilla"><p>Lo que cada equipo declaró que estrena acá. El motivo es lo que dicen ellos.</p><ul>{por.map(({ t, l }) => <li key={t.id} className={cx(t.id === s.playerTeam && 'es-mio')} style={{ '--col': t.colors.primary } as React.CSSProperties}><b>{t.name}</b>{l.length ? <span>{l.map((x, i) => <em key={i}>{label('partType', x.part)}<small>{novedad(x.reasonKey)}</small></em>)}</span> : <span className="u-3">Sin novedades</span>}</li>)}</ul><Button onClick={() => navigate('rivales')}>Ver a los rivales en detalle</Button></div>;
}

