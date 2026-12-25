/** Después de la bandera: por qué salió así, el resultado, los papeles que lo cierran y lo que viene. */
import { useState } from 'react';
import type { Explanation, GameState, RoundState, SessionCarResult, SessionKey, StrategyPlan, TyreSet } from '@core/types';
import { api, query } from '@app/api';
import { loadTrack } from '@app/assets';
import { cuando, milestones } from '@app/milestones';
import { navigate } from '@app/router';
import { game, run } from '@app/store';
import { Button, Causes, cx, DocPaper, PosBadge, Segmented, Slider, Table, TyreBadge, type Column } from '@ui/kit';
import { causa, cron, gomas, n1, rango, vueltas } from '../carrera/textos';
import { papel, pilotoDe, rondaDe } from './datos';
import { CintaPlan } from './Plan';

export const auto = (r: { classification: SessionCarResult[] } | undefined, s: GameState, i: 0 | 1): SessionCarResult | undefined => r?.classification.find((c) => c.teamId === s.playerTeam && c.idx % 2 === i);
const llego = (c: SessionCarResult): string => (c.status === 'finished' ? `${c.pos}.º` : c.status === 'dsq' ? 'excluido' : c.status === 'dns' ? 'no largó' : 'abandonó');
export function Resultado({ s, r, k }: { s: GameState; r: RoundState; k: SessionKey }) {
  const q = r.results[k]; if (!q) return null; const carrera = k === 'RACE' || k === 'SPRINT', a = q.classification[0]!;
  const cols: Column<SessionCarResult>[] = [
    { key: 'pos', head: '', cell: (c) => <PosBadge pos={c.pos} mine={c.teamId === s.playerTeam} dnf={c.status !== 'finished' && carrera} />, w: 48, slot: 'lead' },
    { key: 'pil', head: 'Piloto', cell: (c) => <><b>{s.drivers[c.driverId]?.last}</b> <span className="u-2">{s.teams[c.teamId]?.name}</span></>, slot: 'title' },
    ...(carrera ? [
      { key: 'dif', head: 'Diferencia', align: 'r' as const, cell: (c: SessionCarResult) => <span className="u-dato">{c.status !== 'finished' ? `Fuera por ${causa(c.dnfCause)}` : c === a ? cron(c.time, 1) : c.laps < a.laps ? `+${vueltas(a.laps - c.laps)}` : `+${n1(c.time - a.time, 1)}`}</span>, slot: 'value' as const },
      { key: 'lar', head: 'Largó', align: 'r' as const, cell: (c: SessionCarResult) => <span className="u-dato">{c.gridPos > 0 ? `${c.gridPos}.º` : 'boxes'}</span> },
      { key: 'gom', head: 'Tandas', cell: (c: SessionCarResult) => <span className="fin-tandas">{c.stints.map((x, i) => <span key={i}><TyreBadge kind={x.kind} size={16} />{Math.max(1, x.to - x.from + 1)}</span>)}</span> },
      { key: 'mv', head: 'Mejor vuelta', align: 'r' as const, cell: (c: SessionCarResult) => <span className={cx('u-dato', q.fastest?.driverId === c.driverId && 'vt-mejor')}>{c.bestLap > 0 ? cron(c.bestLap) : '–'}</span> },
      { key: 'pts', head: 'Puntos', align: 'r' as const, cell: (c: SessionCarResult) => <span className="u-dato">{c.points || ''}</span> },
    ] : [
      { key: 'mv', head: 'Mejor vuelta', align: 'r' as const, cell: (c: SessionCarResult) => <span className="u-dato">{c.bestLap > 0 ? cron(c.bestLap) : 'sin tiempo'}</span>, slot: 'value' as const },
      { key: 'dif', head: 'A la punta', align: 'r' as const, cell: (c: SessionCarResult) => <span className="u-dato">{c === a || !(c.bestLap > 0) ? '' : `+${n1(c.bestLap - a.bestLap, 3)}`}</span> },
      { key: 'v', head: 'Vueltas', align: 'r' as const, cell: (c: SessionCarResult) => <span className="u-dato">{c.laps}</span> },
    ]),
  ];
  return <Table dense label="Resultado" rows={q.classification} cols={cols} rowKey={(c) => c.driverId} mine={(c) => c.teamId === s.playerTeam} muted={(c) => carrera && c.status !== 'finished'} {...(k === 'Q' ? { cutBefore: [10, 16] } : {})} />;
}
/** «Esperábamos 16.º, terminó 6.º»: el puesto que daban ese día el auto, el motor y el piloto, contra el que fue */
export const contraEsperado = (l: Explanation[], c: SessionCarResult): { esperado: number; dif: number } | null => { const e = Number(l.find((x) => x.vs === 'expected')?.vars?.esperado); return Number.isFinite(e) && e > 0 ? { esperado: e, dif: e - c.pos } : null; };
export function Informe({ s, r }: { s: GameState; r: RoundState }) {
  const w = s.weekend!, q = r.results.RACE, cars = ([0, 1] as const).map((i) => auto(q, s, i)), m = Math.min(...cars.map((c) => (c?.status === 'finished' ? c.pos : 99))), meta = w.objective.target, bien = m <= meta, viene = milestones(s).filter((x) => x.kind !== 'mail' && x.kind !== 'gp').slice(0, 3), sig = s.season.rounds[s.season.rounds.indexOf(r) + 1];
  if (!q) return null; const pts = cars.reduce((n, c) => n + (c?.points ?? 0), 0);
  return (
    <div className="fin-informe">
      <header><h2>{cars.map((c, i) => (c ? `${pilotoDe(s, i as 0 | 1)} ${llego(c)}` : '')).filter(Boolean).join(', ')}</h2><p>{pts ? `${pts} ${pts === 1 ? 'punto' : 'puntos'} para el equipo. ` : 'Sin puntos. '}El directorio pedía {meta === 1 ? 'ganar' : meta <= 3 ? 'un podio' : `terminar ${meta}.º o mejor`}: {bien ? 'cumplido.' : 'no alcanzó.'}</p></header>
      <div className="fin-informe-autos">{([0, 1] as const).map((i) => { const c = cars[i], l = s.debriefs[`r${s.season.year}-${r.round}:${i}`] ?? [], e = c && contraEsperado(l, c); return c && <section key={i}><div className="fin-informe-q"><PosBadge pos={c.pos} mine size="l" dnf={c.status !== 'finished'} /><div><h3>{pilotoDe(s, i)}</h3><small>{c.gridPos > 0 ? `Largó ${c.gridPos}.º` : 'Largó desde boxes'}{c.status === 'finished' ? `, ${c.stops === 1 ? 'una parada' : `${c.stops} paradas`}` : `, fuera por ${causa(c.dnfCause)}`}</small></div></div>{e && <p className="fin-esperado">Esperábamos {e.esperado}.º, {c.status === 'finished' ? <>terminó <b className={cx(e.dif > 0 && 'u-bien', e.dif < 0 && 'u-mal')}>{c.pos}.º</b></> : <b className="u-mal">{llego(c)}</b>}</p>}{l.length ? <Causes items={l} /> : <Causes items={query('explainRound', (a) => a.explainRound(s, r.round), [])} />}</section>; })}</div>
      <YSi s={s} r={r} />
      <section><h2>Resultado</h2><Resultado s={s} r={r} k="RACE" /></section>
      <footer><div><h2>Lo que viene</h2><ul>{viene.map((x) => <li key={x.key}><time>{cuando(s.date, x.date)}</time><b>{x.title}</b></li>)}{sig && <li><time>{cuando(s.date, sig.dates[0])}</time><b>{sig.gpName}</b></li>}</ul></div>
        <div className="fin-informe-ir">{!w.provisional?.final && <Button onClick={() => navigate('finde', 'papeles')}>Ver los papeles de la FIA</Button>}<Button kind="primary" size="l" onClick={() => { run((a, g) => a.finishWeekend(g)); navigate('escritorio'); }}>Volver a la fábrica</Button></div></footer>
    </div>
  );
}
/** Volver a correr la carrera con otra parada: doce veces, con otras semillas */
function YSi({ s, r }: { s: GameState; r: RoundState }) {
  const q = r.results.RACE!, [i, setI] = useState<0 | 1>(() => (auto(q, s, 0)?.status === 'finished' ? 0 : 1)), c = auto(q, s, i), N = q.classification[0]!.laps, paro = c?.stints[0]?.to ?? Math.round(N / 2), [lap, setLap] = useState(Math.max(3, paro - 5)), [goma, setGoma] = useState<TyreSet>(c?.stints[1]?.kind ?? 'H'), [res, setRes] = useState<{ pos: [number, number]; likely: number; txt: string } | null>(null), [va, setVa] = useState(false);
  if (!c || c.status === 'dns' || c.stints.length < 1) return null;
  const real = { id: 'r', label: '', stints: c.stints.map((x) => ({ set: '', kind: x.kind, endLap: x.to, pace: 3 as const })) } as StrategyPlan;
  const probar = async (): Promise<void> => { setVa(true); try { const g = await loadTrack(r.circuit); await new Promise((f) => setTimeout(f, 30)); const x = api.autopsy(structuredClone(game()), r.round, i, { pitLap: lap, set: `${goma}1` }, g); setRes({ pos: x.pos, likely: x.likely, txt: `${gomas(goma)} en la ${lap}` }); } catch (e) { console.error('autopsia:', e); setRes(null); } setVa(false); };
  return (
    <section className="fin-ysi"><header><h2>¿Y si parábamos en otra vuelta?</h2><Segmented size="s" label="Qué auto" value={i} options={[{ value: 0, label: pilotoDe(s, 0) }, { value: 1, label: pilotoDe(s, 1) }]} onChange={(x) => { setI(x as 0 | 1); setRes(null); }} /></header>
      <CintaPlan p={real} n={N} alto />
      <div className="fin-ysi-mandos"><Slider label="Parar en la vuelta" value={lap} min={3} max={N - 3} onChange={(x) => { setLap(x); setRes(null); }} /><Segmented size="s" label="Goma" value={goma} options={(['S', 'M', 'H'] as TyreSet[]).map((x) => ({ value: x, label: gomas(x).replace(/^./, (l) => l.toUpperCase()) }))} onChange={(x) => { setGoma(x); setRes(null); }} /><Button busy={va} onClick={() => void probar()}>Correrla de nuevo</Button></div>
      {res && <p className="fin-ysi-r">Con {res.txt} terminaba <b>{rango(res.pos)}</b>, lo más probable {res.likely}.º. En la pista fue {llego(c)}. <small>Doce repeticiones con otra suerte: dice qué era razonable, no qué hubiera pasado.</small></p>}
    </section>
  );
}
export function Papeles({ s }: { s: GameState }) {
  const p = s.weekend!.provisional; if (!p) return <p className="car-nota">Los documentos salen cuando termina la carrera.</p>;
  const fecha = rondaDe(s)?.dates[1], corte = p.docs.findIndex((d) => /summons|scrutineering/.test(d.key)), ult = p.docs.reduce((n, d, i) => (/summons/.test(d.key) ? i : n), corte), ver = p.final ? p.docs : p.docs.slice(0, ult + 1), citado = !p.final && ver.some((d) => /summons/.test(d.key));
  return (
    <div className="fin-papeles">
      <header><div><h2>{p.final ? 'El resultado es definitivo' : citado ? 'Hay un auto citado: el resultado puede cambiar' : 'El resultado todavía es provisional'}</h2><p>{p.final ? 'Ya no se puede protestar.' : 'Entre la bandera y el definitivo pasan horas: revisan la plancha, el peso y el combustible.'}</p></div>{!p.final && <Button kind="primary" onClick={() => run((a, g) => a.finalizeResult(g))}>Esperar el definitivo</Button>}</header>
      <div className="fin-hojas">{[...ver].reverse().map((d) => { const x = papel(d.key, d.vars); return <DocPaper key={d.no} kind="fia" number={`${d.no}, ${d.time}`} from={x.de} to="Todos los equipos" date={fecha} title={x.titulo} className={cx(x.grave && 'es-grave')}><p>{x.cuerpo}</p></DocPaper>; })}</div>
    </div>
  );
}
